# Painel de Serviços

Projeto pessoal para registrar, agrupar e acompanhar os serviços realizados pelo pai do usuário, eletricista automotivo em uma oficina. **Título de trabalho:** ainda sem nome final.

## Fase atual

Interface web em Next.js + TypeScript, preparada para Vercel. O protótipo usa apenas dados fictícios e estado em memória; nada é enviado a uma API ou salvo após recarregar.

## Desenvolvimento

```bash
source ~/.nvm/nvm.sh
nvm install
nvm use
pnpm install
pnpm dev
```

Abra http://localhost:3000. Verificações: `pnpm test`, `pnpm lint` e `pnpm build`.

## Etapas futuras (não implementadas)

1. Refinar a interface e confirmar campos/regras de agrupamento.
2. Conectar API e banco, possivelmente Supabase.
3. Integrar um agente/bot Hermes a um grupo do Telegram, com permissões definidas.
4. Hospedar na Vercel e validar o fluxo completo.

Ver `PRODUCT.md` para fatos e decisões em aberto.
