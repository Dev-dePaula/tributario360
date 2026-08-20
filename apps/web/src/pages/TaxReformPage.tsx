import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  ClipboardList,
  FileText,
  Gauge,
  Landmark,
  Layers3,
  Percent,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  Company,
  ImportResult,
  ReformClassification,
  ReformReadiness,
  ReformSummary,
  TaxRate,
  TaxRule,
  TaxScenario,
  TaxSimulation,
  companyApi,
  productApi,
  reformApi,
  serviceApi,
} from '../services/data.service';

type Tab = 'overview' | 'classifications' | 'rules' | 'rates' | 'scenarios' | 'simulator' | 'readiness';
type Modal = 'classification' | 'rule' | 'rate' | 'scenario' | 'import-classification' | 'import-rate' | null;

const CLASSIFICATION_TEMPLATE_CSV = 'cstIbsCbs,cclassTrib,ccredPres,description,legalBasis,source,sourceVersion,validFrom,validUntil\nSUBSTITUA_PELO_CODIGO_OFICIAL,SUBSTITUA_PELO_CODIGO_OFICIAL,,"Substitua por uma descrição real da classificação",,,,2026-01-01,\n';
const RATE_TEMPLATE_CSV = 'code,name,taxType,rate,validFrom,validUntil,source,sourceVersion\nSUBSTITUA_PELO_CODIGO_OFICIAL,Substitua pelo nome oficial,IBS,0.00,2026-01-01,,,\n';

function downloadTextFile(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

const today = () => new Date().toISOString().slice(0, 10);
const money = (value: unknown) => Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('pt-BR') : '—';

export function TaxReformPage() {
  const [tab, setTab] = useState<Tab>('overview');
  const [modal, setModal] = useState<Modal>(null);
  const [summary, setSummary] = useState<ReformSummary | null>(null);
  const [readiness, setReadiness] = useState<ReformReadiness | null>(null);
  const [classifications, setClassifications] = useState<ReformClassification[]>([]);
  const [rules, setRules] = useState<TaxRule[]>([]);
  const [rates, setRates] = useState<TaxRate[]>([]);
  const [scenarios, setScenarios] = useState<TaxScenario[]>([]);
  const [simulations, setSimulations] = useState<TaxSimulation[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string; ncm?: string | null }>>([]);
  const [services, setServices] = useState<Array<{ id: string; name: string; nbs?: string | null }>>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedSimulation, setSelectedSimulation] = useState<TaxSimulation | null>(null);

  async function load() {
    try {
      setLoading(true);
      setError('');
      const [summaryData, readinessData, classificationData, ruleData, rateData, scenarioData, simulationData, companyData, productData, serviceData] = await Promise.all([
        reformApi.summary(), reformApi.readiness(), reformApi.classifications(), reformApi.rules(), reformApi.rates(), reformApi.scenarios(), reformApi.simulations(), companyApi.list(), productApi.list(), serviceApi.list(),
      ]);
      setSummary(summaryData);
      setReadiness(readinessData);
      setClassifications(classificationData);
      setRules(ruleData);
      setRates(rateData);
      setScenarios(scenarioData);
      setSimulations(simulationData);
      setCompanies(companyData);
      setProducts(productData);
      setServices(serviceData);
    } catch (err: unknown) {
      setError(readError(err, 'Não foi possível carregar o módulo de Reforma Tributária.'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  const filteredClassifications = useMemo(() => classifications.filter(item => `${item.cstIbsCbs || ''} ${item.cclassTrib || ''} ${item.description || ''}`.toLowerCase().includes(query.toLowerCase())), [classifications, query]);
  const tabs: Array<{ key: Tab; label: string; icon: typeof Gauge }> = [
    { key: 'overview', label: 'Visão geral', icon: Gauge },
    { key: 'classifications', label: 'Classificações', icon: Layers3 },
    { key: 'rules', label: 'Regras versionadas', icon: BookOpenCheck },
    { key: 'rates', label: 'Alíquotas', icon: Percent },
    { key: 'scenarios', label: 'Cenários', icon: Landmark },
    { key: 'simulator', label: 'Simulador', icon: Calculator },
    { key: 'readiness', label: 'Prontidão', icon: ShieldCheck },
  ];

  async function saveClassification(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { setSaving(true); await reformApi.createClassification(data); setModal(null); setNotice('Classificação criada e registrada para revisão.'); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar a classificação.')); } finally { setSaving(false); }
  }

  async function saveRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    for (const key of ['conditions', 'actions']) {
      try { data[key] = JSON.parse(String(data[key] || '{}')); } catch { setError(`O campo ${key} precisa conter um JSON válido.`); return; }
    }
    try { setSaving(true); await reformApi.createRule(data); setModal(null); setNotice('Regra versionada criada em modo de revisão.'); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar a regra.')); } finally { setSaving(false); }
  }

  async function saveRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { setSaving(true); await reformApi.createRate(data); setModal(null); setNotice('Alíquota cadastrada com sucesso.'); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar a alíquota.')); } finally { setSaving(false); }
  }

  async function saveScenario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { setSaving(true); await reformApi.createScenario(data); setModal(null); setNotice('Cenário salvo no ambiente atual.'); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar o cenário.')); } finally { setSaving(false); }
  }

  return <div className="page-frame reform-page">
    <header className="page-header">
      <div><span className="eyebrow">MÓDULO FISCAL / RTC</span><h1>Reforma Tributária</h1><p>Organize classificações, regras e impactos da transição em um ambiente versionado.</p></div>
      <div className="page-actions"><button className="secondary" onClick={() => void load()}><RefreshCw size={16} /> Atualizar</button><button className="primary small" onClick={() => setTab('simulator')}><Calculator size={16} /> Nova simulação</button></div>
    </header>
    {error && <div className="alert error">{error}</div>}
    {notice && <div className="alert success">{notice}</div>}
    <section className="hero-card reform-hero"><div><span className="pill dark">PREPARAÇÃO PARA A TRANSIÇÃO</span><h1>Uma base de regras para decisões mais seguras.</h1><p>Cadastre classificações, documente a fonte normativa e compare cenários. Os resultados são gerenciais e precisam de validação fiscal antes de uso oficial.</p><div className="hero-actions"><span><ShieldCheck size={16} /> Dados segregados por ambiente</span><span><Sparkles size={16} /> Regras com vigência</span></div></div><div className="reform-score"><Gauge size={31} /><strong>{summary?.readinessScore ?? 0}%</strong><span>prontidão estimada</span></div></section>
    <nav className="reform-tabs">{tabs.map(item => { const Icon = item.icon; return <button key={item.key} className={tab === item.key ? 'reform-tab active' : 'reform-tab'} onClick={() => setTab(item.key)}><Icon size={15} />{item.label}</button>; })}</nav>
    {loading ? <section className="panel"><div className="loading-rows"><span /><span /><span /></div></section> : <>
      {tab === 'overview' && <Overview summary={summary} simulations={simulations} classifications={classifications} setTab={setTab} />}
      {tab === 'classifications' && <ClassificationsTab classifications={filteredClassifications} products={products} services={services} query={query} setQuery={setQuery} onCreate={() => setModal('classification')} onImport={() => setModal('import-classification')} />}
      {tab === 'rules' && <RulesTab rules={rules} onCreate={() => setModal('rule')} />}
      {tab === 'rates' && <RatesTab rates={rates} onCreate={() => setModal('rate')} onImport={() => setModal('import-rate')} />}
      {tab === 'scenarios' && <ScenariosTab scenarios={scenarios} onCreate={() => setModal('scenario')} />}
      {tab === 'simulator' && <SimulatorTab companies={companies} scenarios={scenarios} simulations={simulations} selected={selectedSimulation} setSelected={setSelectedSimulation} onSaved={() => { setNotice('Simulação concluída e armazenada no histórico.'); void load(); }} />}
      {tab === 'readiness' && <ReadinessTab readiness={readiness} />}
    </>}
    {modal === 'classification' && <Modal title="Nova classificação tributária" description="Registre códigos, vigência e fonte para revisão interna." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveClassification}><div className="form-grid two"><ReformField label="CST IBS/CBS" name="cstIbsCbs" placeholder="Ex.: 000" /><ReformField label="cClassTrib" name="cclassTrib" placeholder="Código oficial" /><ReformField label="cCredPres" name="ccredPres" placeholder="Opcional" /><ReformField label="Vigência inicial" name="validFrom" type="date" defaultValue={today()} /></div><ReformField label="Descrição" name="description" placeholder="Descrição da classificação" required /><ReformField label="Base legal / referência" name="legalBasis" placeholder="Lei, nota técnica ou ato normativo" /><div className="form-grid two"><ReformField label="Fonte" name="source" placeholder="Portal oficial" /><ReformField label="Versão da fonte" name="sourceVersion" placeholder="Versão/data" /></div><div className="form-actions"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar classificação'}</button></div></form></Modal>}
    {modal === 'rule' && <Modal title="Nova regra versionada" description="A regra é criada em rascunho/revisão e mantém condições e ações em JSON." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveRule}><div className="form-grid two"><ReformField label="Código" name="code" placeholder="RTC-IBS-001" required /><ReformField label="Versão" name="version" placeholder="1.0" required /><ReformField label="Tipo de tributo" name="taxType" as="select" options={['IBS', 'CBS', 'IS', 'ICMS', 'ISS', 'IPI', 'PIS', 'COFINS']} /><ReformField label="Vigência inicial" name="validFrom" type="date" defaultValue={today()} /></div><ReformField label="Nome" name="name" placeholder="Nome da regra" required /><ReformField label="Base legal" name="legalBasis" placeholder="Referência normativa" /><ReformField label="Condições (JSON)" name="conditions" as="textarea" defaultValue={'{}'} required /><ReformField label="Ações (JSON)" name="actions" as="textarea" defaultValue={'{}'} required /><div className="form-actions"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar regra'}</button></div></form></Modal>}
    {modal === 'rate' && <Modal title="Nova alíquota" description="Registre a alíquota oficial com vigência e fonte." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveRate}><div className="form-grid two"><ReformField label="Código" name="code" placeholder="Ex.: IBS-PADRAO" required /><ReformField label="Tipo de tributo" name="taxType" as="select" options={['IBS', 'CBS', 'IS', 'ICMS', 'ISS', 'IPI', 'PIS', 'COFINS']} required /></div><ReformField label="Nome" name="name" placeholder="Nome da alíquota" required /><div className="form-grid two"><ReformField label="Alíquota (%)" name="rate" type="number" step="0.000001" placeholder="0.00" required /><ReformField label="Vigência inicial" name="validFrom" type="date" defaultValue={today()} required /></div><div className="form-grid two"><ReformField label="Fonte" name="source" placeholder="Portal oficial" /><ReformField label="Versão da fonte" name="sourceVersion" placeholder="Versão/data" /></div><div className="form-actions"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar alíquota'}</button></div></form></Modal>}
    {modal === 'import-classification' && <ImportModal kind="classification" onClose={() => setModal(null)} onDone={() => { setModal(null); setNotice('Classificações importadas com sucesso.'); void load(); }} />}
    {modal === 'import-rate' && <ImportModal kind="rate" onClose={() => setModal(null)} onDone={() => { setModal(null); setNotice('Alíquotas importadas com sucesso.'); void load(); }} />}
    {modal === 'scenario' && <Modal title="Novo cenário de transição" description="Use cenários para comparar hipóteses sem alterar documentos oficiais." onClose={() => setModal(null)}><form className="modal-form" onSubmit={saveScenario}><ReformField label="Nome" name="name" placeholder="Ex.: Operação padrão 2027" required /><div className="form-grid two"><ReformField label="Tipo" name="type" as="select" options={['CURRENT', 'TRANSITION', 'REFORM', 'CUSTOM']} /><ReformField label="Data de referência" name="referenceDate" type="date" defaultValue={today()} /></div><ReformField label="Empresa (opcional)" name="companyId" as="select" options={companies.map(company => ({ value: company.id, label: company.tradeName || company.legalName }))} emptyLabel="Todas as empresas" /><ReformField label="Observações" name="notes" as="textarea" placeholder="Premissas e limitações do cenário" /><div className="form-actions"><button type="button" className="secondary" onClick={() => setModal(null)}>Cancelar</button><button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar cenário'}</button></div></form></Modal>}
  </div>;
}

function Overview({ summary, simulations, classifications, setTab }: { summary: ReformSummary | null; simulations: TaxSimulation[]; classifications: ReformClassification[]; setTab: (tab: Tab) => void }) {
  const metrics = [
    { label: 'Classificações', value: summary?.classifications || 0, icon: Layers3, tone: 'blue' },
    { label: 'Regras versionadas', value: summary?.rules || 0, icon: BookOpenCheck, tone: 'violet' },
    { label: 'Cenários criados', value: summary?.scenarios || 0, icon: Landmark, tone: 'green' },
    { label: 'Simulações', value: summary?.simulations || 0, icon: Calculator, tone: 'orange' },
  ];
  return <>
    <section className="metric-grid">{metrics.map(metric => <div className="metric" key={metric.label}><div className={`metric-icon ${metric.tone}`}><metric.icon size={19} /></div><div><span>{metric.label}</span><b>{metric.value}</b></div></div>)}</section>
    <div className="dashboard-grid"><section className="panel"><PanelHeader title="Últimas simulações" subtitle="Resultados gerenciais armazenados no ambiente." action={<button className="text-link button-link" onClick={() => setTab('simulator')}>Abrir simulador <BarChart3 size={14} /></button>} />{simulations.length === 0 ? <Empty icon={Calculator} title="Nenhuma simulação ainda" description="Execute uma simulação para visualizar IBS, CBS, IS e crédito estimado." action={<button className="primary small" onClick={() => setTab('simulator')}>Começar agora</button>} /> : <div className="table-wrap"><table><thead><tr><th>Operação</th><th>Empresa</th><th>Base</th><th>Tributos estimados</th><th>Data</th></tr></thead><tbody>{simulations.slice(0, 6).map(item => <tr key={item.id}><td><b>{item.operationType}</b><small>{item.documentType}</small></td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td>{money(item.taxableBase)}</td><td><b>{money(item.totalTax)}</b></td><td>{dateLabel(item.createdAt)}</td></tr>)}</tbody></table></div>}</section><section className="panel"><PanelHeader title="Cobertura do catálogo" subtitle="Itens com classificação vinculada." /><div className="reform-progress"><div><span>Produtos classificados</span><b>{summary?.classifiedProducts || 0} / {summary?.products || 0}</b></div><div className="progress-track"><i style={{ width: `${progress(summary?.classifiedProducts, summary?.products)}%` }} /></div><div><span>Serviços classificados</span><b>{summary?.classifiedServices || 0} / {summary?.services || 0}</b></div><div className="progress-track"><i className="violet" style={{ width: `${progress(summary?.classifiedServices, summary?.services)}%` }} /></div></div><div className="reform-callout"><AlertTriangle size={16} /><span>Classificações devem ser conferidas com a fonte oficial e com o responsável fiscal.</span></div><button className="secondary full-width" onClick={() => setTab('classifications')}><Layers3 size={15} /> Revisar classificações ({classifications.length})</button></section></div>
  </>;
}

function ClassificationsTab({ classifications, products, services, query, setQuery, onCreate, onImport }: { classifications: ReformClassification[]; products: Array<{ id: string; name: string; ncm?: string | null }>; services: Array<{ id: string; name: string; nbs?: string | null }>; query: string; setQuery: (value: string) => void; onCreate: () => void; onImport: () => void }) {
  return <section className="panel"><PanelHeader title="Classificações tributárias" subtitle="CST IBS/CBS, cClassTrib, cCredPres e metadados de fonte." action={<><button className="secondary" onClick={onImport}><Upload size={15} /> Importar em massa</button><button className="primary small" onClick={onCreate}><Plus size={15} /> Nova classificação</button></>} /><div className="reform-info"><BookOpenCheck size={16} /><span>Os códigos abaixo são armazenados com vigência e fonte. O sistema não presume que um código seja aplicável sem revisão.</span></div><div className="list-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por CST, cClassTrib ou descrição" /></div><span className="result-count">{classifications.length} registro(s)</span></div>{classifications.length === 0 ? <Empty icon={Layers3} title="Nenhuma classificação cadastrada" description="Comece registrando a classificação e a referência normativa usada." action={<button className="primary small" onClick={onCreate}>Cadastrar classificação</button>} /> : <div className="table-wrap"><table><thead><tr><th>CST IBS/CBS</th><th>cClassTrib</th><th>Descrição</th><th>Vigência</th><th>Revisão</th><th>Regras</th></tr></thead><tbody>{classifications.map(item => <tr key={item.id}><td><b>{item.cstIbsCbs || '—'}</b><small>{item.ccredPres ? `cCredPres ${item.ccredPres}` : 'Sem cCredPres'}</small></td><td><b>{item.cclassTrib || 'Não informado'}</b><small>{item.source || 'Fonte não registrada'}</small></td><td>{item.description || '—'}<small>{item.legalBasis || 'Base legal pendente'}</small></td><td>{dateLabel(item.validFrom)}<small>{item.validUntil ? `até ${dateLabel(item.validUntil)}` : 'sem término'}</small></td><td><span className={`status ${item.reviewStatus === 'APPROVED' ? 'completed' : 'pending'}`}>{reviewLabel(item.reviewStatus)}</span></td><td>{item.rules?.length || 0}</td></tr>)}</tbody></table></div>}{(products.length + services.length) === 0 && <div className="alert error reform-footer-alert">Cadastre produtos ou serviços antes de vincular classificações ao catálogo.</div>}</section>;
}

function RulesTab({ rules, onCreate }: { rules: TaxRule[]; onCreate: () => void }) {
  return <section className="panel"><PanelHeader title="Regras versionadas" subtitle="Condições, ações, vigência e base legal ficam preservadas por versão." action={<button className="primary small" onClick={onCreate}><Plus size={15} /> Nova regra</button>} />{rules.length === 0 ? <Empty icon={BookOpenCheck} title="Nenhuma regra cadastrada" description="Cadastre uma regra em modo de revisão para iniciar a governança fiscal." action={<button className="primary small" onClick={onCreate}>Cadastrar regra</button>} /> : <div className="table-wrap"><table><thead><tr><th>Regra</th><th>Componente</th><th>Status</th><th>Versão atual</th><th>Vigência</th><th>Base legal</th></tr></thead><tbody>{rules.map(item => { const version = item.versions?.[0]; return <tr key={item.id}><td><b>{item.code}</b><small>{item.name}</small></td><td>{item.taxType || '—'}</td><td><span className={`status ${item.status === 'ACTIVE' ? 'completed' : 'pending'}`}>{item.status}</span></td><td>{version?.version || '—'}</td><td>{dateLabel(version?.validFrom)}<small>{version?.validUntil ? `até ${dateLabel(version.validUntil)}` : 'vigente até revisão'}</small></td><td>{item.legalBasis || 'Pendente'}</td></tr>; })}</tbody></table></div>}</section>;
}

function RatesTab({ rates, onCreate, onImport }: { rates: TaxRate[]; onCreate: () => void; onImport: () => void }) {
  return <section className="panel"><PanelHeader title="Alíquotas" subtitle="Alíquotas oficiais de IBS, CBS, IS e demais tributos, com vigência e fonte." action={<><button className="secondary" onClick={onImport}><Upload size={15} /> Importar em massa</button><button className="primary small" onClick={onCreate}><Plus size={15} /> Nova alíquota</button></>} />{rates.length === 0 ? <Empty icon={Percent} title="Nenhuma alíquota cadastrada" description="Cadastre ou importe as alíquotas oficiais para uso no simulador." action={<button className="primary small" onClick={onCreate}>Cadastrar alíquota</button>} /> : <div className="table-wrap"><table><thead><tr><th>Código</th><th>Nome</th><th>Tributo</th><th>Alíquota</th><th>Vigência</th></tr></thead><tbody>{rates.map(item => <tr key={item.id}><td><b>{item.code}</b><small>{item.source || 'Fonte não registrada'}</small></td><td>{item.name}</td><td>{item.taxType}</td><td>{Number(item.rate).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 6 })}%</td><td>{dateLabel(item.validFrom)}<small>{item.validUntil ? `até ${dateLabel(item.validUntil)}` : 'sem término'}</small></td></tr>)}</tbody></table></div>}</section>;
}

function ImportModal({ kind, onClose, onDone }: { kind: 'classification' | 'rate'; onClose: () => void; onDone: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const title = kind === 'classification' ? 'Importar classificações' : 'Importar alíquotas';
  const templateName = kind === 'classification' ? 'modelo-classificacoes.csv' : 'modelo-aliquotas.csv';
  const templateContent = kind === 'classification' ? CLASSIFICATION_TEMPLATE_CSV : RATE_TEMPLATE_CSV;

  async function submit() {
    if (!file) return;
    try {
      setBusy(true);
      setError('');
      const response = kind === 'classification' ? await reformApi.importClassifications(file) : await reformApi.importRates(file);
      setResult(response);
      if (response.errors.length === 0) onDone();
    } catch (err: unknown) {
      setError(readError(err, 'Não foi possível importar o arquivo.'));
    } finally {
      setBusy(false);
    }
  }

  return <Modal title={title} description="Envie um arquivo CSV ou JSON com vários registros de uma vez. Nenhum código oficial vem pré-cadastrado — baixe o modelo e preencha com a fonte oficial vigente." onClose={onClose}>
    <div className="modal-form">
      <button type="button" className="secondary full-width" onClick={() => downloadTextFile(templateContent, templateName)}><FileText size={15} /> Baixar modelo CSV</button>
      <label className="field"><span>Arquivo (.csv ou .json)</span><input type="file" accept=".csv,.json" onChange={event => { setFile(event.target.files?.[0] || null); setResult(null); setError(''); }} /></label>
      {error && <div className="alert error">{error}</div>}
      {result && <div className={result.errors.length > 0 ? 'alert error' : 'alert success'}>
        <p>{result.imported} de {result.totalRows} registro(s) importado(s).</p>
        {result.errors.length > 0 && <ul>{result.errors.map(item => <li key={item.row}>Registro {item.row}: {item.message}</li>)}</ul>}
      </div>}
      <div className="form-actions"><button type="button" className="secondary" onClick={onClose}>Fechar</button><button type="button" className="primary" disabled={!file || busy} onClick={() => void submit()}>{busy ? 'Importando...' : 'Importar'}</button></div>
    </div>
  </Modal>;
}

function ScenariosTab({ scenarios, onCreate }: { scenarios: TaxScenario[]; onCreate: () => void }) {
  return <section className="panel"><PanelHeader title="Cenários de transição" subtitle="Hipóteses gerenciais para comparar o regime atual, transição e reforma." action={<button className="primary small" onClick={onCreate}><Plus size={15} /> Novo cenário</button>} />{scenarios.length === 0 ? <Empty icon={Landmark} title="Nenhum cenário criado" description="Crie uma hipótese e associe-a às simulações para manter o contexto." action={<button className="primary small" onClick={onCreate}>Criar cenário</button>} /> : <div className="table-wrap"><table><thead><tr><th>Cenário</th><th>Tipo</th><th>Empresa</th><th>Referência</th><th>Status</th></tr></thead><tbody>{scenarios.map(item => <tr key={item.id}><td><b>{item.name}</b><small>{item.notes || 'Sem observações'}</small></td><td>{scenarioLabel(item.type)}</td><td>{item.company?.tradeName || item.company?.legalName || 'Todas'}</td><td>{dateLabel(item.referenceDate)}</td><td><span className="status completed">Ativo</span></td></tr>)}</tbody></table></div>}</section>;
}

function SimulatorTab({ companies, scenarios, simulations, selected, setSelected, onSaved }: { companies: Company[]; scenarios: TaxScenario[]; simulations: TaxSimulation[]; selected: TaxSimulation | null; setSelected: (value: TaxSimulation | null) => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { setSaving(true); const created = await reformApi.createSimulation(data); setSelected(created); event.currentTarget.reset(); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível executar a simulação.')); } finally { setSaving(false); }
  }
  return <div className="simulator-grid"><section className="panel"><PanelHeader title="Simulador de impacto" subtitle="Cálculo transparente sobre uma base informada pelo usuário." /><div className="reform-info"><Calculator size={16} /><span>A simulação aplica apenas as alíquotas informadas no formulário. Ela não consulta automaticamente uma regra fiscal oficial.</span></div>{error && <div className="alert error">{error}</div>}<form className="modal-form" onSubmit={submit}><div className="form-grid two"><ReformField label="Empresa" name="companyId" as="select" options={companies.map(company => ({ value: company.id, label: company.tradeName || company.legalName }))} required emptyLabel="Selecione" /><ReformField label="Cenário" name="scenarioId" as="select" options={scenarios.map(scenario => ({ value: scenario.id, label: scenario.name }))} emptyLabel="Sem cenário" /><ReformField label="Tipo de documento" name="documentType" defaultValue="NF-e" required /><ReformField label="Tipo de operação" name="operationType" defaultValue="Venda de mercadoria" required /><ReformField label="Data de referência" name="referenceDate" type="date" defaultValue={today()} required /><ReformField label="Nome da simulação" name="name" placeholder="Opcional" /></div><div className="form-section-title"><SlidersHorizontal size={14} /> Composição da base</div><div className="form-grid two"><ReformField label="Subtotal" name="subtotal" type="number" step="0.01" defaultValue="1000" required /><ReformField label="Descontos" name="discounts" type="number" step="0.01" defaultValue="0" /><ReformField label="Frete" name="freight" type="number" step="0.01" defaultValue="0" /><ReformField label="Seguro" name="insurance" type="number" step="0.01" defaultValue="0" /><ReformField label="Outras despesas" name="otherCharges" type="number" step="0.01" defaultValue="0" /><ReformField label="Crédito estimado" name="estimatedCredit" type="number" step="0.01" defaultValue="0" /></div><div className="form-section-title"><Landmark size={14} /> Alíquotas informadas para o cenário</div><div className="form-grid three"><ReformField label="IBS (%)" name="ibsRate" type="number" step="0.000001" defaultValue="0" /><ReformField label="CBS (%)" name="cbsRate" type="number" step="0.000001" defaultValue="0" /><ReformField label="IS (%)" name="isRate" type="number" step="0.000001" defaultValue="0" /></div><button className="primary full-width" disabled={saving}>{saving ? 'Calculando...' : 'Executar simulação'}</button></form></section><section className="panel simulation-result"><PanelHeader title="Resultado" subtitle="Memória de cálculo e histórico recente." />{selected ? <SimulationResult item={selected} /> : <Empty icon={BarChart3} title="Aguardando simulação" description="Preencha os dados ao lado para visualizar o impacto estimado." />}{simulations.length > 0 && <div className="simulation-history"><h4>Histórico recente</h4>{simulations.slice(0, 5).map(item => <button key={item.id} className="history-item" onClick={() => setSelected(item)}><span><b>{item.name || item.operationType}</b><small>{dateLabel(item.createdAt)} · {item.documentType}</small></span><strong>{money(item.totalTax)}</strong></button>)}</div>}</section></div>;
}

function SimulationResult({ item }: { item: TaxSimulation }) {
  const output = item.result?.outputs;
  return <div className="result-card"><div className="result-total"><span>Tributos estimados</span><strong>{money(output?.totalTax ?? item.totalTax)}</strong><small>Base de cálculo: {money(output?.taxableBase ?? item.taxableBase)}</small></div><div className="result-grid"><div><span>IBS</span><b>{money(output?.ibsAmount ?? item.ibsAmount)}</b><small>{item.ibsRate}%</small></div><div><span>CBS</span><b>{money(output?.cbsAmount ?? item.cbsAmount)}</b><small>{item.cbsRate}%</small></div><div><span>IS</span><b>{money(output?.isAmount ?? item.isAmount)}</b><small>{item.isRate}%</small></div><div><span>Crédito</span><b>{money(output?.estimatedCredit ?? item.estimatedCredit)}</b><small>estimado</small></div></div>{output?.netEstimatedTax !== undefined && <div className="result-net"><span>Tributo líquido estimado</span><b>{money(output.netEstimatedTax)}</b></div>}<div className="memory-list"><b>Memória de cálculo</b>{(item.result?.memory || []).map(line => <p key={line}>{line}</p>)}</div><div className="reform-callout"><AlertTriangle size={15} /><span>{item.result?.disclaimer || 'Resultado gerencial, sujeito a revisão.'}</span></div></div>;
}

function ReadinessTab({ readiness }: { readiness: ReformReadiness | null }) {
  return <div className="readiness-grid"><section className="panel"><PanelHeader title="Checklist de prontidão" subtitle="Acompanhamento operacional da preparação do ambiente." /><div className="readiness-score"><div className="score-ring"><strong>{readiness?.readinessScore ?? 0}%</strong><span>prontidão</span></div><div><h3>Preparação em evolução</h3><p>O indicador combina existência de cadastros, classificações, regras, documentos e simulações. Ele não certifica conformidade fiscal.</p></div></div><div className="check-list">{(readiness?.checks || []).map(check => <div className="check-row" key={check.key}>{check.status === 'READY' ? <CheckCircle2 className="check-ready" size={19} /> : <XCircle className="check-pending" size={19} />}<div><b>{check.label}</b><small>{check.detail}</small></div><span className={`status ${check.status === 'READY' ? 'completed' : 'pending'}`}>{check.status === 'READY' ? 'Pronto' : 'Pendente'}</span></div>)}</div></section><section className="panel"><PanelHeader title="Governança recomendada" subtitle="Antes de usar qualquer resultado em produção." /><div className="security-list"><div><BookOpenCheck size={17} /><span><b>Manter fonte e versão</b><small>Registre a referência oficial usada e a data de revisão de cada regra.</small></span></div><div><ClipboardList size={17} /><span><b>Revisar classificações</b><small>Valide NCM, NBS, CST IBS/CBS e cClassTrib com o responsável fiscal.</small></span></div><div><FileText size={17} /><span><b>Preparar documentos</b><small>O módulo gerencia dados e simulações; a integração de transmissão fiscal exige etapa própria.</small></span></div><div><ShieldCheck size={17} /><span><b>Separar simulação de apuração</b><small>Resultados gerenciais não substituem escrituração, validação de leiaute ou homologação.</small></span></div></div></section></div>;
}

function Modal({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: React.ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><div className="modal"><div className="modal-head"><div><h3>{title}</h3><p>{description}</p></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>{children}</div></div>;
}

function ReformField({ label, name, type = 'text', placeholder, defaultValue, required, step, as = 'input', options, emptyLabel }: { label: string; name: string; type?: string; placeholder?: string; defaultValue?: string; required?: boolean; step?: string; as?: 'input' | 'select' | 'textarea'; options?: Array<string | { value: string; label: string }>; emptyLabel?: string }) {
  return <label className="field"><span>{label}{required && <i>*</i>}</span>{as === 'select' ? <select name={name} defaultValue={defaultValue || ''} required={required}>{emptyLabel && <option value="">{emptyLabel}</option>}{(options || []).map(option => typeof option === 'string' ? <option value={option} key={option}>{option}</option> : <option value={option.value} key={option.value}>{option.label}</option>)}</select> : as === 'textarea' ? <textarea name={name} placeholder={placeholder} defaultValue={defaultValue} required={required} rows={4} /> : <input name={name} type={type} placeholder={placeholder} defaultValue={defaultValue} required={required} step={step} />}</label>;
}

function PanelHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) { return <div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div>{action}</div>; }
function Empty({ icon: Icon, title, description, action }: { icon: typeof Gauge; title: string; description: string; action?: React.ReactNode }) { return <div className="empty"><div className="empty-icon"><Icon size={22} /></div><b>{title}</b><span>{description}</span>{action}</div>; }
function progress(value?: number, total?: number) { return total ? Math.min(100, Math.round((value || 0) / total * 100)) : 0; }
function reviewLabel(value: string) { return value === 'APPROVED' ? 'Aprovada' : value === 'DRAFT' ? 'Rascunho' : 'Em revisão'; }
function scenarioLabel(value: string) { return ({ CURRENT: 'Atual', TRANSITION: 'Transição', REFORM: 'Reforma', CUSTOM: 'Personalizado' } as Record<string, string>)[value] || value; }
function readError(error: unknown, fallback: string) { const response = error as { response?: { data?: { message?: string | string[] } } }; const message = response?.response?.data?.message; return Array.isArray(message) ? message.join(', ') : message || fallback; }
