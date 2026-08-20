# Tributário360 Professional — Release 2.2.0

## Entregue

Esta versão fecha as lacunas que impediam o uso do MVP por um time real de múltiplas pessoas, preparando a base para operação como SaaS multi-cliente.

### Equipe e conta

- Convite de usuários para o mesmo tenant por e-mail, com perfil definido no convite (antes, todo cadastro criava um tenant novo e isolado).
- Tela pública de aceite de convite (`/convite/aceitar`), com login automático após aceitar.
- Gestão completa de usuários: troca de perfil e ativação/desativação, com trava contra remover o último administrador ativo do tenant.
- Recuperação de senha por e-mail (`/esqueci-senha`, `/redefinir-senha`), com resposta genérica contra enumeração de contas e revogação de todas as sessões ativas ao redefinir.
- Autenticação em dois fatores (TOTP) opcional por usuário: QR code de configuração, códigos de backup de uso único, segundo fator no login.
- Novo módulo de e-mail transacional (SMTP configurável, com fallback de log em desenvolvimento).

### Cadastros e operação

- Edição completa de produtos, serviços, clientes e fornecedores (antes só havia criação e listagem/inativação).
- Atualização de status de documentos fiscais.
- Atualização de status/score/datas de auditorias, com registro e resolução de achados.

### Segurança

- Rate limiting em toda a API (`@nestjs/throttler`), com limites mais restritos em login, recuperação de senha, verificação de MFA e aceite de convite.
- Tokens de convite/redefinição de senha com hash bcrypt e expiração curta; segredo do desafio de MFA isolado do access token; segredo TOTP cifrado (AES-256-GCM).

## Migração

Nova migração incremental em `apps/api/prisma/migrations/20260820150000_add_team_security_models`, adicionando os modelos `Invitation`, `PasswordResetToken`, `MfaBackupCode` e campos de MFA em `User`. Novas variáveis de ambiente obrigatórias: `MFA_ENCRYPTION_KEY` e `MFA_CHALLENGE_SECRET`; SMTP é opcional fora de produção. Veja `.env.example`. Faça backup do banco antes de aplicar `npx prisma migrate deploy`.

## Validações

- `npm run build:api`: aprovado.
- `npm run build:web`: aprovado.
- `npx prisma validate`: aprovado.
- Migração gerada via `prisma migrate diff` a partir do schema anterior (sem acesso a banco neste ambiente de desenvolvimento — aplique e valide `prisma migrate dev`/`deploy` em ambiente com banco acessível antes de produção).

---

# Tributário360 Professional — Release 2.1.0

## Entregue

Esta versão adiciona o módulo **Reforma Tributária** ao MVP profissional da plataforma.

A base anterior continua disponível com autenticação renovada, isolamento por tenant, dashboard operacional e módulos para empresas, produtos, serviços, clientes, fornecedores, documentos fiscais, auditorias, usuários e configurações.

### Backend do módulo fiscal

- Entidades Prisma para cenários, simulações e classificações de serviços.
- Metadados de vigência, fonte, versão da fonte, status de revisão e base legal.
- Regras fiscais versionadas com condições, ações e prioridade.
- Simulador transparente para IBS, CBS e IS, com memória de cálculo.
- Indicador de prontidão por tenant.
- APIs protegidas por autenticação, tenant e roles.
- Migração incremental em `apps/api/prisma/migrations/20260817120000_reform_tax_module`.

### Frontend do módulo fiscal

- Nova entrada de menu: **Reforma tributária**.
- Visão geral com cobertura do catálogo e histórico de simulações.
- Cadastro e busca de classificações CST IBS/CBS, cClassTrib e cCredPres.
- Cadastro de regras versionadas.
- Cadastro de cenários atual, transição, reforma e personalizados.
- Simulador com subtotal, descontos, frete, seguro, despesas, alíquotas e crédito estimado.
- Memória de cálculo e resultado líquido estimado.
- Checklist de prontidão e recomendações de governança.
- Layout responsivo integrado ao design da plataforma.

## Validações

- `npx prisma validate`: aprovado.
- `npm run build:api`: aprovado.
- `npm run build:web`: aprovado.
- Migração diferencial gerada a partir do schema original.

## Como atualizar um ambiente existente

Faça backup do banco. Atualize os arquivos do projeto, instale as dependências, gere o Prisma Client e aplique as migrações:

```bash
npm install
npm run prisma:generate
npx prisma migrate deploy
```

Em ambiente local com banco de desenvolvimento, `npx prisma migrate dev` também pode ser usado. Não aceite reset de um banco que contenha dados importantes.

## Limitações fiscais

Este módulo é de **preparação e simulação gerencial**. Ele não representa uma certificação de conformidade e não substitui apuração, escrituração, cálculo oficial, validação de leiaute, assinatura digital ou transmissão de documentos fiscais. A classificação e as regras devem ser revisadas com base nas fontes oficiais vigentes e homologadas por profissional responsável antes de uso produtivo.

As fontes consultadas estão em `docs/reforma_tributaria_sources.md`.
