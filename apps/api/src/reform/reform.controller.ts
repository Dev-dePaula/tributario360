import { BadRequestException, Body, Controller, Get, Param, Post, Query, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { parseImportFile, validateRows } from '../common/bulk-import.util';
import {
  AssignClassificationDto,
  CreateClassificationDto,
  CreateScenarioDto,
  CreateSimulationDto,
  CreateTaxRateDto,
  CreateTaxRuleDto,
} from './dto/reform.dto';
import { ReformService } from './reform.service';

const IMPORT_FILE_SIZE_LIMIT = 2 * 1024 * 1024;

type AuthRequest = Request & { user: { sub: string; tenantId: string } };

@Controller('tax-reform')
@UseGuards(JwtAuthGuard)
export class ReformController {
  constructor(private readonly service: ReformService) {}

  @Get('summary')
  summary(@Req() req: AuthRequest) {
    return this.service.summary(req.user.tenantId);
  }

  @Get('readiness')
  readiness(@Req() req: AuthRequest) {
    return this.service.readiness(req.user.tenantId);
  }

  @Get('classifications')
  classifications(@Query('search') search?: string) {
    return this.service.listClassifications(search);
  }

  @Post('classifications')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  createClassification(@Req() req: AuthRequest, @Body() dto: CreateClassificationDto) {
    return this.service.createClassification(req.user.sub, dto);
  }

  @Post('classifications/import')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: IMPORT_FILE_SIZE_LIMIT } }))
  async importClassifications(@Req() req: AuthRequest, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado.');
    const rows = parseImportFile(file);
    const { valid, errors } = await validateRows(CreateClassificationDto, rows);
    const result = await this.service.importClassifications(req.user.sub, valid);
    return { imported: result.imported, totalRows: rows.length, errors };
  }

  @Post('products/:productId/classifications')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  assignProductClassification(@Req() req: AuthRequest, @Param('productId') productId: string, @Body() dto: AssignClassificationDto) {
    return this.service.assignProductClassification(req.user.sub, productId, dto);
  }

  @Post('services/:serviceId/classifications')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  assignServiceClassification(@Req() req: AuthRequest, @Param('serviceId') serviceId: string, @Body() dto: AssignClassificationDto) {
    return this.service.assignServiceClassification(req.user.sub, serviceId, dto);
  }

  @Get('rules')
  rules() {
    return this.service.listRules();
  }

  @Post('rules')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  createRule(@Req() req: AuthRequest, @Body() dto: CreateTaxRuleDto) {
    return this.service.createRule(req.user.sub, dto);
  }

  @Get('rates')
  rates() {
    return this.service.listRates();
  }

  @Post('rates')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  createRate(@Req() req: AuthRequest, @Body() dto: CreateTaxRateDto) {
    return this.service.createRate(req.user.sub, dto);
  }

  @Post('rates/import')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: IMPORT_FILE_SIZE_LIMIT } }))
  async importRates(@Req() req: AuthRequest, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException('Nenhum arquivo enviado.');
    const rows = parseImportFile(file);
    const { valid, errors } = await validateRows(CreateTaxRateDto, rows);
    const result = await this.service.importRates(req.user.sub, valid);
    return { imported: result.imported, totalRows: rows.length, errors };
  }

  @Get('scenarios')
  scenarios(@Req() req: AuthRequest) {
    return this.service.listScenarios(req.user.tenantId);
  }

  @Post('scenarios')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'FISCAL')
  createScenario(@Req() req: AuthRequest, @Body() dto: CreateScenarioDto) {
    return this.service.createScenario(req.user.sub, dto);
  }

  @Get('simulations')
  simulations(@Req() req: AuthRequest) {
    return this.service.listSimulations(req.user.tenantId);
  }

  @Get('simulations/:id')
  simulation(@Req() req: AuthRequest, @Param('id') id: string) {
    return this.service.getSimulation(req.user.tenantId, id);
  }

  @Post('simulations')
  createSimulation(@Req() req: AuthRequest, @Body() dto: CreateSimulationDto) {
    return this.service.createSimulation(req.user.sub, dto);
  }
}
