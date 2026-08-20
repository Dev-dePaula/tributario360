import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  AssignClassificationDto,
  CreateClassificationDto,
  CreateScenarioDto,
  CreateSimulationDto,
  CreateTaxRateDto,
  CreateTaxRuleDto,
} from './dto/reform.dto';

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const numberValue = (value: string | number | undefined, fallback = 0) => {
  const parsed = Number(value ?? fallback);
  return Number.isFinite(parsed) ? parsed : fallback;
};

@Injectable()
export class ReformService {
  constructor(private readonly prisma: PrismaService) {}

  private async userTenant(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { tenantId: true } });
    if (!user?.tenantId) throw new NotFoundException('Tenant do usuário não encontrado.');
    return user.tenantId;
  }

  private async companyForUser(userId: string, companyId: string) {
    const tenantId = await this.userTenant(userId);
    const company = await this.prisma.company.findFirst({ where: { id: companyId, tenantId } });
    if (!company) throw new NotFoundException('Empresa não encontrada no ambiente atual.');
    return { tenantId, company };
  }

  async summary(tenantId: string) {
    const [classifications, rules, scenarios, simulations, documents, products, services, classifiedProducts, classifiedServices] = await Promise.all([
      this.prisma.taxClassification.count(),
      this.prisma.taxRule.count(),
      this.prisma.taxScenario.count({ where: { tenantId } }),
      this.prisma.taxSimulation.count({ where: { tenantId } }),
      this.prisma.fiscalDocument.count({ where: { company: { tenantId } } }),
      this.prisma.product.count({ where: { company: { tenantId }, active: true } }),
      this.prisma.service.count({ where: { company: { tenantId }, active: true } }),
      this.prisma.productTaxClassification.count({ where: { product: { company: { tenantId } } } }),
      this.prisma.serviceTaxClassification.count({ where: { service: { company: { tenantId } } } }),
    ]);

    const classifiedItems = classifiedProducts + classifiedServices;
    const catalogItems = products + services;
    const score = Math.round([
      classifications > 0,
      rules > 0,
      catalogItems > 0,
      classifiedItems > 0,
      documents > 0,
      simulations > 0,
    ].filter(Boolean).length / 6 * 100);

    return {
      classifications,
      rules,
      scenarios,
      simulations,
      documents,
      products,
      services,
      classifiedProducts,
      classifiedServices,
      readinessScore: score,
      disclaimer: 'Indicador gerencial. Não representa homologação fiscal nem garantia de autorização de documento.',
    };
  }

  async readiness(tenantId: string) {
    const summary = await this.summary(tenantId);
    const checks = [
      { key: 'catalog', label: 'Cadastros de produtos e serviços', status: summary.products + summary.services > 0 ? 'READY' : 'PENDING', detail: `${summary.products + summary.services} item(ns) ativo(s)` },
      { key: 'classification', label: 'Classificação tributária dos itens', status: summary.classifiedProducts + summary.classifiedServices > 0 ? 'READY' : 'PENDING', detail: `${summary.classifiedProducts + summary.classifiedServices} vínculo(s) cadastrado(s)` },
      { key: 'rules', label: 'Regras versionadas e fonte normativa', status: summary.rules > 0 ? 'READY' : 'PENDING', detail: `${summary.rules} regra(s) disponível(is)` },
      { key: 'documents', label: 'Documentos fiscais para validação', status: summary.documents > 0 ? 'READY' : 'PENDING', detail: `${summary.documents} documento(s) importado(s)` },
      { key: 'simulation', label: 'Simulações de impacto', status: summary.simulations > 0 ? 'READY' : 'PENDING', detail: `${summary.simulations} simulação(ões) executada(s)` },
    ];

    return { ...summary, checks };
  }

  async listClassifications(search?: string) {
    return this.prisma.taxClassification.findMany({
      where: search ? {
        OR: [
          { cstIbsCbs: { contains: search } },
          { cclassTrib: { contains: search } },
          { description: { contains: search } },
        ],
      } : undefined,
      include: { rules: { select: { id: true, code: true, name: true, status: true } } },
      orderBy: [{ reviewStatus: 'asc' }, { cclassTrib: 'asc' }],
    });
  }

  async createClassification(userId: string, dto: CreateClassificationDto) {
    const tenantId = await this.userTenant(userId);
    if (dto.productId) {
      const product = await this.prisma.product.findFirst({ where: { id: dto.productId, company: { tenantId } } });
      if (!product) throw new NotFoundException('Produto não encontrado no ambiente atual.');
    }
    if (dto.serviceId) {
      const service = await this.prisma.service.findFirst({ where: { id: dto.serviceId, company: { tenantId } } });
      if (!service) throw new NotFoundException('Serviço não encontrado no ambiente atual.');
    }

    const { productId, serviceId, ...classificationData } = dto;
    const classification = await this.prisma.taxClassification.create({
      data: {
        ...classificationData,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        taxTypes: dto.taxTypes as Prisma.InputJsonValue | undefined,
        indicators: dto.indicators as Prisma.InputJsonValue | undefined,
        documentTypes: dto.documentTypes as Prisma.InputJsonValue | undefined,
      } as any,
    });

    if (productId) {
      await this.prisma.productTaxClassification.create({
        data: { productId, classificationId: classification.id, validFrom: new Date(dto.validFrom || new Date().toISOString()), validUntil: dto.validUntil ? new Date(dto.validUntil) : null, source: dto.source, sourceVersion: dto.sourceVersion },
      });
    }
    if (serviceId) {
      await this.prisma.serviceTaxClassification.create({
        data: { serviceId, classificationId: classification.id, validFrom: new Date(dto.validFrom || new Date().toISOString()), validUntil: dto.validUntil ? new Date(dto.validUntil) : null, source: dto.source, sourceVersion: dto.sourceVersion },
      });
    }

    return this.prisma.taxClassification.findUnique({ where: { id: classification.id }, include: { productLinks: true, serviceLinks: true } });
  }

  async assignProductClassification(userId: string, productId: string, dto: AssignClassificationDto) {
    const { tenantId } = await this.companyForUser(userId, (await this.prisma.product.findUnique({ where: { id: productId }, select: { companyId: true } }))?.companyId || '');
    const classification = await this.prisma.taxClassification.findUnique({ where: { id: dto.classificationId } });
    if (!classification) throw new NotFoundException('Classificação não encontrada.');
    const product = await this.prisma.product.findFirst({ where: { id: productId, company: { tenantId } } });
    if (!product) throw new NotFoundException('Produto não encontrado no ambiente atual.');
    return this.prisma.productTaxClassification.create({ data: { productId, classificationId: dto.classificationId, validFrom: new Date(dto.validFrom), validUntil: dto.validUntil ? new Date(dto.validUntil) : null, source: dto.source, sourceVersion: dto.sourceVersion }, include: { classification: true } });
  }

  async assignServiceClassification(userId: string, serviceId: string, dto: AssignClassificationDto) {
    const service = await this.prisma.service.findUnique({ where: { id: serviceId }, select: { companyId: true } });
    const { tenantId } = await this.companyForUser(userId, service?.companyId || '');
    const classification = await this.prisma.taxClassification.findUnique({ where: { id: dto.classificationId } });
    if (!classification) throw new NotFoundException('Classificação não encontrada.');
    const serviceExists = await this.prisma.service.findFirst({ where: { id: serviceId, company: { tenantId } } });
    if (!serviceExists) throw new NotFoundException('Serviço não encontrado no ambiente atual.');
    return this.prisma.serviceTaxClassification.create({ data: { serviceId, classificationId: dto.classificationId, validFrom: new Date(dto.validFrom), validUntil: dto.validUntil ? new Date(dto.validUntil) : null, source: dto.source, sourceVersion: dto.sourceVersion }, include: { classification: true } });
  }

  async importClassifications(userId: string, rows: CreateClassificationDto[]) {
    await this.userTenant(userId);
    if (rows.length === 0) return { imported: 0 };
    await this.prisma.taxClassification.createMany({
      data: rows.map((dto) => ({
        cstIbsCbs: dto.cstIbsCbs,
        cclassTrib: dto.cclassTrib,
        ccredPres: dto.ccredPres,
        description: dto.description,
        legalBasis: dto.legalBasis,
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        source: dto.source,
        sourceVersion: dto.sourceVersion,
      })),
    });
    return { imported: rows.length };
  }

  async listRates() {
    return this.prisma.taxRate.findMany({ orderBy: [{ taxType: 'asc' }, { code: 'asc' }] });
  }

  async createRate(userId: string, dto: CreateTaxRateDto) {
    await this.userTenant(userId);
    return this.prisma.taxRate.create({
      data: {
        code: dto.code,
        name: dto.name,
        taxType: dto.taxType,
        rate: dto.rate,
        validFrom: new Date(dto.validFrom),
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        source: dto.source,
        sourceVersion: dto.sourceVersion,
      },
    });
  }

  async importRates(userId: string, rows: CreateTaxRateDto[]) {
    await this.userTenant(userId);
    if (rows.length === 0) return { imported: 0 };
    await this.prisma.taxRate.createMany({
      data: rows.map((dto) => ({
        code: dto.code,
        name: dto.name,
        taxType: dto.taxType,
        rate: dto.rate,
        validFrom: new Date(dto.validFrom),
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        source: dto.source,
        sourceVersion: dto.sourceVersion,
      })),
    });
    return { imported: rows.length };
  }

  async listRules() {
    return this.prisma.taxRule.findMany({ include: { classification: true, versions: { orderBy: { validFrom: 'desc' } } }, orderBy: { updatedAt: 'desc' } });
  }

  async createRule(userId: string, dto: CreateTaxRuleDto) {
    await this.userTenant(userId);
    const rule = await this.prisma.taxRule.create({
      data: {
        code: dto.code,
        name: dto.name,
        description: dto.description,
        legalBasis: dto.legalBasis,
        taxType: dto.taxType,
        classificationId: dto.classificationId,
        status: dto.status,
        versions: {
          create: {
            version: dto.version,
            validFrom: new Date(dto.validFrom),
            validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
            priority: numberValue(dto.priority),
            conditions: dto.conditions as Prisma.InputJsonValue,
            actions: dto.actions as Prisma.InputJsonValue,
          },
        },
      },
      include: { versions: true, classification: true },
    });
    return rule;
  }

  async listScenarios(tenantId: string) {
    return this.prisma.taxScenario.findMany({ where: { tenantId }, include: { company: true }, orderBy: [{ referenceDate: 'desc' }, { createdAt: 'desc' }] });
  }

  async createScenario(userId: string, dto: CreateScenarioDto) {
    const tenantId = await this.userTenant(userId);
    if (dto.companyId) {
      const company = await this.prisma.company.findFirst({ where: { id: dto.companyId, tenantId } });
      if (!company) throw new NotFoundException('Empresa não encontrada no ambiente atual.');
    }
    return this.prisma.taxScenario.create({
      data: {
        tenantId,
        companyId: dto.companyId,
        createdById: userId,
        name: dto.name,
        type: dto.type,
        referenceDate: new Date(dto.referenceDate),
        validFrom: dto.validFrom ? new Date(dto.validFrom) : null,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : null,
        assumptions: dto.assumptions as Prisma.InputJsonValue | undefined,
        notes: dto.notes,
        active: dto.active ?? true,
      },
      include: { company: true },
    });
  }

  async listSimulations(tenantId: string) {
    return this.prisma.taxSimulation.findMany({ where: { tenantId }, include: { company: true, scenario: true }, orderBy: { createdAt: 'desc' }, take: 50 });
  }

  async getSimulation(tenantId: string, id: string) {
    const simulation = await this.prisma.taxSimulation.findFirst({ where: { id, tenantId }, include: { company: true, scenario: true } });
    if (!simulation) throw new NotFoundException('Simulação não encontrada.');
    return simulation;
  }

  async createSimulation(userId: string, dto: CreateSimulationDto) {
    const { tenantId } = await this.companyForUser(userId, dto.companyId);
    if (dto.scenarioId) {
      const scenario = await this.prisma.taxScenario.findFirst({ where: { id: dto.scenarioId, tenantId } });
      if (!scenario) throw new NotFoundException('Cenário não encontrado no ambiente atual.');
    }

    const subtotal = numberValue(dto.subtotal);
    const discounts = numberValue(dto.discounts);
    const freight = numberValue(dto.freight);
    const insurance = numberValue(dto.insurance);
    const otherCharges = numberValue(dto.otherCharges);
    const taxableBase = round2(Math.max(0, subtotal - discounts + freight + insurance + otherCharges));
    const ibsRate = numberValue(dto.ibsRate);
    const cbsRate = numberValue(dto.cbsRate);
    const isRate = numberValue(dto.isRate);
    const ibsAmount = round2(taxableBase * ibsRate / 100);
    const cbsAmount = round2(taxableBase * cbsRate / 100);
    const isAmount = round2(taxableBase * isRate / 100);
    const totalTax = round2(ibsAmount + cbsAmount + isAmount);
    const estimatedCredit = round2(Math.max(0, numberValue(dto.estimatedCredit)));

    const result = {
      calculationVersion: 'mvp-rtc-2026-08',
      disclaimer: 'Simulação gerencial. Não substitui apuração oficial, validação de leiaute, orientação profissional ou homologação fiscal.',
      inputs: { ...dto, context: dto.context || {} },
      memory: [
        `Base = subtotal - descontos + frete + seguro + outras despesas = ${taxableBase.toFixed(2)}`,
        `IBS = base × alíquota IBS (${ibsRate}%) = ${ibsAmount.toFixed(2)}`,
        `CBS = base × alíquota CBS (${cbsRate}%) = ${cbsAmount.toFixed(2)}`,
        `IS = base × alíquota IS (${isRate}%) = ${isAmount.toFixed(2)}`,
        `Tributos estimados = IBS + CBS + IS = ${totalTax.toFixed(2)}`,
      ],
      outputs: { taxableBase, ibsAmount, cbsAmount, isAmount, totalTax, estimatedCredit, netEstimatedTax: round2(totalTax - estimatedCredit) },
    };

    return this.prisma.taxSimulation.create({
      data: {
        tenantId,
        companyId: dto.companyId,
        scenarioId: dto.scenarioId,
        createdById: userId,
        name: dto.name,
        documentType: dto.documentType,
        operationType: dto.operationType,
        referenceDate: new Date(dto.referenceDate),
        subtotal,
        discounts,
        freight,
        insurance,
        otherCharges,
        taxableBase,
        ibsRate,
        cbsRate,
        isRate,
        ibsAmount,
        cbsAmount,
        isAmount,
        estimatedCredit,
        totalTax,
        result: result as Prisma.InputJsonValue,
      },
      include: { company: true, scenario: true },
    });
  }
}
