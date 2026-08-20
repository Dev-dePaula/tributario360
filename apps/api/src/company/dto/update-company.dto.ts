import { IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { TaxRegime } from '@prisma/client';

export class UpdateCompanyDto {
  @IsOptional()
  @IsString()
  @Matches(/^\d{14}$/, { message: 'CNPJ deve conter 14 números.' })
  cnpj?: string;

  @IsOptional()
  @IsString()
  legalName?: string;

  @IsOptional()
  @IsString()
  tradeName?: string;

  @IsOptional()
  @IsEnum(TaxRegime)
  taxRegime?: TaxRegime;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  cnae?: string;

  @IsOptional()
  @IsEnum(['ACTIVE', 'INACTIVE', 'BLOCKED'] as const)
  status?: 'ACTIVE' | 'INACTIVE' | 'BLOCKED';
}
