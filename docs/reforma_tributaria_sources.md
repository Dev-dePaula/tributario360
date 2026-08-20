# Fontes e critérios do módulo de Reforma Tributária

Este documento registra as fontes públicas consultadas para definir o escopo do módulo. Ele não substitui revisão jurídica, tributária ou homologação técnica.

## Fontes oficiais consultadas

| Fonte | URL | Uso no produto |
|---|---|---|
| Lei Complementar nº 214/2025 | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm | Base normativa para representar IBS, CBS, IS, classificações, vigências e regras versionadas. |
| Orientações 2026 da Receita Federal | https://www.gov.br/receitafederal/pt-br/acesso-a-informacao/acoes-e-programas/programas-e-atividades/reforma-tributaria-do-consumo/orientacoes-2026 | Contexto operacional e orientações públicas de transição. |
| Comitê Gestor do IBS — campos IBS/CBS | https://www.cgibs.gov.br/novo-marco-da-reforma-tributaria-inicia-em-03-de-agosto-com-preenchimento-obrigatorio-dos-campos-relativos-ao-ibs-e-a-cbs | Preparação para preenchimento e governança dos campos relacionados ao IBS/CBS. |
| Lei Complementar nº 227/2026 | https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp227.htm | Atualização da governança e do contexto institucional do IBS. |
| Nota Técnica 2025.002-RTC NF-e/NFC-e | https://www.nfe.fazenda.gov.br/portal/exibirArquivo.aspx?conteudo=YmYqYBW8gGQ= | Grupos e campos de IBS, CBS e IS em documentos fiscais, CST, cClassTrib, eventos e versões de leiaute. |
| Portal da Conformidade Fácil — Classificação Tributária | https://dfe-portal.svrs.rs.gov.br/Cff/ClassificacaoTributaria | Catálogo público de CST/cClassTrib tratado no sistema como conteúdo atualizável. |

## Decisões de modelagem

A classificação fiscal não é um enum fechado no frontend. O sistema armazena CST IBS/CBS, cClassTrib, cCredPres, tributos, indicadores, tipos de documento, vigência, fonte, versão da fonte e status de revisão. Isso permite atualizar o catálogo sem alterar o código da interface.

As regras são separadas das classificações e possuem versões com condições, ações, prioridade, vigência e base legal. Cenários e simulações armazenam a data de referência e a memória de cálculo para preservar as premissas utilizadas.

O simulador utiliza as alíquotas informadas pelo usuário e deixa explícita a natureza gerencial do resultado. Ele não afirma que uma regra é aplicável, não substitui apuração fiscal, não transmite documento e não deve ser tratado como cálculo homologado sem validação especializada.

## Limitações conhecidas

O módulo ainda não importa automaticamente tabelas oficiais, não mantém sincronização normativa, não interpreta XML completo, não implementa certificado digital, não transmite NF-e/NFC-e/NFS-e/CT-e e não cobre todas as exceções, regimes diferenciados, créditos, eventos e leiautes oficiais. Essas capacidades devem ser implementadas e homologadas em fases específicas.
