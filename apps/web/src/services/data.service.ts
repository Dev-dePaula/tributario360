import { api } from './api';

export interface Company {
  id: string; cnpj: string; legalName: string; tradeName?: string | null;
  taxRegime: string; state?: string | null; city?: string | null;
  cnae?: string | null; status: string; createdAt: string;
}
export interface Product { id: string; companyId: string; name: string; sku?: string | null; ncm?: string | null; cest?: string | null; ean?: string | null; unit?: string | null; origin?: string | null; active: boolean; company?: Company; }
export interface ServiceItem { id: string; companyId: string; name: string; code?: string | null; nbs?: string | null; municipality?: string | null; active: boolean; company?: Company; }
export interface Contact { id: string; companyId: string; document: string; name: string; email?: string | null; phone?: string | null; state?: string | null; city?: string | null; company?: Company; }
export interface FiscalDocument { id: string; companyId: string; documentType: string; documentNumber?: string | null; series?: string | null; accessKey?: string | null; issueDate: string; totalValue: string; status: string; items?: unknown[]; company?: Company; }
export interface AuditFinding { id: string; auditId: string; severity: string; code: string; title: string; description?: string | null; entityType?: string | null; entityId?: string | null; recommendation?: string | null; resolved: boolean; createdAt: string; }
export interface Audit { id: string; companyId: string; type: string; status: string; score?: string | null; startedAt?: string | null; finishedAt?: string | null; periodStart?: string | null; periodEnd?: string | null; findings?: AuditFinding[]; company?: Company; }
export interface DashboardSummary { companies: number; products: number; services: number; customers: number; suppliers: number; documents: number; audits: number; }
export interface ReformSummary { classifications: number; rules: number; scenarios: number; simulations: number; documents: number; products: number; services: number; classifiedProducts: number; classifiedServices: number; readinessScore: number; disclaimer: string; }
export interface ReformClassification { id: string; cstIbsCbs?: string | null; cclassTrib?: string | null; ccredPres?: string | null; description?: string | null; legalBasis?: string | null; taxTypes?: unknown; indicators?: unknown; documentTypes?: unknown; status: string; reviewStatus: string; validFrom?: string | null; validUntil?: string | null; source?: string | null; sourceVersion?: string | null; rules?: Array<{ id: string; code: string; name: string; status: string }>; }
export interface TaxRule { id: string; code: string; name: string; description?: string | null; legalBasis?: string | null; taxType?: string | null; status: string; classification?: ReformClassification | null; versions?: Array<{ id: string; version: string; validFrom: string; validUntil?: string | null; priority: number; conditions: unknown; actions: unknown }>; }
export interface TaxScenario { id: string; name: string; type: string; referenceDate: string; validFrom?: string | null; validUntil?: string | null; notes?: string | null; active: boolean; company?: Company | null; }
export interface TaxSimulation { id: string; name?: string | null; companyId: string; documentType: string; operationType: string; referenceDate: string; subtotal: string; taxableBase: string; ibsRate: string; cbsRate: string; isRate: string; ibsAmount: string; cbsAmount: string; isAmount: string; estimatedCredit: string; totalTax: string; result?: { disclaimer?: string; memory?: string[]; outputs?: { taxableBase: number; ibsAmount: number; cbsAmount: number; isAmount: number; totalTax: number; estimatedCredit: number; netEstimatedTax: number } } | null; company?: Company; scenario?: TaxScenario | null; createdAt: string; }
export interface ReformReadiness extends ReformSummary { checks: Array<{ key: string; label: string; status: string; detail: string }>; }
export interface TaxRate { id: string; code: string; name: string; taxType: string; rate: string; validFrom: string; validUntil?: string | null; source?: string | null; sourceVersion?: string | null; }
export interface ImportResult { imported: number; totalRows: number; errors: Array<{ row: number; message: string }>; }

export const companyApi = {
  list: () => api.get<Company[]>('/companies').then(r => r.data),
  get: (id: string) => api.get<Company>(`/companies/${id}`).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<Company>('/companies', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<Company>(`/companies/${id}`, data).then(r => r.data),
  remove: (id: string) => api.delete(`/companies/${id}`).then(r => r.data),
};

export const productApi = {
  list: (companyId?: string) => api.get<Product[]>('/products', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<Product>('/products', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<Product>(`/products/${id}`, data).then(r => r.data),
  remove: (id: string) => api.delete(`/products/${id}`).then(r => r.data),
};

export const serviceApi = {
  list: (companyId?: string) => api.get<ServiceItem[]>('/services', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<ServiceItem>('/services', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<ServiceItem>(`/services/${id}`, data).then(r => r.data),
  remove: (id: string) => api.delete(`/services/${id}`).then(r => r.data),
};

export const customerApi = {
  list: (companyId?: string) => api.get<Contact[]>('/customers', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<Contact>('/customers', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<Contact>(`/customers/${id}`, data).then(r => r.data),
  remove: (id: string) => api.delete(`/customers/${id}`).then(r => r.data),
};

export const supplierApi = {
  list: (companyId?: string) => api.get<Contact[]>('/suppliers', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<Contact>('/suppliers', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<Contact>(`/suppliers/${id}`, data).then(r => r.data),
  remove: (id: string) => api.delete(`/suppliers/${id}`).then(r => r.data),
};

export const documentApi = {
  list: (companyId?: string) => api.get<FiscalDocument[]>('/fiscal-documents', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<FiscalDocument>('/fiscal-documents', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<FiscalDocument>(`/fiscal-documents/${id}`, data).then(r => r.data),
};

export const auditApi = {
  list: (companyId?: string) => api.get<Audit[]>('/audits', { params: { companyId } }).then(r => r.data),
  create: (data: Record<string, unknown>) => api.post<Audit>('/audits', data).then(r => r.data),
  update: (id: string, data: Record<string, unknown>) => api.patch<Audit>(`/audits/${id}`, data).then(r => r.data),
};

export const auditFindingApi = {
  create: (auditId: string, data: Record<string, unknown>) => api.post<AuditFinding>(`/audits/${auditId}/findings`, data).then(r => r.data),
  update: (auditId: string, findingId: string, data: Record<string, unknown>) => api.patch<AuditFinding>(`/audits/${auditId}/findings/${findingId}`, data).then(r => r.data),
};

export const dashboardApi = {
  summary: () => api.get<DashboardSummary>('/dashboard/summary').then(r => r.data),
};

export const reformApi = {
  summary: () => api.get<ReformSummary>('/tax-reform/summary').then(r => r.data),
  readiness: () => api.get<ReformReadiness>('/tax-reform/readiness').then(r => r.data),
  classifications: (search?: string) => api.get<ReformClassification[]>('/tax-reform/classifications', { params: { search } }).then(r => r.data),
  createClassification: (data: Record<string, unknown>) => api.post<ReformClassification>('/tax-reform/classifications', data).then(r => r.data),
  assignProductClassification: (productId: string, data: Record<string, unknown>) => api.post(`/tax-reform/products/${productId}/classifications`, data).then(r => r.data),
  assignServiceClassification: (serviceId: string, data: Record<string, unknown>) => api.post(`/tax-reform/services/${serviceId}/classifications`, data).then(r => r.data),
  rules: () => api.get<TaxRule[]>('/tax-reform/rules').then(r => r.data),
  createRule: (data: Record<string, unknown>) => api.post<TaxRule>('/tax-reform/rules', data).then(r => r.data),
  rates: () => api.get<TaxRate[]>('/tax-reform/rates').then(r => r.data),
  createRate: (data: Record<string, unknown>) => api.post<TaxRate>('/tax-reform/rates', data).then(r => r.data),
  importClassifications: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ImportResult>('/tax-reform/classifications/import', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
  },
  importRates: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api.post<ImportResult>('/tax-reform/rates/import', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
  },
  scenarios: () => api.get<TaxScenario[]>('/tax-reform/scenarios').then(r => r.data),
  createScenario: (data: Record<string, unknown>) => api.post<TaxScenario>('/tax-reform/scenarios', data).then(r => r.data),
  simulations: () => api.get<TaxSimulation[]>('/tax-reform/simulations').then(r => r.data),
  getSimulation: (id: string) => api.get<TaxSimulation>(`/tax-reform/simulations/${id}`).then(r => r.data),
  createSimulation: (data: Record<string, unknown>) => api.post<TaxSimulation>('/tax-reform/simulations', data).then(r => r.data),
};
