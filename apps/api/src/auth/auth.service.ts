import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { randomBytes, randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { verify as verifyTotp } from 'otplib';
import { PrismaService } from '../common/prisma/prisma.service';
import { requiredEnv } from '../common/required-env';
import { frontendUrl } from '../common/frontend-url';
import { decryptSecret } from '../common/mfa-crypto.util';
import { MailService } from '../mail/mail.service';
import { buildPasswordResetEmail } from '../mail/templates/password-reset.template';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyMfaDto } from './dto/verify-mfa.dto';

const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;
const MFA_CHALLENGE_TTL = '5m';

export type AuthUserRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  tenantId: string | null;
  mfaEnabled?: boolean;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly mail: MailService,
  ) {}

  async issueTokensForUser(user: AuthUserRecord) {
    if (!user.tenantId) {
      throw new UnauthorizedException('Usuário sem tenant associado.');
    }

    const accessToken = await this.jwtService.signAsync(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      },
      {
        secret: requiredEnv('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, type: 'refresh' },
      {
        secret: requiredEnv('JWT_REFRESH_SECRET'),
        expiresIn: '7d',
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        tokenHash: await bcrypt.hash(refreshToken, 12),
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return { accessToken, refreshToken };
  }

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new ConflictException('Já existe um usuário com este e-mail.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const slugBase = dto.name
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'tenant';

    const user = await this.prisma.$transaction(async (tx) => {
      const tenant = await tx.tenant.create({
        data: {
          id: randomUUID(),
          name: `Empresa de ${dto.name.trim()}`,
          slug: `${slugBase}-${Date.now()}`,
          status: 'ACTIVE',
        },
      });

      return tx.user.create({
        data: {
          id: randomUUID(),
          name: dto.name.trim(),
          email,
          passwordHash,
          role: UserRole.ADMIN_TENANT,
          tenantId: tenant.id,
          status: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          tenantId: true,
          createdAt: true,
        },
      });
    });

    return user;
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('E-mail ou senha inválidos.');
    }

    if (!user.tenantId) {
      throw new UnauthorizedException('Usuário sem tenant associado.');
    }

    const tenant = await this.prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: { status: true },
    });

    if (!tenant || tenant.status !== 'ACTIVE') {
      throw new UnauthorizedException('Ambiente do usuário não está ativo.');
    }

    if (user.mfaEnabled) {
      const challengeToken = await this.jwtService.signAsync(
        { sub: user.id, type: 'mfa_challenge' },
        { secret: requiredEnv('MFA_CHALLENGE_SECRET'), expiresIn: MFA_CHALLENGE_TTL },
      );
      return { mfaRequired: true as const, challengeToken };
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const authUser: AuthUserRecord = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      tenantId: user.tenantId,
      mfaEnabled: user.mfaEnabled,
    };

    return {
      ...(await this.issueTokensForUser(authUser)),
      user: authUser,
    };
  }

  async verifyMfaChallenge(dto: VerifyMfaDto) {
    const invalidChallenge = () => new UnauthorizedException('Desafio de autenticação inválido ou expirado.');

    let payload: { sub?: string; type?: string };
    try {
      payload = await this.jwtService.verifyAsync(dto.challengeToken, {
        secret: requiredEnv('MFA_CHALLENGE_SECRET'),
      });
    } catch {
      throw invalidChallenge();
    }

    if (!payload?.sub || payload.type !== 'mfa_challenge') throw invalidChallenge();

    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.status !== 'ACTIVE' || !user.mfaEnabled || !user.mfaSecret) {
      throw new UnauthorizedException('MFA não está disponível para este usuário.');
    }

    let verified = false;

    if (dto.code) {
      const result = await verifyTotp({ token: dto.code, secret: decryptSecret(user.mfaSecret) });
      verified = result.valid;
    } else if (dto.backupCode) {
      const candidates = await this.prisma.mfaBackupCode.findMany({ where: { userId: user.id, usedAt: null } });
      for (const candidate of candidates) {
        if (await bcrypt.compare(dto.backupCode, candidate.codeHash)) {
          await this.prisma.mfaBackupCode.update({ where: { id: candidate.id }, data: { usedAt: new Date() } });
          verified = true;
          break;
        }
      }
    }

    if (!verified) throw new UnauthorizedException('Código inválido.');
    if (!user.tenantId) throw new UnauthorizedException('Usuário sem tenant associado.');

    const tenant = await this.prisma.tenant.findUnique({ where: { id: user.tenantId }, select: { status: true } });
    if (!tenant || tenant.status !== 'ACTIVE') {
      throw new UnauthorizedException('Ambiente do usuário não está ativo.');
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const authUser: AuthUserRecord = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      tenantId: user.tenantId,
      mfaEnabled: user.mfaEnabled,
    };

    return {
      ...(await this.issueTokensForUser(authUser)),
      user: authUser,
    };
  }

  async refresh(rawRefreshToken: string) {
    let payload: { sub?: string; type?: string };

    try {
      payload = await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: requiredEnv('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh token inválido ou expirado.');
    }

    if (!payload?.sub || payload.type !== 'refresh') {
      throw new UnauthorizedException('Refresh token inválido.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        tenantId: true,
        mfaEnabled: true,
      },
    });

    if (!user || user.status !== 'ACTIVE' || !user.tenantId) {
      throw new UnauthorizedException('Usuário não está ativo.');
    }

    const activeTokens = await this.prisma.refreshToken.findMany({
      where: {
        userId: user.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });

    let matchedToken: (typeof activeTokens)[number] | undefined;
    for (const candidate of activeTokens) {
      if (await bcrypt.compare(rawRefreshToken, candidate.tokenHash)) {
        matchedToken = candidate;
        break;
      }
    }

    if (!matchedToken) {
      throw new UnauthorizedException('Refresh token revogado ou inválido.');
    }

    await this.prisma.refreshToken.update({
      where: { id: matchedToken.id },
      data: { revokedAt: new Date() },
    });

    const authUser: AuthUserRecord = user;
    return {
      ...(await this.issueTokensForUser(authUser)),
      user: authUser,
    };
  }

  async forgotPassword(email: string) {
    const normalized = email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email: normalized } });

    if (user && user.status === 'ACTIVE') {
      const rawToken = randomBytes(32).toString('hex');
      const tokenHash = await bcrypt.hash(rawToken, 12);
      const resetToken = await this.prisma.passwordResetToken.create({
        data: {
          id: randomUUID(),
          userId: user.id,
          tokenHash,
          expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
        },
      });

      const resetUrl = frontendUrl(`/redefinir-senha?id=${resetToken.id}&token=${rawToken}`);
      await this.mail.send(buildPasswordResetEmail({ to: user.email, name: user.name, resetUrl }));
    }

    return { message: 'Se este e-mail existir em nossa base, enviaremos instruções para redefinição.' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const invalid = () => new UnauthorizedException('Link de redefinição inválido ou expirado.');

    const resetToken = await this.prisma.passwordResetToken.findUnique({ where: { id: dto.id } });
    if (!resetToken || resetToken.usedAt || resetToken.expiresAt < new Date()) {
      throw invalid();
    }

    const tokenValid = await bcrypt.compare(dto.token, resetToken.tokenHash);
    if (!tokenValid) throw invalid();

    const passwordHash = await bcrypt.hash(dto.password, 12);

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: resetToken.userId }, data: { passwordHash } }),
      this.prisma.passwordResetToken.update({ where: { id: resetToken.id }, data: { usedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({ where: { userId: resetToken.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);

    return { message: 'Senha redefinida com sucesso. Faça login novamente.' };
  }

  async logout(userId: string) {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    return { message: 'Sessão encerrada com sucesso.' };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        tenantId: true,
        mfaEnabled: true,
        createdAt: true,
        lastLoginAt: true,
        tenant: { select: { name: true, status: true } },
      },
    });

    if (!user || user.status !== 'ACTIVE' || user.tenant?.status !== 'ACTIVE') {
      throw new UnauthorizedException('Sessão inválida ou usuário inativo.');
    }

    return user;
  }
}
