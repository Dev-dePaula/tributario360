import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

const ADMIN_ROLES = ['ADMIN_TENANT', 'SUPER_ADMIN'];

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  list(tenantId: string) {
    return this.prisma.user.findMany({
      where: { tenantId },
      select: {
        id: true, name: true, email: true,
        role: true, status: true, createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(actingUserId: string, targetId: string, dto: UpdateUserDto) {
    const actingUser = await this.prisma.user.findUnique({
      where: { id: actingUserId },
      select: { id: true, role: true, tenantId: true },
    });
    if (!actingUser?.tenantId) throw new NotFoundException('Tenant do usuário não encontrado.');

    const targetUser = await this.prisma.user.findFirst({ where: { id: targetId, tenantId: actingUser.tenantId } });
    if (!targetUser) throw new NotFoundException('Usuário não encontrado neste ambiente.');

    if (dto.role === 'SUPER_ADMIN' && actingUser.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Apenas um super administrador pode promover outro super administrador.');
    }

    const losesAdminRole = dto.role !== undefined && dto.role !== targetUser.role
      && ADMIN_ROLES.includes(targetUser.role) && !ADMIN_ROLES.includes(dto.role);
    const losesActiveStatus = dto.status !== undefined && dto.status !== 'ACTIVE'
      && targetUser.status === 'ACTIVE' && ADMIN_ROLES.includes(targetUser.role);

    if (losesAdminRole || losesActiveStatus) {
      const remainingAdmins = await this.prisma.user.count({
        where: {
          tenantId: actingUser.tenantId,
          status: 'ACTIVE',
          role: { in: ['ADMIN_TENANT', 'SUPER_ADMIN'] },
          NOT: { id: targetUser.id },
        },
      });
      if (remainingAdmins === 0) {
        throw new ConflictException('Não é possível remover o último administrador ativo do ambiente.');
      }
    }

    return this.prisma.user.update({
      where: { id: targetUser.id },
      data: {
        ...(dto.role !== undefined && { role: dto.role }),
        ...(dto.status !== undefined && { status: dto.status }),
      },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });
  }
}
