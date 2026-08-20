import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateAuditDto,
  CreateAuditFindingDto,
  CreateContactDto,
  CreateFiscalDocumentDto,
  CreateProductDto,
  CreateServiceDto,
  UpdateAuditDto,
  UpdateAuditFindingDto,
  UpdateContactDto,
  UpdateFiscalDocumentDto,
  UpdateProductDto,
  UpdateServiceDto,
} from './dto/catalog.dto';

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  private async companyForUser(userId: string, companyId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { tenantId: true },
    });

    if (!user?.tenantId) throw new NotFoundException('Tenant do usuário não encontrado.');

    const company = await this.prisma.company.findFirst({
      where: { id: companyId, tenantId: user.tenantId },
    });

    if (!company) throw new NotFoundException('Empresa não encontrada no ambiente atual.');
    return { tenantId: user.tenantId, company };
  }

  async dashboard(tenantId: string) {
    const companyWhere = { tenantId };
    const [companies, products, services, customers, suppliers, documents, audits] = await Promise.all([
      this.prisma.company.count({ where: companyWhere }),
      this.prisma.product.count({ where: { company: companyWhere, active: true } }),
      this.prisma.service.count({ where: { company: companyWhere, active: true } }),
      this.prisma.customer.count({ where: { company: companyWhere } }),
      this.prisma.supplier.count({ where: { company: companyWhere } }),
      this.prisma.fiscalDocument.count({ where: { company: companyWhere } }),
      this.prisma.audit.count({ where: { company: companyWhere } }),
    ]);

    return { companies, products, services, customers, suppliers, documents, audits };
  }

  async listProducts(tenantId: string, companyId?: string) {
    return this.prisma.product.findMany({
      where: {
        company: { tenantId },
        ...(companyId ? { companyId } : {}),
      },
      include: { company: { select: { id: true, tradeName: true, legalName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createProduct(userId: string, dto: CreateProductDto) {
    await this.companyForUser(userId, dto.companyId);
    const { companyId, ...data } = dto;
    return this.prisma.product.create({ data: { ...data, companyId } as any });
  }

  async updateProduct(userId: string, id: string, dto: UpdateProductDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const product = await this.prisma.product.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!product) throw new NotFoundException('Produto não encontrado.');
    return this.prisma.product.update({ where: { id }, data: dto });
  }

  async deleteProduct(userId: string, id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const product = await this.prisma.product.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!product) throw new NotFoundException('Produto não encontrado.');
    await this.prisma.product.update({ where: { id }, data: { active: false } });
    return { message: 'Produto inativado com sucesso.' };
  }

  async listServices(tenantId: string, companyId?: string) {
    return this.prisma.service.findMany({
      where: { company: { tenantId }, ...(companyId ? { companyId } : {}) },
      include: { company: { select: { id: true, tradeName: true, legalName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createService(userId: string, dto: CreateServiceDto) {
    await this.companyForUser(userId, dto.companyId);
    const { companyId, ...data } = dto;
    return this.prisma.service.create({ data: { ...data, companyId } as any });
  }

  async updateService(userId: string, id: string, dto: UpdateServiceDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const service = await this.prisma.service.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!service) throw new NotFoundException('Serviço não encontrado.');
    return this.prisma.service.update({ where: { id }, data: dto });
  }

  async deleteService(userId: string, id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const service = await this.prisma.service.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!service) throw new NotFoundException('Serviço não encontrado.');
    await this.prisma.service.update({ where: { id }, data: { active: false } });
    return { message: 'Serviço inativado com sucesso.' };
  }

  async listCustomers(tenantId: string, companyId?: string) {
    return this.prisma.customer.findMany({
      where: { company: { tenantId }, ...(companyId ? { companyId } : {}) },
      include: { company: { select: { id: true, tradeName: true, legalName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCustomer(userId: string, dto: CreateContactDto) {
    await this.companyForUser(userId, dto.companyId);
    const { companyId, ...data } = dto;
    return this.prisma.customer.create({ data: { ...data, companyId } as any });
  }

  async updateCustomer(userId: string, id: string, dto: UpdateContactDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const customer = await this.prisma.customer.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!customer) throw new NotFoundException('Cliente não encontrado.');
    return this.prisma.customer.update({ where: { id }, data: dto });
  }

  async deleteCustomer(userId: string, id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const customer = await this.prisma.customer.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!customer) throw new NotFoundException('Cliente não encontrado.');
    await this.prisma.customer.delete({ where: { id } });
    return { message: 'Cliente removido com sucesso.' };
  }

  async listSuppliers(tenantId: string, companyId?: string) {
    return this.prisma.supplier.findMany({
      where: { company: { tenantId }, ...(companyId ? { companyId } : {}) },
      include: { company: { select: { id: true, tradeName: true, legalName: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createSupplier(userId: string, dto: CreateContactDto) {
    await this.companyForUser(userId, dto.companyId);
    const { companyId, ...data } = dto;
    return this.prisma.supplier.create({ data: { ...data, companyId } as any });
  }

  async updateSupplier(userId: string, id: string, dto: UpdateContactDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const supplier = await this.prisma.supplier.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!supplier) throw new NotFoundException('Fornecedor não encontrado.');
    return this.prisma.supplier.update({ where: { id }, data: dto });
  }

  async deleteSupplier(userId: string, id: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const supplier = await this.prisma.supplier.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!supplier) throw new NotFoundException('Fornecedor não encontrado.');
    await this.prisma.supplier.delete({ where: { id } });
    return { message: 'Fornecedor removido com sucesso.' };
  }

  async listDocuments(tenantId: string, companyId?: string) {
    return this.prisma.fiscalDocument.findMany({
      where: { company: { tenantId }, ...(companyId ? { companyId } : {}) },
      include: { company: { select: { id: true, tradeName: true, legalName: true } }, items: true },
      orderBy: { issueDate: 'desc' },
    });
  }

  async createDocument(userId: string, dto: CreateFiscalDocumentDto) {
    await this.companyForUser(userId, dto.companyId);
    const { companyId, items, ...data } = dto;
    return this.prisma.fiscalDocument.create({
      data: {
        ...data,
        companyId,
        issueDate: new Date(dto.issueDate),
        items: items?.length ? {
          create: items.map((item) => ({
            productId: item.productId,
            itemNumber: Number(item.itemNumber),
            description: item.description,
            ncm: item.ncm,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            totalValue: item.totalValue,
          })),
        } : undefined,
      } as any,
      include: { items: true },
    });
  }

  async updateDocument(userId: string, id: string, dto: UpdateFiscalDocumentDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const document = await this.prisma.fiscalDocument.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!document) throw new NotFoundException('Documento não encontrado.');
    return this.prisma.fiscalDocument.update({ where: { id }, data: dto });
  }

  async updateAudit(userId: string, id: string, dto: UpdateAuditDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const audit = await this.prisma.audit.findFirst({ where: { id, company: { tenantId: user?.tenantId || '' } } });
    if (!audit) throw new NotFoundException('Auditoria não encontrada.');

    return this.prisma.audit.update({
      where: { id },
      data: {
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.score !== undefined && { score: dto.score }),
        ...(dto.startedAt !== undefined && { startedAt: new Date(dto.startedAt) }),
        ...(dto.finishedAt !== undefined && { finishedAt: new Date(dto.finishedAt) }),
      },
    });
  }

  private async auditForUser(userId: string, auditId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    const audit = await this.prisma.audit.findFirst({ where: { id: auditId, company: { tenantId: user?.tenantId || '' } } });
    if (!audit) throw new NotFoundException('Auditoria não encontrada.');
    return audit;
  }

  async addFinding(userId: string, auditId: string, dto: CreateAuditFindingDto) {
    await this.auditForUser(userId, auditId);
    return this.prisma.auditFinding.create({ data: { ...dto, auditId } });
  }

  async updateFinding(userId: string, auditId: string, findingId: string, dto: UpdateAuditFindingDto) {
    await this.auditForUser(userId, auditId);
    const finding = await this.prisma.auditFinding.findFirst({ where: { id: findingId, auditId } });
    if (!finding) throw new NotFoundException('Achado não encontrado.');
    return this.prisma.auditFinding.update({ where: { id: findingId }, data: dto });
  }

  async listAudits(tenantId: string, companyId?: string) {
    return this.prisma.audit.findMany({
      where: { company: { tenantId }, ...(companyId ? { companyId } : {}) },
      include: { company: { select: { id: true, tradeName: true, legalName: true } }, findings: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createAudit(userId: string, dto: CreateAuditDto) {
    await this.companyForUser(userId, dto.companyId);
    return this.prisma.audit.create({
      data: {
        companyId: dto.companyId,
        type: dto.type,
        periodStart: dto.periodStart ? new Date(dto.periodStart) : null,
        periodEnd: dto.periodEnd ? new Date(dto.periodEnd) : null,
        status: 'PENDING',
      },
    });
  }
}
