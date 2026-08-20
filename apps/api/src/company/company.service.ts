import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { TaxRegime, CompanyStatus } from '@prisma/client';

@Injectable()
export class CompanyService {
  constructor(private readonly prisma: PrismaService) {}

  async list(tenantId: string) {
    return this.prisma.company.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { tenantId: true },
    });

    if (!user) throw new NotFoundException('Usuário não encontrado.');
    if (!user.tenantId) return [];
    return this.list(user.tenantId);
  }

  private async tenantFromUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, tenantId: true },
    });

    if (!user) throw new NotFoundException('Usuário não encontrado.');
    if (!user.tenantId) throw new NotFoundException('Usuário não possui tenant associado.');
    return user.tenantId;
  }

  async create(userId: string, data: {
    cnpj: string;
    legalName: string;
    tradeName?: string;
    taxRegime: TaxRegime;
    state?: string;
    city?: string;
    cnae?: string;
  }) {
    const tenantId = await this.tenantFromUser(userId);

    return this.prisma.company.create({
      data: {
        id: crypto.randomUUID(),
        tenantId,
        cnpj: data.cnpj.replace(/\D/g, ''),
        legalName: data.legalName.trim(),
        tradeName: data.tradeName?.trim() || null,
        taxRegime: data.taxRegime,
        state: data.state?.trim().toUpperCase() || null,
        city: data.city?.trim() || null,
        cnae: data.cnae?.trim() || null,
      },
    });
  }

  async findOne(userId: string, companyId: string) {
    const tenantId = await this.tenantFromUser(userId);
    const company = await this.prisma.company.findFirst({
      where: { id: companyId, tenantId },
    });

    if (!company) throw new NotFoundException('Empresa não encontrada.');
    return company;
  }

  async update(userId: string, companyId: string, data: {
    cnpj?: string;
    legalName?: string;
    tradeName?: string;
    taxRegime?: TaxRegime;
    state?: string;
    city?: string;
    cnae?: string;
    status?: CompanyStatus;
  }) {
    const company = await this.findOne(userId, companyId);

    return this.prisma.company.update({
      where: { id: company.id },
      data: {
        ...(data.cnpj !== undefined && { cnpj: data.cnpj.replace(/\D/g, '') }),
        ...(data.legalName !== undefined && { legalName: data.legalName.trim() }),
        ...(data.tradeName !== undefined && { tradeName: data.tradeName.trim() || null }),
        ...(data.taxRegime !== undefined && { taxRegime: data.taxRegime }),
        ...(data.state !== undefined && { state: data.state.trim().toUpperCase() || null }),
        ...(data.city !== undefined && { city: data.city.trim() || null }),
        ...(data.cnae !== undefined && { cnae: data.cnae.trim() || null }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });
  }

  async remove(userId: string, companyId: string) {
    const company = await this.findOne(userId, companyId);
    await this.prisma.company.update({
      where: { id: company.id },
      data: { status: 'INACTIVE' },
    });
    return { message: 'Empresa inativada com sucesso.' };
  }
}
