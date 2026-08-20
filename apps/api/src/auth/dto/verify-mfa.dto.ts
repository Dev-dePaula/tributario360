import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class VerifyMfaDto {
  @IsString()
  @IsNotEmpty()
  challengeToken!: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @IsString()
  backupCode?: string;
}
