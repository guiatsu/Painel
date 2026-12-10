# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js + TypeScript com Supabase Auth e persistência de dados no Supabase; Vercel é a plataforma de hospedagem. A migration do repositório define políticas RLS por proprietário. O cliente usa `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; nunca expor uma chave secret/service-role no browser. A configuração aplicada no projeto remoto deve ser validada separadamente.

## Users

The user's father is the primary day-to-day user: he works as an auto electrician in an automotive repair shop. His son will also use and manage the interface. A possible future employer user may enter service values directly; that role and its permissions are undecided. The interface should prioritize the computer while remaining quick to access on a phone.

## Product Purpose

Record, visualize, and manage services performed by the user's father, including the individual value of each service. Help the family see totals and combine services into value groups while retaining insertion order.

## Positioning

The confirmed product mechanism is a service ledger with individually valued entries and both manual and target-based grouping in insertion order. No market differentiation claim has been established.

## Operating Context

O usuário transcreve lotes de aproximadamente 200–300 talões de papel, principalmente no computador, e também pode acessar a interface pelo celular. O produto atual salva lotes e talões no Supabase e oferece agrupamento, busca local, entrada de valores por voz com revisão e exportação CSV local. A integração Hermes planejada é por DM; existe um gate de autorização fail-closed e um perfil Hermes dedicado com configuração/toolsets separados, mas credenciais de provedor podem ser compartilhadas entre perfis. IDs, token Telegram e endpoints de ações ainda não estão configurados, então o bot não está ativo. Vercel é a plataforma de hospedagem.

## Capabilities and Constraints

- Acesso autenticado via Supabase; o SQL do repositório define RLS para restringir os dados ao proprietário. A existência da migration não prova que ela foi aplicada nem que a configuração remota está correta.
- Valor individual em BRL é obrigatório; data e descrição são opcionais. Preservar a ordem de inserção e manter cada valor visível.
- Agrupamento manual e agrupamento automático por valor-alvo; a busca da combinação busca o menor excedente possível. A lista pode mostrar membros não consecutivos, sem sugerir um intervalo contínuo.
- Talões válidos sincronizam automaticamente. A remoção é otimista na interface e restaura o registro e seu estado local se a persistência falhar.
- Atalhos de teclado e entrada em lote por Web Speech API em pt-BR. A transcrição e os valores permanecem editáveis para revisão antes do cadastro; suporte e permissão de microfone variam por navegador. O aplicativo não armazena áudio bruto.
- Filtro local por número, valor, data ou descrição, ignorando diferenças de caixa e acentos. O filtro altera apenas a lista visível; totais e agrupamentos continuam considerando o lote inteiro.
- Exportação CSV explícita e gerada no navegador, independente do filtro. Inclui todos os talões com valor válido, status de sincronização e grupo do modo atual; linhas sem valor válido são omitidas. Conteúdo é escapado para CSV e neutraliza campos que poderiam ser interpretados como fórmulas em planilhas.
- Bot Telegram: operar somente em DMs; o gate da API valida remetente e ação, e a allowlist do gateway é defesa adicional. Permissões ausentes negam todo acesso. Endpoints de CRUD/relatório via bot e mapeamento de `owner_id` ainda não existem; não expor dados nem fornecer chave service-role ao agente.
- Login, CRUD, isolamento RLS e reconhecimento de voz reais precisam de validação end-to-end em ambiente autorizado; testes unitários e build não comprovam esses fluxos.
- Localização e moeda: português brasileiro e BRL.
- Nome de trabalho: Painel de Serviços; nome final ainda não definido.

## Evidence on Hand

Nenhum registro real de serviço, detalhe da empresa ou identidade visual definitiva foi fornecido. Não inventar dados reais nem apresentá-los como tais.

## Product Principles

- Preservar a ordem em que os serviços são inseridos.
- Tornar a transcrição repetitiva de lotes grandes rápida e com pouca fricção.
- Manter cada valor individualmente visível.
- Tornar o total de cada grupo compreensível sem esconder seus serviços membros.
- Manter dados privados e owner-scoped; não adicionar integração ou exposição de dados sem autorização e política apropriadas.

## Accessibility & Inclusion

Não foram definidos requisitos específicos de acessibilidade pelo produto. Manter controles semânticos, navegação por teclado, foco visível, mensagens compreensíveis e contraste legível.
