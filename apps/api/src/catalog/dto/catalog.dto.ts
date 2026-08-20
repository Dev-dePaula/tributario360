import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { AuditSeverity, AuditStatus } from '@prisma/client';

export class CreateProductDto {
  @IsUUID() companyId!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() sku?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() ncm?: string;
  @IsOptional() @IsString() cest?: string;
  @IsOptional() @IsString() ean?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() origin?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateProductDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() sku?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() ncm?: string;
  @IsOptional() @IsString() cest?: string;
  @IsOptional() @IsString() ean?: string;
  @IsOptional() @IsString() unit?: string;
  @IsOptional() @IsString() origin?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateServiceDto {
  @IsUUID() companyId!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() nbs?: string;
  @IsOptional() @IsString() municipality?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class UpdateServiceDto {
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsString() code?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() nbs?: string;
  @IsOptional() @IsString() municipality?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateContactDto {
  @IsUUID() companyId!: string;
  @IsString() @IsNotEmpty() document!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() city?: string;
}

export class UpdateContactDto {
  @IsOptional() @IsString() document?: string;
  @IsOptional() @IsString() name?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsString() state?: string;
  @IsOptional() @IsString() city?: string;
}

export class FiscalDocumentItemDto {
  @IsOptional() @IsUUID() productId?: string;
  @IsNumberString() itemNumber!: string;
  @IsString() @IsNotEmpty() description!: string;
  @IsOptional() @IsString() ncm?: string;
  @IsNumberString() quantity!: string;
  @IsNumberString() unitPrice!: string;
  @IsNumberString() totalValue!: string;
}

export class CreateFiscalDocumentDto {
  @IsUUID() companyId!: string;
  @IsString() @IsNotEmpty() documentType!: string;
  @IsOptional() @IsString() documentNumber?: string;
  @IsOptional() @IsString() series?: string;
  @IsOptional() @IsString() accessKey?: string;
  @IsDateString() issueDate!: string;
  @IsOptional() @IsString() emitterDocument?: string;
  @IsOptional() @IsString() receiverDocument?: string;
  @IsNumberString() totalValue!: string;
  @IsOptional() @IsString() xmlContent?: string;
  @IsString() @IsNotEmpty() status!: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => FiscalDocumentItemDto)
  items?: FiscalDocumentItemDto[];
}

export class CreateAuditDto {
  @IsUUID() companyId!: string;
  @IsString() @IsNotEmpty() type!: string;
  @IsOptional() @IsDateString() periodStart?: string;
  @IsOptional() @IsDateString() periodEnd?: string;
}

export class UpdateFiscalDocumentDto {
  @IsOptional() @IsString() @IsNotEmpty() status?: string;
  @IsOptional() @IsString() accessKey?: string;
  @IsOptional() @IsString() xmlContent?: string;
}

export class UpdateAuditDto {
  @IsOptional() @IsEnum(AuditStatus) status?: AuditStatus;
  @IsOptional() @IsNumberString() score?: string;
  @IsOptional() @IsDateString() startedAt?: string;
  @IsOptional() @IsDateString() finishedAt?: string;
}

export class CreateAuditFindingDto {
  @IsEnum(AuditSeverity) severity!: AuditSeverity;
  @IsString() @IsNotEmpty() code!: string;
  @IsString() @IsNotEmpty() title!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() entityType?: string;
  @IsOptional() @IsString() entityId?: string;
  @IsOptional() @IsString() recommendation?: string;
}

export class UpdateAuditFindingDto {
  @IsOptional() @IsBoolean() resolved?: boolean;
  @IsOptional() @IsEnum(AuditSeverity) severity?: AuditSeverity;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() recommendation?: string;
}
