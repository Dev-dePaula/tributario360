import { IsEnum, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';
import { TaxRegime } from '@prisma/client';

export class CreateCompanyDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/^\d{14}$/, { message: 'CNPJ deve conter 14 números.' })
  cnpj!: string;

  @IsString()
  @IsNotEmpty()
  legalName!: string;

  @IsOptional()
  @IsString()
  tradeName?: string;

  @IsEnum(TaxRegime)
  taxRegime!: TaxRegime;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  cnae?: string;
}
