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
