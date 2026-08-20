import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

type AuthUserRecord = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  tenantId: string | null;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private requiredSecret(name: 'JWT_ACCESS_SECRET' | 'JWT_REFRESH_SECRET') {
    const value = process.env[name];
    if (!value) {
      throw new Error(`${name} não configurado.`);
    }
    return value;
  }

  private async issueTokens(user: AuthUserRecord) {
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
        secret: this.requiredSecret('JWT_ACCESS_SECRET'),
        expiresIn: '15m',
      },
    );

    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, type: 'refresh' },
      {
        secret: this.requiredSecret('JWT_REFRESH_SECRET'),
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
    };

    return {
      ...(await this.issueTokens(authUser)),
      user: authUser,
    };
  }

  async refresh(rawRefreshToken: string) {
    let payload: { sub?: string; type?: string };

    try {
      payload = await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: this.requiredSecret('JWT_REFRESH_SECRET'),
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
      ...(await this.issueTokens(authUser)),
      user: authUser,
    };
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
