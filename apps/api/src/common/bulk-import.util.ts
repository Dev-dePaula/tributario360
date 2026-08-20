import { BadRequestException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { parse } from 'csv-parse/sync';

export interface ImportRowError {
  row: number;
  message: string;
}

export interface ImportValidationResult<T> {
  valid: T[];
  errors: ImportRowError[];
}

function parseCsv(buffer: Buffer): unknown[] {
  return parse(buffer.toString('utf8'), { columns: true, skip_empty_lines: true, trim: true });
}

function parseJson(buffer: Buffer): unknown[] {
  const data = JSON.parse(buffer.toString('utf8'));
  if (!Array.isArray(data)) {
    throw new BadRequestException('O arquivo JSON deve conter uma lista de registros.');
  }
  return data;
}

export function parseImportFile(file: Express.Multer.File): unknown[] {
  const isJson = file.mimetype.includes('json') || file.originalname.toLowerCase().endsWith('.json');
  try {
    return isJson ? parseJson(file.buffer) : parseCsv(file.buffer);
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new BadRequestException('Não foi possível ler o arquivo. Verifique se o formato é CSV ou JSON válido.');
  }
}

export async function validateRows<T extends object>(DtoClass: new () => T, rows: unknown[]): Promise<ImportValidationResult<T>> {
  const valid: T[] = [];
  const errors: ImportRowError[] = [];

  for (let i = 0; i < rows.length; i++) {
    const instance = plainToInstance(DtoClass, rows[i]);
    const validationErrors = await validate(instance as object, { whitelist: true, forbidNonWhitelisted: false });

    if (validationErrors.length > 0) {
      const message = validationErrors
        .map((error) => Object.values(error.constraints || {}).join('; '))
        .filter(Boolean)
        .join(' | ');
      errors.push({ row: i + 1, message: message || 'Registro inválido.' });
    } else {
      valid.push(instance);
    }
  }

  return { valid, errors };
}
