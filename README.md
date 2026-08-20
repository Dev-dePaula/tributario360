# Tributário360 — Plataforma profissional de gestão tributária

O Tributário360 é uma base full-stack para centralizar empresas, produtos, serviços, clientes, fornecedores, documentos fiscais e auditorias em um ambiente multi-tenant. Esta versão evolui a base original para um **MVP profissional funcional**, com autenticação endurecida, APIs de domínio, navegação por módulos e telas responsivas.

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router e Lucide Icons |
| Backend | NestJS 11, TypeScript, Passport JWT, class-validator |
| Persistência | Prisma 6 e MySQL/TiDB |
| Organização | Workspace npm com `apps/web` e `apps/api` |

## Módulos disponíveis

O frontend possui telas de visão geral, empresas, produtos, serviços, clientes, fornecedores, documentos fiscais, auditorias, usuários, configurações e **Reforma Tributária**. Os cadastros têm busca, estados de carregamento/vazio/erro, edição completa, formulários e feedback visual. O backend oferece endpoints para dashboard, CRUD completo de empresas, produtos, serviços, clientes e fornecedores, registro e atualização de documentos fiscais, abertura e acompanhamento de auditorias (com achados), gestão de usuários e convites de equipe, autenticação e governança fiscal.

### Equipe e conta

Um mesmo ambiente (tenant) agora suporta múltiplos usuários: administradores convidam colegas por e-mail em **Usuários**, definindo o perfil de acesso; o convidado recebe um link para definir nome e senha e entra automaticamente no mesmo ambiente. Administradores também podem trocar o perfil ou ativar/desativar usuários existentes, com uma trava que impede remover o último administrador ativo do tenant.

A conta oferece recuperação de senha por e-mail (`/esqueci-senha`, `/redefinir-senha`) e autenticação em dois fatores por aplicativo autenticador (TOTP), configurável em **Configurações**, com códigos de backup de uso único.

### Módulo de Reforma Tributária

O módulo `/reforma` oferece uma base gerencial para preparar a transição: classificações com CST IBS/CBS, cClassTrib e cCredPres; regras versionadas com condições, ações, vigência e fonte; cenários atual, transição, reforma e personalizados; simulador transparente para IBS, CBS e IS; memória de cálculo; histórico de simulações; painel de cobertura do catálogo e checklist de prontidão.

As entidades do módulo são segregadas por tenant e incluem migração incremental em `apps/api/prisma/migrations/20260817120000_reform_tax_module`. Depois de atualizar o código, aplique as migrações com `npm run prisma:migrate` ou `npx prisma migrate deploy` em ambiente controlado. Faça backup do banco antes da primeira aplicação.

> O módulo é uma ferramenta de preparação e simulação gerencial. Ele não certifica conformidade, não substitui apuração/escrituração, não transmite documentos fiscais e não deve ser usado como cálculo oficial sem validação das fontes vigentes, parametrização por especialista e homologação com o ambiente fiscal aplicável.

## Segurança aplicada

O cadastro público não aceita mais `role` do cliente. A conta inicial é criada como `ADMIN_TENANT`, em uma transação que cria o tenant e o usuário. O login usa access token de curta duração e refresh token rotativo armazenado apenas em hash. O logout revoga os refresh tokens ativos, assim como a redefinição de senha. A estratégia JWT revalida usuário e tenant no banco em cada requisição protegida, e a API usa DTOs com whitelist, transformação e rejeição de campos não permitidos.

Convites e redefinição de senha usam tokens de uso único (hash bcrypt, nunca armazenados em texto puro) com expiração curta (7 dias e 1 hora, respectivamente). A autenticação em dois fatores usa segredo TOTP cifrado (AES-256-GCM) e um challenge token de 5 minutos assinado com segredo dedicado, isolado do access token. Rotas sensíveis (login, recuperação de senha, verificação de MFA, aceite de convite) têm rate limiting dedicado; a API inteira tem um limite padrão via `@nestjs/throttler`.

O pacote de entrega não deve conter `node_modules`, `dist` ou arquivos `.env` reais. Os exemplos de ambiente usam placeholders e devem ser copiados para `.env` localmente com segredos fortes e diferentes.

## Execução local

### 1. Pré-requisitos

Instale Node.js 20 ou superior, npm e um banco MySQL/TiDB acessível. A aplicação usa `DATABASE_URL` no formato Prisma.

### 2. Configurar o backend

```bash
cd apps/api
cp .env.example .env
# Edite DATABASE_URL, JWT_ACCESS_SECRET e JWT_REFRESH_SECRET
```

Gere o cliente Prisma e aplique a estrutura do banco:

```bash
cd ../..
npm install
npm run prisma:generate
npm run prisma:migrate
```

Para dados de desenvolvimento, defina credenciais locais no `.env` e use o seed somente em ambiente local:

```env
SEED_ADMIN_EMAIL="admin-local@exemplo.com"
SEED_ADMIN_PASSWORD="uma-senha-local-com-12-ou-mais-caracteres"
```

Depois execute:

```bash
npm run seed
```

O seed exige uma senha definida pelo ambiente e deve ser revisado antes de qualquer uso fora de desenvolvimento.

### 3. Configurar o frontend

```bash
cd apps/web
cp .env.example .env
```

Confirme que `VITE_API_URL` aponta para a API, normalmente `http://localhost:3333/api/v1`.

### 4. Iniciar os serviços

Em terminais separados:

```bash
npm run dev:api
npm run dev:web
```

Acesse `http://localhost:5173`. A API ficará disponível em `http://localhost:3333/api/v1`.

### 5. Validar produção

```bash
npm run build:api
npm run build:web
```

## Variáveis de ambiente

O backend exige `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` e `MFA_ENCRYPTION_KEY` (32 bytes em base64, gere com `openssl rand -base64 32`), e aceita `PORT`, `NODE_ENV`, `CORS_ORIGIN` e `FRONTEND_URL` (usada para montar links de convite/redefinição de senha). `MFA_CHALLENGE_SECRET` é obrigatório para o fluxo de login com dois fatores. O envio de e-mails (convites e redefinição de senha) usa `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` e `SMTP_SECURE`; se não configurado fora de produção, os e-mails são apenas registrados no console. Um `.env.example` está disponível em `apps/api` e `apps/web` com todas as variáveis. O frontend usa `VITE_API_URL`. Nunca commite `.env`, tokens, senhas ou certificados.

## Próximas etapas recomendadas

Para transformar a preparação em uma operação tributária de produção, a sequência recomendada é homologar as classificações e regras com especialistas, importar e revisar periodicamente as tabelas oficiais, implementar cálculo por regra com cobertura de exceções, integrar provedores oficiais de documentos, adicionar armazenamento de XML, filas para processamento, trilha de auditoria completa (a tabela `AuditLog` já existe no schema, mas ainda não é populada por nenhum fluxo), testes automatizados de autorização por tenant, cobrança/planos para operação como SaaS multi-cliente e homologação dos leiautes de cada documento.
