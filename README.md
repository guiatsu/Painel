# Painel de Serviços

Projeto pessoal para registrar, agrupar e acompanhar os serviços realizados pelo pai do usuário, eletricista automotivo em uma oficina. **Título de trabalho:** ainda sem nome final.

## Estado atual

Aplicação web privada em Next.js + TypeScript, com autenticação Supabase e dados persistidos no Supabase. A migration `supabase/migrations/20261209213131_create_service_lots_and_slips.sql` define tabelas e políticas RLS por proprietário; confira separadamente a configuração aplicada no projeto remoto.

Recursos implementados:

- Talões em ordem de entrada, com valor obrigatório e data/descrição opcionais; sincronização automática e remoção otimista com restauração em caso de falha.
- Agrupamento manual e automático por valor-alvo.
- Atalhos de teclado e entrada de vários valores por voz, com revisão e edição antes de cadastrar.
- Filtro local por número, valor, data ou descrição; ele altera apenas a lista visível, não os totais nem os agrupamentos.
- Exportação CSV iniciada pelo usuário e gerada no navegador para todos os talões com valor válido, independente do filtro. Inclui status de sincronização; linhas sem valor válido são omitidas e informadas na interface.
- Verificação fail-closed de permissões para o perfil de bot Telegram por DM; nenhuma ação de dados do bot está habilitada ainda (detalhes em `BOT-SETUP.md`).

A entrada por voz depende do suporte e das permissões de microfone do navegador. O aplicativo não armazena áudio bruto. A exportação CSV é local e não envia dados para um serviço externo.

## Configuração e desenvolvimento

Use Node.js 24 e pnpm via Corepack. Configure `.env.local` (privado e ignorado pelo Git):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=<URL do projeto Supabase>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<chave publishable do Supabase>
```

Use somente chave publishable no cliente; nunca coloque uma chave `sb_secret` ou service-role em variável `NEXT_PUBLIC_*`. Confira e aplique a migration pelo fluxo autorizado do repositório antes de testar persistência.

```bash
source ~/.nvm/nvm.sh
nvm install
nvm use
corepack pnpm install
corepack pnpm dev
```

Abra http://localhost:3000. Verificações: `corepack pnpm test`, `corepack pnpm lint`, `corepack pnpm exec tsc --noEmit` e `corepack pnpm build`.

## Não implementado / precisa de validação

- Operações do bot ainda não implementadas: adicionar/remover talões, relatórios, mapeamento do remetente para `owner_id` e entrada de voz/imagem via Telegram. O gate de permissão e o perfil Hermes estão preparados, mas IDs e token não foram configurados; o bot não está ativo.
- Papel e permissões de um possível usuário da oficina.
- Testes unitários e build não comprovam login, CRUD, RLS ou reconhecimento de voz reais. Valide esses fluxos somente em ambiente autorizado, sem compartilhar credenciais.

Ver `PRODUCT.md` para os fatos do produto e decisões em aberto. Ver `BOT-SETUP.md` para o contrato do gate Hermes/API e o que ainda impede a ativação do bot.
