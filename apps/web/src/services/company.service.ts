import { api } from './api';

export interface Company {
  id: string;
  cnpj: string;
  legalName: string;
  tradeName?: string | null;
  taxRegime: string;
  state?: string | null;
  city?: string | null;
  status: string;
}

export interface CreateCompany {
  cnpj: string;
  legalName: string;
  tradeName?: string;
  taxRegime: string;
  state?: string;
  city?: string;
  cnae?: string;
}

export async function listCompanies() {
  const { data } = await api.get<Company[]>('/companies');
  return data;
}

export async function createCompany(payload: CreateCompany) {
  const { data } = await api.post<Company>('/companies', payload);
  return data;
}
