import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ClassificationStatus, ReformReviewStatus, RuleStatus, TaxComponent, TaxScenarioType } from '@prisma/client';

export class CreateClassificationDto {
  @IsOptional() @IsString() @MaxLength(20) cstIbsCbs?: string;
  @IsOptional() @IsString() @MaxLength(20) cclassTrib?: string;
  @IsOptional() @IsString() @MaxLength(20) ccredPres?: string;
  @IsString() @IsNotEmpty() description!: string;
  @IsOptional() @IsString() legalBasis?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) taxTypes?: string[];
  @IsOptional() @IsObject() indicators?: Record<string, unknown>;
  @IsOptional() @IsArray() @IsString({ each: true }) documentTypes?: string[];
  @IsOptional() @IsEnum(ClassificationStatus) status?: ClassificationStatus;
  @IsOptional() @IsEnum(ReformReviewStatus) reviewStatus?: ReformReviewStatus;
  @IsOptional() @IsDateString() validFrom?: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() sourceVersion?: string;
  @IsOptional() @IsString() productId?: string;
  @IsOptional() @IsString() serviceId?: string;
}

export class CreateTaxRuleDto {
  @IsString() @IsNotEmpty() @MaxLength(60) code!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() legalBasis?: string;
  @IsOptional() @IsEnum(TaxComponent) taxType?: TaxComponent;
  @IsOptional() @IsString() classificationId?: string;
  @IsOptional() @IsEnum(RuleStatus) status?: RuleStatus;
  @IsString() @IsNotEmpty() version!: string;
  @IsDateString() validFrom!: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsNumberString() priority?: string;
  @IsObject() conditions!: Record<string, unknown>;
  @IsObject() actions!: Record<string, unknown>;
}

export class CreateScenarioDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsEnum(TaxScenarioType) type!: TaxScenarioType;
  @IsDateString() referenceDate!: string;
  @IsOptional() @IsString() companyId?: string;
  @IsOptional() @IsDateString() validFrom?: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsObject() assumptions?: Record<string, unknown>;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsBoolean() active?: boolean;
}

export class CreateSimulationDto {
  @IsString() @IsNotEmpty() documentType!: string;
  @IsString() @IsNotEmpty() operationType!: string;
  @IsDateString() referenceDate!: string;
  @IsString() @IsNotEmpty() companyId!: string;
  @IsOptional() @IsString() scenarioId?: string;
  @IsOptional() @IsString() name?: string;

  @IsNumberString() subtotal!: string;
  @IsOptional() @IsNumberString() discounts?: string;
  @IsOptional() @IsNumberString() freight?: string;
  @IsOptional() @IsNumberString() insurance?: string;
  @IsOptional() @IsNumberString() otherCharges?: string;

  @IsOptional() @IsNumberString() ibsRate?: string;
  @IsOptional() @IsNumberString() cbsRate?: string;
  @IsOptional() @IsNumberString() isRate?: string;
  @IsOptional() @IsNumberString() estimatedCredit?: string;

  @IsOptional() @IsObject() context?: Record<string, unknown>;
}

export class CreateTaxRateDto {
  @IsString() @IsNotEmpty() @MaxLength(60) code!: string;
  @IsString() @IsNotEmpty() name!: string;
  @IsString() @IsNotEmpty() taxType!: string;
  @IsNumberString() rate!: string;
  @IsDateString() validFrom!: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() sourceVersion?: string;
}

export class AssignClassificationDto {
  @IsString() @IsNotEmpty() classificationId!: string;
  @IsDateString() validFrom!: string;
  @IsOptional() @IsDateString() validUntil?: string;
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() sourceVersion?: string;
}
