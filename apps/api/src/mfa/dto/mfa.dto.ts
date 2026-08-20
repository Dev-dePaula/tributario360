import { IsNotEmpty, IsString } from 'class-validator';

export class EnableMfaDto {
  @IsString()
  @IsNotEmpty()
  code!: string;
}

export class DisableMfaDto {
  @IsString()
  @IsNotEmpty()
  password!: string;
}
