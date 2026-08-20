import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { CatalogService } from './catalog.service';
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
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

@Controller()
@UseGuards(JwtAuthGuard)
export class CatalogController {
  constructor(private readonly service: CatalogService) {}

  @Get('dashboard/summary')
  dashboard(@Req() req: any) {
    return this.service.dashboard(req.user.tenantId);
  }

  @Get('products')
  products(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listProducts(req.user.tenantId, companyId);
  }

  @Post('products')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  createProduct(@Req() req: any, @Body() dto: CreateProductDto) {
    return this.service.createProduct(req.user.sub, dto);
  }

  @Patch('products/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  updateProduct(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.service.updateProduct(req.user.sub, id, dto);
  }

  @Delete('products/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  deleteProduct(@Req() req: any, @Param('id') id: string) {
    return this.service.deleteProduct(req.user.sub, id);
  }

  @Get('services')
  services(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listServices(req.user.tenantId, companyId);
  }

  @Post('services')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  createService(@Req() req: any, @Body() dto: CreateServiceDto) {
    return this.service.createService(req.user.sub, dto);
  }

  @Patch('services/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  updateService(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateServiceDto) {
    return this.service.updateService(req.user.sub, id, dto);
  }

  @Delete('services/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  deleteService(@Req() req: any, @Param('id') id: string) {
    return this.service.deleteService(req.user.sub, id);
  }

  @Get('customers')
  customers(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listCustomers(req.user.tenantId, companyId);
  }

  @Post('customers')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  createCustomer(@Req() req: any, @Body() dto: CreateContactDto) {
    return this.service.createCustomer(req.user.sub, dto);
  }

  @Patch('customers/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  updateCustomer(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateContactDto) {
    return this.service.updateCustomer(req.user.sub, id, dto);
  }

  @Delete('customers/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  deleteCustomer(@Req() req: any, @Param('id') id: string) {
    return this.service.deleteCustomer(req.user.sub, id);
  }

  @Get('suppliers')
  suppliers(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listSuppliers(req.user.tenantId, companyId);
  }

  @Post('suppliers')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  createSupplier(@Req() req: any, @Body() dto: CreateContactDto) {
    return this.service.createSupplier(req.user.sub, dto);
  }

  @Patch('suppliers/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  updateSupplier(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateContactDto) {
    return this.service.updateSupplier(req.user.sub, id, dto);
  }

  @Delete('suppliers/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  deleteSupplier(@Req() req: any, @Param('id') id: string) {
    return this.service.deleteSupplier(req.user.sub, id);
  }

  @Get('fiscal-documents')
  documents(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listDocuments(req.user.tenantId, companyId);
  }

  @Post('fiscal-documents')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  createDocument(@Req() req: any, @Body() dto: CreateFiscalDocumentDto) {
    return this.service.createDocument(req.user.sub, dto);
  }

  @Patch('fiscal-documents/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR', 'OPERADOR')
  updateDocument(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateFiscalDocumentDto) {
    return this.service.updateDocument(req.user.sub, id, dto);
  }

  @Get('audits')
  audits(@Req() req: any, @Query('companyId') companyId?: string) {
    return this.service.listAudits(req.user.tenantId, companyId);
  }

  @Post('audits')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR')
  createAudit(@Req() req: any, @Body() dto: CreateAuditDto) {
    return this.service.createAudit(req.user.sub, dto);
  }

  @Patch('audits/:id')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR')
  updateAudit(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateAuditDto) {
    return this.service.updateAudit(req.user.sub, id, dto);
  }

  @Post('audits/:id/findings')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR')
  addFinding(@Req() req: any, @Param('id') id: string, @Body() dto: CreateAuditFindingDto) {
    return this.service.addFinding(req.user.sub, id, dto);
  }

  @Patch('audits/:id/findings/:findingId')
  @UseGuards(RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN_TENANT', 'CONTADOR')
  updateFinding(@Req() req: any, @Param('id') id: string, @Param('findingId') findingId: string, @Body() dto: UpdateAuditFindingDto) {
    return this.service.updateFinding(req.user.sub, id, findingId, dto);
  }
}
