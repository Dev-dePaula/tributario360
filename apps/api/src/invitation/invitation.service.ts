import { ConflictException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { randomBytes, randomUUID } from 'crypto';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../common/prisma/prisma.service';
import { frontendUrl } from '../common/frontend-url';
import { MailService } from '../mail/mail.service';
import { buildInviteEmail } from '../mail/templates/invite.template';
import { AuthService, AuthUserRecord } from '../auth/auth.service';
import { AcceptInvitationDto, CreateInvitationDto } from './dto/invitation.dto';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class InvitationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly authService: AuthService,
  ) {}

  private async actingAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, role: true, tenantId: true, tenant: { select: { name: true } } },
    });

    if (!user?.tenantId) throw new NotFoundException('Tenant do usuário não encontrado.');
    return user as typeof user & { tenantId: string };
  }

  async create(actingUserId: string, dto: CreateInvitationDto) {
    const actingUser = await this.actingAdmin(actingUserId);

    if (dto.role === 'SUPER_ADMIN' && actingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Apenas um super administrador pode convidar outro super administrador.');
    }

    const email = dto.email.toLowerCase().trim();
    const existingUser = await this.prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ConflictException('Já existe uma conta com este e-mail.');
    }

    await this.prisma.invitation.updateMany({
      where: { tenantId: actingUser.tenantId, email, acceptedAt: null, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(rawToken, 12);
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);

    const invitation = await this.prisma.invitation.create({
      data: {
        id: randomUUID(),
        tenantId: actingUser.tenantId,
        email,
        role: dto.role,
        tokenHash,
        invitedById: actingUser.id,
        expiresAt,
      },
    });

    const acceptUrl = frontendUrl(`/convite/aceitar?id=${invitation.id}&token=${rawToken}`);
    const message = buildInviteEmail({
      to: email,
      tenantName: actingUser.tenant?.name || 'seu ambiente',
      inviterName: actingUser.name,
      role: dto.role,
      acceptUrl,
    });
    await this.mail.send(message);

    return {
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      expiresAt: invitation.expiresAt,
      createdAt: invitation.createdAt,
    };
  }

  async list(tenantId: string) {
    return this.prisma.invitation.findMany({
      where: { tenantId, acceptedAt: null, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, email: true, role: true, expiresAt: true, createdAt: true, invitedBy: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async revoke(actingUserId: string, id: string) {
    const actingUser = await this.actingAdmin(actingUserId);
    const invitation = await this.prisma.invitation.findFirst({ where: { id, tenantId: actingUser.tenantId } });
    if (!invitation) throw new NotFoundException('Convite não encontrado.');

    await this.prisma.invitation.update({ where: { id }, data: { revokedAt: new Date() } });
    return { message: 'Convite revogado com sucesso.' };
  }

  async accept(dto: AcceptInvitationDto) {
    const invalid = () => new UnauthorizedException('Convite inválido ou expirado.');

    const invitation = await this.prisma.invitation.findUnique({ where: { id: dto.id } });
    if (!invitation || invitation.revokedAt || invitation.acceptedAt || invitation.expiresAt < new Date()) {
      throw invalid();
    }

    const tokenValid = await bcrypt.compare(dto.token, invitation.tokenHash);
    if (!tokenValid) throw invalid();

    const existingUser = await this.prisma.user.findUnique({ where: { email: invitation.email } });
    if (existingUser) throw new ConflictException('Já existe uma conta com este e-mail.');

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          id: randomUUID(),
          tenantId: invitation.tenantId,
          name: dto.name.trim(),
          email: invitation.email,
          passwordHash,
          role: invitation.role,
          status: 'ACTIVE',
        },
      });

      await tx.invitation.update({ where: { id: invitation.id }, data: { acceptedAt: new Date() } });

      return createdUser;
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
      ...(await this.authService.issueTokensForUser(authUser)),
      user: authUser,
    };
  }
}
