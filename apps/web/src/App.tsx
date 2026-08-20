import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity, ArrowUpRight, BarChart3, Bell, BookOpenCheck, Box, Building2, Landmark,
  ChevronDown, ClipboardCheck, FileCheck2, FileText, FolderKanban, LayoutDashboard,
  LogOut, Mail, Menu, Package, Plus, RefreshCw, Search, Settings, ShieldCheck, ShieldOff, Smartphone, Truck,
  UserPlus, UserRound, Users, X, Zap,
} from 'lucide-react';
import { AuthUser, acceptInvite, forgotPassword, getStoredToken, getStoredUser, login, logout as logoutSession, me, register, resetPassword, verifyMfa } from './services/auth.service';
import { AppUser, Invitation, invitationApi, userApi } from './services/user.service';
import { mfaApi } from './services/mfa.service';
import { TaxReformPage } from './pages/TaxReformPage';
import {
  Audit, auditApi, AuditFinding, auditFindingApi, Company, companyApi, Contact, customerApi, DashboardSummary, dashboardApi,
  documentApi, FiscalDocument, Product, productApi, ServiceItem, serviceApi, supplierApi,
} from './services/data.service';

function App() {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredToken() ? getStoredUser() : null);

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage mode="login" onAuth={setUser} />} />
      <Route path="/cadastro" element={user ? <Navigate to="/" replace /> : <AuthPage mode="register" onAuth={setUser} />} />
      <Route path="/convite/aceitar" element={user ? <Navigate to="/" replace /> : <AcceptInvitePage onAuth={setUser} />} />
      <Route path="/esqueci-senha" element={user ? <Navigate to="/" replace /> : <ForgotPasswordPage />} />
      <Route path="/redefinir-senha" element={user ? <Navigate to="/" replace /> : <ResetPasswordPage />} />
      <Route path="/*" element={user ? <AppLayout user={user} onLogout={() => setUser(null)} onUserUpdate={setUser} /> : <Navigate to="/login" replace />} />
    </Routes>
  );
}

function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <section className="auth-brand">
        <div className="brand"><div className="brand-icon"><ShieldCheck size={25} /></div><div><strong>TRIBUTÁRIO<span>360</span></strong><small>Inteligência tributária</small></div></div>
        <div className="brand-copy">
          <span className="pill">Plataforma de gestão tributária</span>
          <h1>Decisões fiscais mais seguras, todos os dias.</h1>
          <p>Centralize empresas, cadastros, documentos e auditorias em um ambiente profissional, organizado e preparado para evoluir.</p>
          <div className="trust-row"><span><ShieldCheck size={16} /> Ambiente protegido</span><span><Activity size={16} /> Visão em tempo real</span></div>
        </div>
        <small className="copyright">© 2026 Tributário360 · Gestão inteligente para o seu negócio</small>
      </section>
      <section className="auth-form">
        <div className="form-card">
          <div className="mobile-brand brand"><div className="brand-icon"><ShieldCheck size={25} /></div><div><strong>TRIBUTÁRIO<span>360</span></strong><small>Inteligência tributária</small></div></div>
          {children}
        </div>
      </section>
    </div>
  );
}

function AuthPage({ mode, onAuth }: { mode: 'login' | 'register'; onAuth: (user: AuthUser) => void }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [challengeToken, setChallengeToken] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [useBackupCode, setUseBackupCode] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    if (password.length < 8) return setMessage('A senha deve ter pelo menos 8 caracteres.');
    if (mode === 'register' && !name.trim()) return setMessage('Informe seu nome.');

    try {
      setLoading(true);
      if (mode === 'register') {
        const created = await register({ name: name.trim(), email: email.trim(), password });
        const logged = await login({ email: created.email, password });
        if ('mfaRequired' in logged) { setChallengeToken(logged.challengeToken); return; }
        onAuth(logged.user);
      } else {
        const logged = await login({ email: email.trim(), password });
        if ('mfaRequired' in logged) { setChallengeToken(logged.challengeToken); return; }
        onAuth(logged.user);
      }
      navigate('/', { replace: true });
    } catch (error: unknown) {
      setMessage(readError(error, 'Não foi possível concluir a operação.'));
    } finally {
      setLoading(false);
    }
  }

  async function submitMfa(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      setLoading(true);
      const result = await verifyMfa({ challengeToken, ...(useBackupCode ? { backupCode: mfaCode } : { code: mfaCode }) });
      onAuth(result.user);
      navigate('/', { replace: true });
    } catch (error: unknown) {
      setMessage(readError(error, 'Código inválido.'));
    } finally {
      setLoading(false);
    }
  }

  if (challengeToken) {
    return (
      <AuthShell>
        <span className="eyebrow">VERIFICAÇÃO EM DUAS ETAPAS</span>
        <h2>Confirme seu acesso</h2>
        <p>{useBackupCode ? 'Informe um dos seus códigos de backup.' : 'Informe o código do seu aplicativo autenticador.'}</p>
        <form onSubmit={submitMfa}>
          <Field label={useBackupCode ? 'Código de backup' : 'Código de 6 dígitos'} value={mfaCode} onChange={setMfaCode} placeholder={useBackupCode ? 'xxxxxxxxxx' : '000000'} />
          {message && <div className="alert error">{message}</div>}
          <button className="primary" disabled={loading || !mfaCode}>{loading ? 'Verificando...' : 'Confirmar'}</button>
        </form>
        <button className="link-button" onClick={() => { setMessage(''); setMfaCode(''); setUseBackupCode(!useBackupCode); }}>
          {useBackupCode ? 'Usar código do aplicativo' : 'Usar código de backup'}
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <span className="eyebrow">ACESSO À PLATAFORMA</span>
      <h2>{mode === 'login' ? 'Bem-vindo de volta' : 'Crie seu ambiente'}</h2>
      <p>{mode === 'login' ? 'Entre para acompanhar sua operação tributária.' : 'Comece com um workspace seguro para sua equipe.'}</p>
      <form onSubmit={submit}>
        {mode === 'register' && <Field label="Nome completo" value={name} onChange={setName} placeholder="Seu nome" />}
        <Field label="E-mail corporativo" value={email} onChange={setEmail} placeholder="voce@empresa.com" type="email" />
        <Field label="Senha" value={password} onChange={setPassword} placeholder="Mínimo de 8 caracteres" type="password" />
        {message && <div className="alert error">{message}</div>}
        <button className="primary" disabled={loading}>{loading ? 'Processando...' : mode === 'login' ? 'Entrar na plataforma' : 'Criar ambiente'}</button>
      </form>
      {mode === 'login' && <button className="link-button" onClick={() => navigate('/esqueci-senha')}>Esqueci minha senha</button>}
      <button className="link-button" onClick={() => { setMessage(''); navigate(mode === 'login' ? '/cadastro' : '/login'); }}>
        {mode === 'login' ? 'Ainda não tenho uma conta' : 'Já tenho uma conta'}
      </button>
    </AuthShell>
  );
}

function AcceptInvitePage({ onAuth }: { onAuth: (user: AuthUser) => void }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteId = searchParams.get('id') || '';
  const inviteToken = searchParams.get('token') || '';
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    if (!inviteId || !inviteToken) return setMessage('Link de convite inválido.');
    if (!name.trim()) return setMessage('Informe seu nome.');
    if (password.length < 8) return setMessage('A senha deve ter pelo menos 8 caracteres.');

    try {
      setLoading(true);
      const result = await acceptInvite({ id: inviteId, token: inviteToken, name: name.trim(), password });
      onAuth(result.user);
      navigate('/', { replace: true });
    } catch (error: unknown) {
      setMessage(readError(error, 'Não foi possível aceitar o convite.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <span className="eyebrow">CONVITE DE EQUIPE</span>
      <h2>Complete seu acesso</h2>
      <p>Defina seu nome e uma senha para entrar no ambiente que convidou você.</p>
      <form onSubmit={submit}>
        <Field label="Nome completo" value={name} onChange={setName} placeholder="Seu nome" />
        <Field label="Senha" value={password} onChange={setPassword} placeholder="Mínimo de 8 caracteres" type="password" />
        {message && <div className="alert error">{message}</div>}
        <button className="primary" disabled={loading || !inviteId || !inviteToken}>{loading ? 'Processando...' : 'Aceitar convite e entrar'}</button>
      </form>
      <button className="link-button" onClick={() => navigate('/login')}>Já tenho uma conta</button>
    </AuthShell>
  );
}

function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    try {
      setLoading(true);
      const result = await forgotPassword(email.trim());
      setMessage(result.message);
      setSent(true);
    } catch (error: unknown) {
      setMessage(readError(error, 'Não foi possível processar a solicitação.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <span className="eyebrow">RECUPERAR ACESSO</span>
      <h2>Esqueci minha senha</h2>
      <p>Informe seu e-mail e enviaremos um link para redefinir sua senha.</p>
      {sent ? (
        <div className="alert success" role="status">{message}</div>
      ) : (
        <form onSubmit={submit}>
          <Field label="E-mail" value={email} onChange={setEmail} placeholder="voce@empresa.com" type="email" required />
          {message && <div className="alert error">{message}</div>}
          <button className="primary" disabled={loading || !email}>{loading ? 'Enviando...' : 'Enviar instruções'}</button>
        </form>
      )}
      <button className="link-button" onClick={() => navigate('/login')}>Voltar ao login</button>
    </AuthShell>
  );
}

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetId = searchParams.get('id') || '';
  const resetToken = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    if (!resetId || !resetToken) return setMessage('Link de redefinição inválido.');
    if (password.length < 8) return setMessage('A senha deve ter pelo menos 8 caracteres.');
    if (password !== confirmPassword) return setMessage('As senhas não coincidem.');

    try {
      setLoading(true);
      await resetPassword({ id: resetId, token: resetToken, password });
      setDone(true);
    } catch (error: unknown) {
      setMessage(readError(error, 'Não foi possível redefinir a senha.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <span className="eyebrow">REDEFINIR SENHA</span>
      <h2>Crie uma nova senha</h2>
      {done ? (
        <>
          <div className="alert success" role="status">Senha redefinida com sucesso. Faça login com sua nova senha.</div>
          <button className="primary" onClick={() => navigate('/login')}>Ir para o login</button>
        </>
      ) : (
        <>
          <p>Escolha uma nova senha para sua conta.</p>
          <form onSubmit={submit}>
            <Field label="Nova senha" value={password} onChange={setPassword} placeholder="Mínimo de 8 caracteres" type="password" />
            <Field label="Confirmar senha" value={confirmPassword} onChange={setConfirmPassword} placeholder="Repita a nova senha" type="password" />
            {message && <div className="alert error">{message}</div>}
            <button className="primary" disabled={loading || !resetId || !resetToken}>{loading ? 'Salvando...' : 'Redefinir senha'}</button>
          </form>
          <button className="link-button" onClick={() => navigate('/login')}>Voltar ao login</button>
        </>
      )}
    </AuthShell>
  );
}

function AppLayout({ user, onLogout, onUserUpdate }: { user: AuthUser; onLogout: () => void; onUserUpdate: (user: AuthUser) => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = [
    { to: '/', label: 'Visão geral', icon: LayoutDashboard, end: true },
    { to: '/empresas', label: 'Empresas', icon: Building2 },
    { to: '/produtos', label: 'Produtos', icon: Package },
    { to: '/servicos', label: 'Serviços', icon: Box },
    { to: '/clientes', label: 'Clientes', icon: Users },
    { to: '/fornecedores', label: 'Fornecedores', icon: Truck },
    { to: '/documentos', label: 'Documentos fiscais', icon: FileText },
    { to: '/auditorias', label: 'Auditorias', icon: ClipboardCheck },
    { to: '/reforma', label: 'Reforma tributária', icon: Landmark },
  ];
  const utilityItems = [
    { to: '/usuarios', label: 'Usuários', icon: UserRound },
    { to: '/configuracoes', label: 'Configurações', icon: Settings },
  ];

  const current = [...navItems, ...utilityItems].find(item => item.to === location.pathname);

  async function handleLogout() {
    try { setLoggingOut(true); await logoutSession(); } finally { onLogout(); navigate('/login', { replace: true }); }
  }

  return (
    <div className="app-shell">
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="side-head">
          <div className="brand"><div className="brand-icon"><ShieldCheck size={21} /></div><div><strong>TRIBUTÁRIO<span>360</span></strong><small>Workspace fiscal</small></div></div>
          <button className="icon-btn mobile-only" onClick={() => setMenuOpen(false)} aria-label="Fechar menu"><X size={19} /></button>
        </div>
        <div className="workspace-switch"><div className="workspace-mark">T</div><div><small>AMBIENTE ATUAL</small><b>{user.tenant?.name || 'Minha organização'}</b></div><ChevronDown size={15} /></div>
        <nav className="primary-nav">
          <span className="nav-label">OPERAÇÃO</span>
          {navItems.map(item => <NavItem key={item.to} {...item} onClick={() => setMenuOpen(false)} />)}
          <span className="nav-label second">ADMINISTRAÇÃO</span>
          {utilityItems.map(item => <NavItem key={item.to} {...item} onClick={() => setMenuOpen(false)} />)}
        </nav>
        <div className="sidebar-footer"><div className="security-note"><ShieldCheck size={16} /><span>Seus dados estão protegidos</span></div><button className="logout" onClick={handleLogout} disabled={loggingOut}><LogOut size={17} />{loggingOut ? 'Saindo...' : 'Encerrar sessão'}</button></div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="icon-btn mobile-only" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={20} /></button>
          <div className="top-heading"><span className="eyebrow">WORKSPACE / {current?.label?.toUpperCase() || 'PLATAFORMA'}</span><h2>{current?.label || 'Visão geral'}</h2></div>
          <div className="top-actions">
            <button className="top-icon" aria-label="Notificações"><Bell size={18} /><i /></button>
            <div className="top-user-wrap" ref={userMenuRef}>
              <button className="top-user" onClick={() => setUserMenuOpen(open => !open)} aria-haspopup="menu" aria-expanded={userMenuOpen}>
                <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
                <div><b>{user.name}</b><small>{roleLabel(user.role)}</small></div>
                <ChevronDown size={15} />
              </button>
              {userMenuOpen && (
                <div className="user-menu" role="menu">
                  <div className="user-menu-head"><b>{user.name}</b><small>{user.email}</small></div>
                  <button className="user-menu-item" role="menuitem" onClick={() => { setUserMenuOpen(false); navigate('/configuracoes'); }}><Settings size={15} /> Configurações</button>
                  <button className="user-menu-item danger" role="menuitem" onClick={handleLogout} disabled={loggingOut}><LogOut size={15} /> {loggingOut ? 'Saindo...' : 'Encerrar sessão'}</button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className="content"><Routes><Route path="/" element={<DashboardPage user={user} />} /><Route path="/empresas" element={<CompaniesPage />} /><Route path="/produtos" element={<ProductsPage />} /><Route path="/servicos" element={<ServicesPage />} /><Route path="/clientes" element={<ContactsPage mode="customers" />} /><Route path="/fornecedores" element={<ContactsPage mode="suppliers" />} /><Route path="/documentos" element={<DocumentsPage />} /><Route path="/auditorias" element={<AuditsPage />} /><Route path="/reforma" element={<TaxReformPage />} />
<Route path="/usuarios" element={<UsersPage currentUser={user} />} /><Route path="/configuracoes" element={<SettingsPage user={user} onUserUpdate={onUserUpdate} />} /><Route path="*" element={<NotFound />} /></Routes></div>
      </main>
    </div>
  );
}

function NavItem({ to, label, icon: Icon, end, onClick }: { to: string; label: string; icon: typeof LayoutDashboard; end?: boolean; onClick: () => void }) {
  return <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => isActive ? 'nav-item active' : 'nav-item'}><Icon size={17} /><span>{label}</span></NavLink>;
}

function DashboardPage({ user }: { user: AuthUser }) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try { setLoading(true); setError(''); const [data, companyList] = await Promise.all([dashboardApi.summary(), companyApi.list()]); setSummary(data); setCompanies(companyList); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível carregar a visão geral.')); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const metrics = [
    { label: 'Empresas ativas', value: summary?.companies ?? 0, icon: Building2, tone: 'blue' },
    { label: 'Produtos cadastrados', value: summary?.products ?? 0, icon: Package, tone: 'violet' },
    { label: 'Documentos fiscais', value: summary?.documents ?? 0, icon: FileCheck2, tone: 'green' },
    { label: 'Auditorias realizadas', value: summary?.audits ?? 0, icon: ClipboardCheck, tone: 'orange' },
  ];

  return <PageFrame title={`Olá, ${user.name.split(' ')[0]}`} subtitle="Acompanhe os principais indicadores do seu ambiente fiscal." action={<button className="secondary" onClick={() => void load()}><RefreshCw size={16} /> Atualizar</button>}>
    {error && <div className="alert error">{error}</div>}
    <section className="hero-card"><div><span className="pill dark">CENTRO DE CONTROLE</span><h1>Uma visão clara para cada decisão tributária.</h1><p>Organize seus cadastros, acompanhe documentos e prepare sua operação para automações com segurança.</p><div className="hero-actions"><a href="/empresas" className="hero-link">Gerenciar empresas <ArrowUpRight size={16} /></a><span><Zap size={16} /> Ambiente pronto para evoluir</span></div></div><div className="hero-graphic"><BarChart3 size={72} /><div className="graphic-line" /></div></section>
    <section className="metric-grid">{metrics.map(metric => <MetricCard key={metric.label} {...metric} loading={loading} />)}</section>
    <div className="dashboard-grid"><section className="panel"><PanelHeader title="Empresas recentes" subtitle="Os ambientes cadastrados na sua organização." action={<a className="text-link" href="/empresas">Ver todas <ArrowUpRight size={14} /></a>} />{loading ? <LoadingRows /> : companies.length === 0 ? <EmptyState icon={Building2} title="Nenhuma empresa cadastrada" description="Cadastre sua primeira empresa para iniciar a operação." link="/empresas" /> : <div className="table-wrap"><table><thead><tr><th>Empresa</th><th>CNPJ</th><th>Regime</th><th>Status</th></tr></thead><tbody>{companies.slice(0, 5).map(company => <tr key={company.id}><td><div className="cell-main"><span className="table-avatar"><Building2 size={15} /></span><div><b>{company.tradeName || company.legalName}</b><small>{company.legalName}</small></div></div></td><td>{formatCnpj(company.cnpj)}</td><td>{taxRegimeLabel(company.taxRegime)}</td><td><StatusBadge value={company.status} /></td></tr>)}</tbody></table></div>}</section><section className="panel activity-panel"><PanelHeader title="Próximos passos" subtitle="Recomendações para completar seu ambiente." /><div className="step-list"><Step icon={Building2} title="Cadastre suas empresas" description="Mantenha CNPJ e regime tributário atualizados." done={companies.length > 0} /><Step icon={Package} title="Organize os produtos" description="Adicione NCM, CEST e demais classificações." done={Boolean(summary?.products)} /><Step icon={ClipboardCheck} title="Execute uma auditoria" description="Identifique pendências antes do fechamento." done={Boolean(summary?.audits)} /></div></section></div>
  </PageFrame>;
}

function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [editing, setEditing] = useState<Company | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() { try { setLoading(true); setCompanies(await companyApi.list()); } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar as empresas.')); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  const filtered = companies.filter(item => `${item.legalName} ${item.tradeName || ''} ${item.cnpj}`.toLowerCase().includes(query.toLowerCase()));

  async function remove(company: Company) { if (!window.confirm(`Inativar ${company.tradeName || company.legalName}?`)) return; try { await companyApi.remove(company.id); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível inativar a empresa.')); } }

  return <PageFrame title="Empresas" subtitle="Cadastre e mantenha os ambientes fiscais da sua organização." action={<><button className="secondary" onClick={() => void load()}><RefreshCw size={16} /> Atualizar</button><button className="primary small" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={16} /> Nova empresa</button></>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><div className="list-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar por empresa ou CNPJ" /></div><span className="result-count">{filtered.length} empresa(s)</span></div>{loading ? <LoadingRows /> : filtered.length === 0 ? <EmptyState icon={Building2} title="Nenhuma empresa encontrada" description="Ajuste sua busca ou cadastre a primeira empresa." /> : <div className="table-wrap"><table><thead><tr><th>Empresa</th><th>CNPJ</th><th>Regime tributário</th><th>Localização</th><th>Status</th><th /></tr></thead><tbody>{filtered.map(company => <tr key={company.id}><td><div className="cell-main"><span className="table-avatar"><Building2 size={15} /></span><div><b>{company.tradeName || company.legalName}</b><small>{company.legalName}</small></div></div></td><td>{formatCnpj(company.cnpj)}</td><td>{taxRegimeLabel(company.taxRegime)}</td><td>{company.city || '—'}{company.state ? ` / ${company.state}` : ''}</td><td><StatusBadge value={company.status} /></td><td><div className="row-actions"><button className="icon-btn" onClick={() => { setEditing(company); setShowForm(true); }} aria-label="Editar"><Settings size={15} /></button><button className="icon-btn danger" onClick={() => void remove(company)} aria-label="Inativar"><X size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>{showForm && <CompanyForm company={editing} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load(); }} />}</PageFrame>;
}

function ProductsPage() {
  const [companies, setCompanies] = useState<Company[]>([]); const [items, setItems] = useState<Product[]>([]); const [editing, setEditing] = useState<Product | null>(null); const [showForm, setShowForm] = useState(false); const [query, setQuery] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  async function load() { try { setLoading(true); const [companyList, productList] = await Promise.all([companyApi.list(), productApi.list()]); setCompanies(companyList); setItems(productList); } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar os produtos.')); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  const filtered = items.filter(item => `${item.name} ${item.sku || ''} ${item.ncm || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <PageFrame title="Produtos" subtitle="Catálogo de produtos e classificações fiscais." action={<button className="primary small" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={16} /> Novo produto</button>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><div className="list-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar produto, SKU ou NCM" /></div><span className="result-count">{filtered.length} produto(s)</span></div>{loading ? <LoadingRows /> : filtered.length === 0 ? <EmptyState icon={Package} title="Nenhum produto cadastrado" description="Adicione produtos para organizar as classificações fiscais." /> : <div className="table-wrap"><table><thead><tr><th>Produto</th><th>SKU</th><th>NCM</th><th>Empresa</th><th>Status</th><th /></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><b>{item.name}</b><small>{item.unit || 'Unidade não informada'}</small></td><td>{item.sku || '—'}</td><td>{item.ncm || '—'}</td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td><StatusBadge value={item.active ? 'ACTIVE' : 'INACTIVE'} /></td><td><div className="row-actions"><button className="icon-btn" onClick={() => { setEditing(item); setShowForm(true); }} aria-label="Editar"><Settings size={15} /></button><button className="icon-btn danger" onClick={() => productApi.remove(item.id).then(load)} aria-label="Inativar"><X size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>{showForm && <ProductForm product={editing} companies={companies} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load(); }} />}</PageFrame>;
}

function ProductForm({ product, companies, onClose, onSaved }: { product: Product | null; companies: Company[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: product?.companyId || companies[0]?.id || '', name: product?.name || '', sku: product?.sku || '', ncm: product?.ncm || '', cest: product?.cest || '', unit: product?.unit || 'UN' });
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); if (product) await productApi.update(product.id, form); else await productApi.create({ ...form, active: true }); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar o produto.')); } finally { setSaving(false); } }
  return <Modal title={product ? 'Editar produto' : 'Novo produto'} subtitle="Cadastre o produto e suas informações fiscais." onClose={onClose}><form className="modal-form" onSubmit={submit}><SelectField label="Empresa" value={form.companyId} onChange={value => setForm({ ...form, companyId: value })} options={companies.map(item => ({ value: item.id, label: item.tradeName || item.legalName }))} /><Field label="Nome do produto" value={form.name} onChange={value => setForm({ ...form, name: value })} required /><div className="form-grid two"><Field label="SKU" value={form.sku} onChange={value => setForm({ ...form, sku: value })} /><Field label="Unidade" value={form.unit} onChange={value => setForm({ ...form, unit: value })} /></div><div className="form-grid two"><Field label="NCM" value={form.ncm} onChange={value => setForm({ ...form, ncm: value })} /><Field label="CEST" value={form.cest} onChange={value => setForm({ ...form, cest: value })} /></div>{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving || !form.companyId || !form.name}>{saving ? 'Salvando...' : 'Salvar produto'}</button></form></Modal>;
}

function ServicesPage() {
  const [companies, setCompanies] = useState<Company[]>([]); const [items, setItems] = useState<ServiceItem[]>([]); const [editing, setEditing] = useState<ServiceItem | null>(null); const [showForm, setShowForm] = useState(false); const [query, setQuery] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  async function load() { try { setLoading(true); const [companyList, serviceList] = await Promise.all([companyApi.list(), serviceApi.list()]); setCompanies(companyList); setItems(serviceList); } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar os serviços.')); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  const filtered = items.filter(item => `${item.name} ${item.code || ''} ${item.nbs || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <PageFrame title="Serviços" subtitle="Serviços prestados, códigos e referências municipais." action={<button className="primary small" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={16} /> Novo serviço</button>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><div className="list-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Buscar serviço, código ou NBS" /></div><span className="result-count">{filtered.length} serviço(s)</span></div>{loading ? <LoadingRows /> : filtered.length === 0 ? <EmptyState icon={Box} title="Nenhum serviço cadastrado" description="Adicione os serviços para organizar sua operação." /> : <div className="table-wrap"><table><thead><tr><th>Serviço</th><th>Código</th><th>NBS</th><th>Empresa</th><th>Status</th><th /></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><b>{item.name}</b><small>{item.municipality || 'Município não informado'}</small></td><td>{item.code || '—'}</td><td>{item.nbs || '—'}</td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td><StatusBadge value={item.active ? 'ACTIVE' : 'INACTIVE'} /></td><td><div className="row-actions"><button className="icon-btn" onClick={() => { setEditing(item); setShowForm(true); }} aria-label="Editar"><Settings size={15} /></button><button className="icon-btn danger" onClick={() => serviceApi.remove(item.id).then(load)} aria-label="Inativar"><X size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>{showForm && <ServiceForm service={editing} companies={companies} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load(); }} />}</PageFrame>;
}

function ServiceForm({ service, companies, onClose, onSaved }: { service: ServiceItem | null; companies: Company[]; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: service?.companyId || companies[0]?.id || '', name: service?.name || '', code: service?.code || '', nbs: service?.nbs || '', municipality: service?.municipality || '' });
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); if (service) await serviceApi.update(service.id, form); else await serviceApi.create({ ...form, active: true }); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar o serviço.')); } finally { setSaving(false); } }
  return <Modal title={service ? 'Editar serviço' : 'Novo serviço'} subtitle="Cadastre o serviço prestado e os dados de referência." onClose={onClose}><form className="modal-form" onSubmit={submit}><SelectField label="Empresa" value={form.companyId} onChange={value => setForm({ ...form, companyId: value })} options={companies.map(item => ({ value: item.id, label: item.tradeName || item.legalName }))} /><Field label="Nome do serviço" value={form.name} onChange={value => setForm({ ...form, name: value })} required /><div className="form-grid two"><Field label="Código interno" value={form.code} onChange={value => setForm({ ...form, code: value })} /><Field label="NBS" value={form.nbs} onChange={value => setForm({ ...form, nbs: value })} /></div><Field label="Município" value={form.municipality} onChange={value => setForm({ ...form, municipality: value })} />{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving || !form.companyId || !form.name}>{saving ? 'Salvando...' : 'Salvar serviço'}</button></form></Modal>;
}

function ContactsPage({ mode }: { mode: 'customers' | 'suppliers' }) {
  const isCustomer = mode === 'customers'; const title = isCustomer ? 'Clientes' : 'Fornecedores'; const Icon = isCustomer ? Users : Truck; const [companies, setCompanies] = useState<Company[]>([]); const [items, setItems] = useState<Contact[]>([]); const [editing, setEditing] = useState<Contact | null>(null); const [showForm, setShowForm] = useState(false); const [query, setQuery] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const contactApi = isCustomer ? customerApi : supplierApi;
  async function load() { try { setLoading(true); const [companyList, contactList] = await Promise.all([companyApi.list(), contactApi.list()]); setCompanies(companyList); setItems(contactList); } catch (err: unknown) { setError(readError(err, `Não foi possível carregar ${title.toLowerCase()}.`)); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, [mode]);
  const filtered = items.filter(item => `${item.name} ${item.document} ${item.email || ''}`.toLowerCase().includes(query.toLowerCase()));
  return <PageFrame title={title} subtitle={isCustomer ? 'Relacionamento e documentos dos seus clientes.' : 'Parceiros e fornecedores da sua operação.'} action={<button className="primary small" onClick={() => { setEditing(null); setShowForm(true); }}><Plus size={16} /> Novo {isCustomer ? 'cliente' : 'fornecedor'}</button>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><div className="list-toolbar"><div className="search-field"><Search size={16} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder={`Buscar ${title.toLowerCase()}`} /></div><span className="result-count">{filtered.length} registro(s)</span></div>{loading ? <LoadingRows /> : filtered.length === 0 ? <EmptyState icon={Icon} title={`Nenhum ${isCustomer ? 'cliente' : 'fornecedor'} cadastrado`} description="Cadastre o primeiro registro para começar." /> : <div className="table-wrap"><table><thead><tr><th>Nome</th><th>Documento</th><th>Contato</th><th>Empresa</th><th /></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><div className="cell-main"><span className="table-avatar"><Icon size={15} /></span><div><b>{item.name}</b><small>{item.city || 'Localização não informada'}</small></div></div></td><td>{item.document}</td><td>{item.email || item.phone || '—'}</td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td><div className="row-actions"><button className="icon-btn" onClick={() => { setEditing(item); setShowForm(true); }} aria-label="Editar"><Settings size={15} /></button><button className="icon-btn danger" onClick={() => contactApi.remove(item.id).then(load)} aria-label="Remover"><X size={15} /></button></div></td></tr>)}</tbody></table></div>}</section>{showForm && <ContactForm contact={editing} companies={companies} isCustomer={isCustomer} contactApi={contactApi} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void load(); }} />}</PageFrame>;
}

function ContactForm({ contact, companies, isCustomer, contactApi, onClose, onSaved }: { contact: Contact | null; companies: Company[]; isCustomer: boolean; contactApi: typeof customerApi; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ companyId: contact?.companyId || companies[0]?.id || '', document: contact?.document || '', name: contact?.name || '', email: contact?.email || '', phone: contact?.phone || '', state: contact?.state || '', city: contact?.city || '' });
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); if (contact) await contactApi.update(contact.id, form); else await contactApi.create(form); onSaved(); } catch (err: unknown) { setError(readError(err, `Não foi possível salvar ${isCustomer ? 'o cliente' : 'o fornecedor'}.`)); } finally { setSaving(false); } }
  return <Modal title={contact ? `Editar ${isCustomer ? 'cliente' : 'fornecedor'}` : `Novo ${isCustomer ? 'cliente' : 'fornecedor'}`} subtitle="Informe os dados principais do cadastro." onClose={onClose}><form className="modal-form" onSubmit={submit}><SelectField label="Empresa" value={form.companyId} onChange={value => setForm({ ...form, companyId: value })} options={companies.map(item => ({ value: item.id, label: item.tradeName || item.legalName }))} /><Field label="Nome / razão social" value={form.name} onChange={value => setForm({ ...form, name: value })} required /><Field label="CPF ou CNPJ" value={form.document} onChange={value => setForm({ ...form, document: value })} required /><div className="form-grid two"><Field label="E-mail" type="email" value={form.email} onChange={value => setForm({ ...form, email: value })} /><Field label="Telefone" value={form.phone} onChange={value => setForm({ ...form, phone: value })} /></div><div className="form-grid two"><Field label="UF" value={form.state} onChange={value => setForm({ ...form, state: value.toUpperCase().slice(0, 2) })} /><Field label="Cidade" value={form.city} onChange={value => setForm({ ...form, city: value })} /></div>{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving || !form.companyId || !form.name || !form.document}>{saving ? 'Salvando...' : 'Salvar cadastro'}</button></form></Modal>;
}

function DocumentsPage() {
  const [companies, setCompanies] = useState<Company[]>([]); const [items, setItems] = useState<FiscalDocument[]>([]); const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<FiscalDocument | null>(null); const [form, setForm] = useState({ companyId: '', documentType: 'NF-e', documentNumber: '', series: '', issueDate: new Date().toISOString().slice(0, 10), totalValue: '', status: 'RECEIVED' }); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  async function load() { try { setLoading(true); const [companyList, documentList] = await Promise.all([companyApi.list(), documentApi.list()]); setCompanies(companyList); setItems(documentList); if (!form.companyId && companyList[0]) setForm(current => ({ ...current, companyId: companyList[0].id })); } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar os documentos.')); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  async function submit(event: React.FormEvent) { event.preventDefault(); try { await documentApi.create(form); setShowForm(false); setForm(current => ({ ...current, documentNumber: '', series: '', totalValue: '' })); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível registrar o documento.')); } }
  return <PageFrame title="Documentos fiscais" subtitle="Controle de entradas, saídas e documentos vinculados às empresas." action={<button className="primary small" onClick={() => setShowForm(true)}><Plus size={16} /> Registrar documento</button>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><PanelHeader title="Documentos recentes" subtitle="Registros organizados por data de emissão." action={<button className="secondary" onClick={() => void load()}><RefreshCw size={16} /> Atualizar</button>} />{loading ? <LoadingRows /> : items.length === 0 ? <EmptyState icon={FileText} title="Nenhum documento registrado" description="Registre seu primeiro documento fiscal para acompanhar a operação." /> : <div className="table-wrap"><table><thead><tr><th>Documento</th><th>Empresa</th><th>Emissão</th><th>Valor total</th><th>Status</th><th /></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><div><b>{item.documentType} {item.documentNumber || 'sem número'}</b><small>{item.series ? `Série ${item.series}` : 'Sem série'}</small></div></td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td>{formatDate(item.issueDate)}</td><td>{formatCurrency(item.totalValue)}</td><td><StatusBadge value={item.status} /></td><td><button className="icon-btn" onClick={() => setEditing(item)} aria-label="Editar status"><Settings size={15} /></button></td></tr>)}</tbody></table></div>}</section>{showForm && <Modal title="Registrar documento fiscal" subtitle="Registre os dados essenciais do documento." onClose={() => setShowForm(false)}><form className="modal-form" onSubmit={submit}><SelectField label="Empresa" value={form.companyId} onChange={value => setForm({ ...form, companyId: value })} options={companies.map(item => ({ value: item.id, label: item.tradeName || item.legalName }))} /><div className="form-grid two"><SelectField label="Tipo" value={form.documentType} onChange={value => setForm({ ...form, documentType: value })} options={['NF-e', 'NFS-e', 'CT-e', 'NFC-e'].map(value => ({ value, label: value }))} /><Field label="Número" value={form.documentNumber} onChange={value => setForm({ ...form, documentNumber: value })} /></div><div className="form-grid two"><Field label="Série" value={form.series} onChange={value => setForm({ ...form, series: value })} /><Field label="Data de emissão" type="date" value={form.issueDate} onChange={value => setForm({ ...form, issueDate: value })} required /></div><div className="form-grid two"><Field label="Valor total" type="number" value={form.totalValue} onChange={value => setForm({ ...form, totalValue: value })} required /><SelectField label="Status" value={form.status} onChange={value => setForm({ ...form, status: value })} options={[{ value: 'RECEIVED', label: 'Recebido' }, { value: 'VALIDATED', label: 'Validado' }, { value: 'PENDING', label: 'Pendente' }]} /></div><button className="primary" disabled={!form.companyId || !form.totalValue}>Salvar documento</button></form></Modal>}{editing && <DocumentStatusForm document={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}</PageFrame>;
}

function DocumentStatusForm({ document, onClose, onSaved }: { document: FiscalDocument; onClose: () => void; onSaved: () => void }) {
  const [status, setStatus] = useState(document.status);
  const [accessKey, setAccessKey] = useState(document.accessKey || '');
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); await documentApi.update(document.id, { status, accessKey: accessKey || undefined }); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível atualizar o documento.')); } finally { setSaving(false); } }
  return <Modal title="Atualizar documento fiscal" subtitle={`${document.documentType} ${document.documentNumber || 'sem número'}`} onClose={onClose}><form className="modal-form" onSubmit={submit}><SelectField label="Status" value={status} onChange={setStatus} options={[{ value: 'RECEIVED', label: 'Recebido' }, { value: 'VALIDATED', label: 'Validado' }, { value: 'PENDING', label: 'Pendente' }]} /><Field label="Chave de acesso" value={accessKey} onChange={setAccessKey} placeholder="Opcional" />{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar alterações'}</button></form></Modal>;
}

function AuditsPage() {
  const [companies, setCompanies] = useState<Company[]>([]); const [items, setItems] = useState<Audit[]>([]); const [showForm, setShowForm] = useState(false); const [editing, setEditing] = useState<Audit | null>(null); const [viewing, setViewing] = useState<Audit | null>(null); const [form, setForm] = useState({ companyId: '', type: 'REVIEW_PERIOD', periodStart: '', periodEnd: '' }); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  async function load() { try { setLoading(true); const [companyList, auditList] = await Promise.all([companyApi.list(), auditApi.list()]); setCompanies(companyList); setItems(auditList); if (!form.companyId && companyList[0]) setForm(current => ({ ...current, companyId: companyList[0].id })); } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar as auditorias.')); } finally { setLoading(false); } }
  useEffect(() => { void load(); }, []);
  async function submit(event: React.FormEvent) { event.preventDefault(); try { await auditApi.create({ ...form, periodStart: form.periodStart || undefined, periodEnd: form.periodEnd || undefined }); setShowForm(false); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível criar a auditoria.')); } }
  return <PageFrame title="Auditorias" subtitle="Identifique riscos, pendências e oportunidades de melhoria fiscal." action={<button className="primary small" onClick={() => setShowForm(true)}><Plus size={16} /> Nova auditoria</button>}>
    {error && <div className="alert error">{error}</div>}<section className="panel"><PanelHeader title="Histórico de auditorias" subtitle="Acompanhe o ciclo de análise por empresa." />{loading ? <LoadingRows /> : items.length === 0 ? <EmptyState icon={ClipboardCheck} title="Nenhuma auditoria realizada" description="Crie uma auditoria para começar a monitorar sua conformidade." /> : <div className="table-wrap"><table><thead><tr><th>Tipo</th><th>Empresa</th><th>Período</th><th>Achados</th><th>Status</th><th /></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><b>{auditTypeLabel(item.type)}</b><small>{item.score ? `Score ${item.score}` : 'Score pendente'}</small></td><td>{item.company?.tradeName || item.company?.legalName || '—'}</td><td>{item.periodStart ? formatDate(item.periodStart) : '—'} — {item.periodEnd ? formatDate(item.periodEnd) : '—'}</td><td><button className="icon-btn" onClick={() => setViewing(item)} aria-label="Ver achados">{item.findings?.length ?? 0}</button></td><td><StatusBadge value={item.status} /></td><td><button className="icon-btn" onClick={() => setEditing(item)} aria-label="Editar"><Settings size={15} /></button></td></tr>)}</tbody></table></div>}</section>{showForm && <Modal title="Nova auditoria" subtitle="Defina a empresa e o período de análise." onClose={() => setShowForm(false)}><form className="modal-form" onSubmit={submit}><SelectField label="Empresa" value={form.companyId} onChange={value => setForm({ ...form, companyId: value })} options={companies.map(item => ({ value: item.id, label: item.tradeName || item.legalName }))} /><SelectField label="Tipo de auditoria" value={form.type} onChange={value => setForm({ ...form, type: value })} options={[{ value: 'REVIEW_PERIOD', label: 'Revisão de período' }, { value: 'TAX_CLASSIFICATION', label: 'Classificação tributária' }, { value: 'DOCUMENT_REVIEW', label: 'Revisão documental' }]} /><div className="form-grid two"><Field label="Início" type="date" value={form.periodStart} onChange={value => setForm({ ...form, periodStart: value })} /><Field label="Fim" type="date" value={form.periodEnd} onChange={value => setForm({ ...form, periodEnd: value })} /></div><button className="primary" disabled={!form.companyId}>Criar auditoria</button></form></Modal>}{editing && <AuditEditForm audit={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}{viewing && <AuditFindingsModal audit={viewing} onClose={() => { setViewing(null); void load(); }} />}</PageFrame>;
}

function AuditEditForm({ audit, onClose, onSaved }: { audit: Audit; onClose: () => void; onSaved: () => void }) {
  const [status, setStatus] = useState(audit.status);
  const [score, setScore] = useState(audit.score || '');
  const [startedAt, setStartedAt] = useState(audit.startedAt ? audit.startedAt.slice(0, 10) : '');
  const [finishedAt, setFinishedAt] = useState(audit.finishedAt ? audit.finishedAt.slice(0, 10) : '');
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); await auditApi.update(audit.id, { status, score: score || undefined, startedAt: startedAt || undefined, finishedAt: finishedAt || undefined }); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível atualizar a auditoria.')); } finally { setSaving(false); } }
  return <Modal title="Atualizar auditoria" subtitle={auditTypeLabel(audit.type)} onClose={onClose}><form className="modal-form" onSubmit={submit}><SelectField label="Status" value={status} onChange={setStatus} options={[{ value: 'PENDING', label: 'Pendente' }, { value: 'RUNNING', label: 'Em andamento' }, { value: 'COMPLETED', label: 'Concluído' }, { value: 'FAILED', label: 'Falhou' }]} /><Field label="Score" type="number" value={score} onChange={setScore} placeholder="0 a 100" /><div className="form-grid two"><Field label="Iniciada em" type="date" value={startedAt} onChange={setStartedAt} /><Field label="Concluída em" type="date" value={finishedAt} onChange={setFinishedAt} /></div>{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar alterações'}</button></form></Modal>;
}

function AuditFindingsModal({ audit, onClose }: { audit: Audit; onClose: () => void }) {
  const [findings, setFindings] = useState<AuditFinding[]>(audit.findings || []);
  const [form, setForm] = useState({ severity: 'MEDIUM', code: '', title: '', description: '', recommendation: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function addFinding(event: React.FormEvent) {
    event.preventDefault();
    try { setSaving(true); setError(''); const created = await auditFindingApi.create(audit.id, form); setFindings(current => [...current, created]); setForm(current => ({ ...current, code: '', title: '', description: '', recommendation: '' })); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível adicionar o achado.')); }
    finally { setSaving(false); }
  }

  async function toggleResolved(finding: AuditFinding) {
    try { const updated = await auditFindingApi.update(audit.id, finding.id, { resolved: !finding.resolved }); setFindings(current => current.map(item => item.id === updated.id ? updated : item)); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível atualizar o achado.')); }
  }

  return <Modal title="Achados da auditoria" subtitle={auditTypeLabel(audit.type)} onClose={onClose}>
    <div className="modal-form">
      {findings.length === 0 ? <p>Nenhum achado registrado ainda.</p> : <div className="table-wrap"><table><thead><tr><th>Severidade</th><th>Título</th><th>Status</th><th /></tr></thead><tbody>{findings.map(finding => <tr key={finding.id}><td><StatusBadge value={finding.severity} /></td><td><b>{finding.title}</b><small>{finding.code}</small></td><td>{finding.resolved ? 'Resolvido' : 'Aberto'}</td><td><button className="icon-btn" onClick={() => void toggleResolved(finding)} aria-label={finding.resolved ? 'Reabrir' : 'Marcar como resolvido'}><ClipboardCheck size={15} /></button></td></tr>)}</tbody></table></div>}
      <form onSubmit={addFinding} className="modal-form">
        <SelectField label="Severidade" value={form.severity} onChange={value => setForm({ ...form, severity: value })} options={[{ value: 'INFO', label: 'Informativo' }, { value: 'LOW', label: 'Baixa' }, { value: 'MEDIUM', label: 'Média' }, { value: 'HIGH', label: 'Alta' }, { value: 'CRITICAL', label: 'Crítica' }]} />
        <div className="form-grid two"><Field label="Código" value={form.code} onChange={value => setForm({ ...form, code: value })} required /><Field label="Título" value={form.title} onChange={value => setForm({ ...form, title: value })} required /></div>
        <Field label="Descrição" value={form.description} onChange={value => setForm({ ...form, description: value })} />
        <Field label="Recomendação" value={form.recommendation} onChange={value => setForm({ ...form, recommendation: value })} />
        {error && <div className="alert error">{error}</div>}
        <button className="primary" disabled={saving || !form.code || !form.title}>{saving ? 'Adicionando...' : 'Adicionar achado'}</button>
      </form>
    </div>
  </Modal>;
}

const INVITABLE_ROLES = ['ADMIN_TENANT', 'CONTADOR', 'EMPRESARIO', 'FISCAL', 'OPERADOR'];

function UsersPage({ currentUser }: { currentUser: AuthUser }) {
  const [items, setItems] = useState<AppUser[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [showInvite, setShowInvite] = useState(false);
  const [editing, setEditing] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function load() {
    try {
      setLoading(true); setError('');
      const [users, pending] = await Promise.all([userApi.list(), invitationApi.list()]);
      setItems(users); setInvitations(pending);
    } catch (err: unknown) { setError(readError(err, 'Não foi possível carregar os usuários.')); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function revoke(invitation: Invitation) {
    if (!window.confirm(`Revogar o convite para ${invitation.email}?`)) return;
    try { await invitationApi.revoke(invitation.id); await load(); } catch (err: unknown) { setError(readError(err, 'Não foi possível revogar o convite.')); }
  }

  async function toggleStatus(item: AppUser) {
    const nextStatus = item.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    if (nextStatus === 'INACTIVE' && !window.confirm(`Desativar o acesso de ${item.name}?`)) return;
    try { setError(''); await userApi.update(item.id, { status: nextStatus }); await load(); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível alterar o status do usuário.')); }
  }

  return <PageFrame title="Usuários" subtitle="Acompanhe as pessoas com acesso ao seu ambiente." action={<button className="primary small" onClick={() => setShowInvite(true)}><UserPlus size={16} /> Convidar usuário</button>}>
    {error && <div className="alert error">{error}</div>}
    <section className="panel"><PanelHeader title="Equipe do ambiente" subtitle="Permissões e status dos usuários cadastrados." />{loading ? <LoadingRows /> : <div className="table-wrap"><table><thead><tr><th>Usuário</th><th>Perfil</th><th>Status</th><th>Entrada</th><th /></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><div className="cell-main"><span className="table-avatar"><UserRound size={15} /></span><div><b>{item.name}</b><small>{item.email}</small></div></div></td><td>{roleLabel(item.role)}</td><td><StatusBadge value={item.status} /></td><td>{formatDate(item.createdAt)}</td><td><div className="row-actions"><button className="icon-btn" onClick={() => setEditing(item)} aria-label="Editar perfil"><Settings size={15} /></button><button className="icon-btn danger" onClick={() => void toggleStatus(item)} aria-label={item.status === 'ACTIVE' ? 'Desativar' : 'Ativar'}>{item.status === 'ACTIVE' ? <ShieldOff size={15} /> : <ShieldCheck size={15} />}</button></div></td></tr>)}</tbody></table></div>}</section>
    <section className="panel"><PanelHeader title="Convites pendentes" subtitle="Convites enviados que ainda não foram aceitos." />{loading ? <LoadingRows /> : invitations.length === 0 ? <EmptyState icon={Mail} title="Nenhum convite pendente" description="Convide colegas para colaborar no mesmo ambiente." /> : <div className="table-wrap"><table><thead><tr><th>E-mail</th><th>Perfil</th><th>Convidado por</th><th>Expira em</th><th /></tr></thead><tbody>{invitations.map(item => <tr key={item.id}><td>{item.email}</td><td>{roleLabel(item.role)}</td><td>{item.invitedBy?.name || '—'}</td><td>{formatDate(item.expiresAt)}</td><td><button className="icon-btn danger" onClick={() => void revoke(item)} aria-label="Revogar"><X size={15} /></button></td></tr>)}</tbody></table></div>}</section>
    {showInvite && <InviteForm onClose={() => setShowInvite(false)} onSaved={() => { setShowInvite(false); void load(); }} />}
    {editing && <UserRoleForm user={editing} allowSuperAdmin={currentUser.role === 'SUPER_ADMIN'} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void load(); }} />}
  </PageFrame>;
}

function UserRoleForm({ user, allowSuperAdmin, onClose, onSaved }: { user: AppUser; allowSuperAdmin: boolean; onClose: () => void; onSaved: () => void }) {
  const [role, setRole] = useState(user.role);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const roleOptions = allowSuperAdmin ? [...INVITABLE_ROLES, 'SUPER_ADMIN'] : INVITABLE_ROLES;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try { setSaving(true); setError(''); await userApi.update(user.id, { role }); onSaved(); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível atualizar o perfil do usuário.')); }
    finally { setSaving(false); }
  }

  return <Modal title="Editar perfil" subtitle={`Altere o nível de acesso de ${user.name}.`} onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <SelectField label="Perfil" value={role} onChange={value => setRole(value)} options={roleOptions.map(value => ({ value, label: roleLabel(value) }))} />
      {error && <div className="alert error">{error}</div>}
      <button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar perfil'}</button>
    </form>
  </Modal>;
}

function InviteForm({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('OPERADOR');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try { setSaving(true); setError(''); await invitationApi.create({ email: email.trim(), role }); onSaved(); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível enviar o convite.')); }
    finally { setSaving(false); }
  }

  return <Modal title="Convidar usuário" subtitle="Envie um convite por e-mail para adicionar alguém ao seu ambiente." onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <Field label="E-mail" value={email} onChange={setEmail} placeholder="colega@empresa.com" type="email" required />
      <SelectField label="Perfil" value={role} onChange={setRole} options={INVITABLE_ROLES.map(value => ({ value, label: roleLabel(value) }))} />
      {error && <div className="alert error">{error}</div>}
      <button className="primary" disabled={saving || !email}>{saving ? 'Enviando...' : 'Enviar convite'}</button>
    </form>
  </Modal>;
}

function SettingsPage({ user, onUserUpdate }: { user: AuthUser; onUserUpdate: (user: AuthUser) => void }) {
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const [showMfaDisable, setShowMfaDisable] = useState(false);

  async function refreshUser() {
    try { onUserUpdate(await me()); } catch { /* sessão será revalidada na próxima navegação */ }
  }

  return <PageFrame title="Configurações" subtitle="Informações do perfil e do ambiente atual."><div className="settings-grid"><section className="panel settings-card"><div className="settings-icon"><UserRound size={20} /></div><h3>Meu perfil</h3><p>Dados do usuário autenticado e permissões atuais.</p><div className="profile-row"><div className="profile-avatar">{user.name.charAt(0).toUpperCase()}</div><div><b>{user.name}</b><span>{user.email}</span></div></div><dl className="detail-list"><div><dt>Perfil</dt><dd>{roleLabel(user.role)}</dd></div><div><dt>Status</dt><dd><StatusBadge value={user.status} /></dd></div><div><dt>Ambiente</dt><dd>{user.tenant?.name || 'Workspace atual'}</dd></div></dl></section><section className="panel settings-card"><div className="settings-icon violet"><Settings size={20} /></div><h3>Segurança e sessão</h3><p>Boas práticas para manter o acesso protegido.</p><div className="security-list"><div><ShieldCheck size={17} /><span><b>Autenticação JWT</b><small>Sessão com access token curto e renovação automática.</small></span></div><div><BookOpenCheck size={17} /><span><b>Isolamento por ambiente</b><small>Os dados são filtrados pelo tenant autenticado.</small></span></div><div><Smartphone size={17} /><span><b>Autenticação em dois fatores</b><small>{user.mfaEnabled ? 'Ativa — exigida a cada login.' : 'Desativada — recomendamos ativar para maior segurança.'}</small></span></div><div><Bell size={17} /><span><b>Notificações</b><small>Central de alertas preparada para a próxima etapa.</small></span></div></div>{user.mfaEnabled ? <button className="secondary" onClick={() => setShowMfaDisable(true)}>Desativar 2FA</button> : <button className="primary small" onClick={() => setShowMfaSetup(true)}>Ativar 2FA</button>}</section></div>
    {showMfaSetup && <MfaSetupModal onClose={() => setShowMfaSetup(false)} onEnabled={() => { setShowMfaSetup(false); void refreshUser(); }} />}
    {showMfaDisable && <MfaDisableModal onClose={() => setShowMfaDisable(false)} onDisabled={() => { setShowMfaDisable(false); void refreshUser(); }} />}
  </PageFrame>;
}

function MfaSetupModal({ onClose, onEnabled }: { onClose: () => void; onEnabled: () => void }) {
  const [step, setStep] = useState<'loading' | 'scan' | 'codes'>('loading');
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState('');
  const [code, setCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    mfaApi.setup()
      .then(result => { setQrCodeDataUrl(result.qrCodeDataUrl); setStep('scan'); })
      .catch(err => setError(readError(err, 'Não foi possível iniciar a configuração.')));
  }, []);

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    try { setBusy(true); setError(''); const result = await mfaApi.enable(code); setBackupCodes(result.backupCodes); setStep('codes'); }
    catch (err: unknown) { setError(readError(err, 'Código inválido.')); }
    finally { setBusy(false); }
  }

  return <Modal title="Ativar autenticação em dois fatores" subtitle="Proteja sua conta com um segundo fator de acesso." onClose={step === 'codes' ? onEnabled : onClose}>
    {step === 'loading' && <p>Preparando...</p>}
    {step === 'scan' && <div className="modal-form">
      <p>Escaneie o QR code com seu aplicativo autenticador (Google Authenticator, Authy, etc.) e informe o código gerado.</p>
      {qrCodeDataUrl && <img src={qrCodeDataUrl} alt="QR code para configurar autenticação em dois fatores" className="mfa-qr" />}
      <form onSubmit={confirm} className="modal-form">
        <Field label="Código de 6 dígitos" value={code} onChange={setCode} placeholder="000000" />
        {error && <div className="alert error">{error}</div>}
        <button className="primary" disabled={busy || code.length < 6}>{busy ? 'Confirmando...' : 'Confirmar e ativar'}</button>
      </form>
    </div>}
    {step === 'codes' && <div className="modal-form">
      <div className="alert success">2FA ativado com sucesso. Guarde estes códigos de backup — cada um pode ser usado uma única vez caso você perca acesso ao aplicativo autenticador.</div>
      <div className="backup-codes">{backupCodes.map(item => <code key={item}>{item}</code>)}</div>
      <button className="primary" onClick={onEnabled}>Concluído</button>
    </div>}
  </Modal>;
}

function MfaDisableModal({ onClose, onDisabled }: { onClose: () => void; onDisabled: () => void }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    try { setBusy(true); setError(''); await mfaApi.disable(password); onDisabled(); }
    catch (err: unknown) { setError(readError(err, 'Não foi possível desativar o 2FA.')); }
    finally { setBusy(false); }
  }

  return <Modal title="Desativar autenticação em dois fatores" subtitle="Confirme sua senha para desativar o 2FA." onClose={onClose}>
    <form className="modal-form" onSubmit={submit}>
      <Field label="Senha atual" value={password} onChange={setPassword} type="password" placeholder="Sua senha" />
      {error && <div className="alert error">{error}</div>}
      <button className="primary" disabled={busy || !password}>{busy ? 'Desativando...' : 'Desativar 2FA'}</button>
    </form>
  </Modal>;
}

function CompanyForm({ company, onClose, onSaved }: { company: Company | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({ cnpj: company?.cnpj || '', legalName: company?.legalName || '', tradeName: company?.tradeName || '', taxRegime: company?.taxRegime || 'SIMPLES_NACIONAL', state: company?.state || '', city: company?.city || '', cnae: company?.cnae || '' }); const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  async function submit(event: React.FormEvent) { event.preventDefault(); try { setSaving(true); setError(''); const payload = { ...form, cnpj: form.cnpj.replace(/\D/g, '') }; if (company) await companyApi.update(company.id, payload); else await companyApi.create(payload); onSaved(); } catch (err: unknown) { setError(readError(err, 'Não foi possível salvar a empresa.')); } finally { setSaving(false); } }
  return <Modal title={company ? 'Editar empresa' : 'Nova empresa'} subtitle="Mantenha os dados fiscais básicos sempre atualizados." onClose={onClose}><form className="modal-form" onSubmit={submit}><Field label="CNPJ" value={form.cnpj} onChange={value => setForm({ ...form, cnpj: value })} placeholder="Somente números" required /><Field label="Razão social" value={form.legalName} onChange={value => setForm({ ...form, legalName: value })} required /><Field label="Nome fantasia" value={form.tradeName} onChange={value => setForm({ ...form, tradeName: value })} /><SelectField label="Regime tributário" value={form.taxRegime} onChange={value => setForm({ ...form, taxRegime: value })} options={[{ value: 'SIMPLES_NACIONAL', label: 'Simples Nacional' }, { value: 'LUCRO_PRESUMIDO', label: 'Lucro Presumido' }, { value: 'LUCRO_REAL', label: 'Lucro Real' }, { value: 'REGIME_REGULAR', label: 'Regime Regular' }, { value: 'OUTRO', label: 'Outro' }]} /><div className="form-grid two"><Field label="UF" value={form.state} onChange={value => setForm({ ...form, state: value.toUpperCase().slice(0, 2) })} /><Field label="Cidade" value={form.city} onChange={value => setForm({ ...form, city: value })} /></div><Field label="CNAE principal" value={form.cnae} onChange={value => setForm({ ...form, cnae: value })} />{error && <div className="alert error">{error}</div>}<button className="primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar empresa'}</button></form></Modal>;
}

function PageFrame({ title, subtitle, action, children }: { title: string; subtitle: string; action?: ReactNode; children: ReactNode }) { return <div className="page-frame"><div className="page-header"><div><span className="eyebrow">GESTÃO TRIBUTÁRIA</span><h1>{title}</h1><p>{subtitle}</p></div>{action && <div className="page-actions">{action}</div>}</div>{children}</div>; }
function PanelHeader({ title, subtitle, action }: { title: string; subtitle: string; action?: ReactNode }) { return <div className="panel-head"><div><h3>{title}</h3><p>{subtitle}</p></div>{action}</div>; }
function MetricCard({ label, value, icon: Icon, tone, loading }: { label: string; value: number; icon: typeof Building2; tone: string; loading: boolean }) { return <div className="metric"><div className={`metric-icon ${tone}`}><Icon size={19} /></div><div><span>{label}</span><b>{loading ? '—' : value}</b></div><ArrowUpRight className="metric-arrow" size={17} /></div>; }
function Step({ icon: Icon, title, description, done }: { icon: typeof Building2; title: string; description: string; done: boolean }) { return <div className={done ? 'step done' : 'step'}><div className="step-icon"><Icon size={17} /></div><div><b>{title}</b><span>{description}</span></div><span className="step-state">{done ? 'Concluído' : 'Pendente'}</span></div>; }
function LoadingRows() { return <div className="loading-rows"><span /><span /><span /><span /></div>; }
function EmptyState({ icon: Icon, title, description, link }: { icon: typeof Building2; title: string; description: string; link?: string }) { return <div className="empty"><div className="empty-icon"><Icon size={24} /></div><b>{title}</b><span>{description}</span>{link && <a href={link} className="primary small">Abrir módulo</a>}</div>; }
function Modal({ title, subtitle, onClose, children }: { title: string; subtitle: string; onClose: () => void; children: ReactNode }) { return <div className="modal-backdrop" role="presentation"><div className="modal" role="dialog" aria-modal="true"><div className="modal-head"><div><h3>{title}</h3><p>{subtitle}</p></div><button className="icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} /></button></div>{children}</div></div>; }
function Field({ label, value, onChange, type = 'text', placeholder, required }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean }) { return <label className="field"><span>{label}{required && <i>*</i>}</span><input type={type} value={value} onChange={event => onChange(event.target.value)} placeholder={placeholder} required={required} /></label>; }
function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: Array<{ value: string; label: string }> }) { return <label className="field"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value)} disabled={options.length === 0}><option value="">Selecione</option>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>; }
function StatusBadge({ value }: { value: string }) { const normalized = value.toUpperCase(); return <span className={`status ${normalized.toLowerCase()}`}>{statusLabel(normalized)}</span>; }
function NotFound() { return <PageFrame title="Página não encontrada" subtitle="O endereço informado não corresponde a um módulo disponível."><section className="panel empty"><div className="empty-icon"><FolderKanban size={24} /></div><b>Ops, não encontramos essa página.</b><a href="/" className="primary small">Voltar ao início</a></section></PageFrame>; }
function readError(error: unknown, fallback: string) { const response = (error as { response?: { data?: { message?: string | string[] } } })?.response?.data?.message; return Array.isArray(response) ? response.join(', ') : response || fallback; }
function formatCnpj(value: string) { const n = value.replace(/\D/g, ''); return n.length === 14 ? n.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5') : value; }
function formatDate(value: string) { return new Intl.DateTimeFormat('pt-BR').format(new Date(value)); }
function formatCurrency(value: string | number) { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value)); }
function statusLabel(value: string) { return ({ ACTIVE: 'Ativo', INACTIVE: 'Inativo', BLOCKED: 'Bloqueado', RECEIVED: 'Recebido', VALIDATED: 'Validado', PENDING: 'Pendente', RUNNING: 'Em andamento', COMPLETED: 'Concluído', FAILED: 'Falhou', INFO: 'Informativo', LOW: 'Baixa', MEDIUM: 'Média', HIGH: 'Alta', CRITICAL: 'Crítica' } as Record<string, string>)[value] || value.replaceAll('_', ' '); }
function roleLabel(value: string) { return ({ SUPER_ADMIN: 'Super administrador', ADMIN_TENANT: 'Administrador', CONTADOR: 'Contador', EMPRESARIO: 'Empresário', FISCAL: 'Fiscal', OPERADOR: 'Operador' } as Record<string, string>)[value] || value; }
function taxRegimeLabel(value: string) { return ({ SIMPLES_NACIONAL: 'Simples Nacional', LUCRO_PRESUMIDO: 'Lucro Presumido', LUCRO_REAL: 'Lucro Real', REGIME_REGULAR: 'Regime Regular', OUTRO: 'Outro' } as Record<string, string>)[value] || value; }
function auditTypeLabel(value: string) { return ({ REVIEW_PERIOD: 'Revisão de período', TAX_CLASSIFICATION: 'Classificação tributária', DOCUMENT_REVIEW: 'Revisão documental' } as Record<string, string>)[value] || value; }

export default App;
