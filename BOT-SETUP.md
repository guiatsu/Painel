# Bot Telegram do Painel de Serviços (setup seguro)

## Estado agora

A implementação adiciona uma verificação de permissão na API e um plugin Hermes de entrada. O plugin usa `pre_gateway_dispatch`: antes de o agente processar uma mensagem, lê a identidade Telegram normalizada do evento do gateway e chama `POST /api/bot/authorize`.

O perfil `paineltaloes` foi criado e o plugin `painel-telegram-auth` foi validado e habilitado nesse perfil. As configurações e toolsets do perfil são separados, mas o Hermes informa que logins/subscriptions de provedores podem ser compartilhados entre perfis; não trate o perfil como uma fronteira de isolamento de credenciais. O perfil está sem modelo selecionado e sem token do BotFather ou segredo da API. Os toolsets gerais do perfil para Telegram estão desabilitados, exceto `clarify`, e ele não registra ferramentas de dados. O plugin declara apenas um hook e roda no processo Hermes (`host`), não em um sandbox próprio. O perfil foi adicionado ao gateway multiplexado já em execução, mas `Telegram` aparece como não configurado. Portanto, não há bot Telegram ativo nem operações de dados disponíveis.

O plugin é *fail-closed*: remetente fora de DM, identidade ausente, negação da API, timeout, erro de rede ou configuração incompleta resulta em `skip`. O hook do Hermes pode seguir adiante se um plugin lançar exceção; por isso o callback captura falhas e retorna `skip` explicitamente.

## Contrato da API

`POST /api/bot/authorize` aceita apenas JSON com estas quatro propriedades:

```json
{
  "platform": "telegram",
  "chatType": "dm",
  "telegramUserId": "<ID numérico real recebido do gateway>",
  "action": "message"
}
```

`action` pode ser `message`, `add`, `report` ou `delete`. A API aceita somente `platform: "telegram"`, `chatType: "dm"`, um ID numérico positivo em string e uma ação conhecida. A rota também limita o corpo real da requisição a 2048 bytes, mesmo sem um cabeçalho `Content-Length` confiável. Ela compara o token Bearer em tempo constante e retorna somente `{ "authorized": true|false }`; não registra nem retorna o ID.

A lista `PAINEL_BOT_USER_PERMISSIONS_JSON` é um objeto que mapeia cada ID Telegram a uma lista de ações. Valor ausente ou `{}` nega todos. ID e ação são conferidos juntos. Configuração JSON inválida também falha fechada. O segredo `PAINEL_BOT_API_TOKEN` precisa ter pelo menos 43 caracteres (por exemplo, uma representação base64url de 32 bytes aleatórios) e fica somente no servidor e no ambiente privado do perfil Hermes.

O plugin preenche `telegramUserId` a partir de `event.source.user_id`; nunca usa IDs escritos no conteúdo. O token do endpoint autentica a chamada do plugin, não substitui a checagem de permissão por remetente.

## Limite importante

A rota acima *só autoriza*; não lê nem grava dados. Ainda não existem endpoints de operações para adicionar, remover ou relatar talões, nem mapeamento de remetente Telegram para `owner_id` do Supabase. Não habilitar ferramentas diretas de banco para contornar essa ausência.

Quando as operações forem implementadas, cada endpoint deverá revalidar remetente, ação e proprietário na mesma chamada que executa a operação. Também será necessário adicionar idempotência baseada no ID da atualização/mensagem do Telegram, isolamento entre proprietários testado, confirmação explícita para remoções e prévia editável com confirmação para valores derivados de voz/imagem. Relatórios devem permanecer somente leitura. A API atual não acessa Supabase e nenhuma migration foi aplicada.

## Configuração futura (não ativar ainda)

1. Definir os IDs Telegram autorizados fora do chat e sem usar os metadados da mensagem atual como autorização.
2. Criar um segredo aleatório forte para `PAINEL_BOT_API_TOKEN`, armazená-lo no ambiente server-side da hospedagem e no `.env` privado do perfil Hermes. Não o colocar em `NEXT_PUBLIC_*`, no repositório, em logs ou em mensagens.
3. Configurar `PAINEL_BOT_USER_PERMISSIONS_JSON` com os IDs recebidos e somente as ações aprovadas. `message` é necessário para o hook deixar uma DM chegar ao agente.
4. Configurar `PAINEL_BOT_API_URL` no `.env` do perfil Hermes como URL HTTPS exata terminando em `/api/bot/authorize`. O cliente recusa redirecionamentos e HTTP não local.
5. Configurar a allowlist DM nativa do Hermes com os mesmos IDs via `TELEGRAM_ALLOWED_USERS` ou `gateway.platforms.telegram.extra.allow_from`. A allowlist de grupos não concede acesso a DMs. Ela é defesa adicional, não substitui a API.
6. Só configurar o token do BotFather depois de existir uma API implantada e testada, IDs e permissões definidos, ferramentas de operação estreitas implementadas e checks de segurança aprovados. A criação de perfil é servida pelo gateway multiplexado; adicionar o token pode conectá-lo imediatamente.
7. Antes de habilitar operações, validar a integração em ambiente controlado, incluindo negação quando a API está indisponível, usuário/ação não autorizados e acesso cruzado entre proprietários.

Não há necessidade de alterar o `.env.local` atual para este setup. `.env.example` mantém o token vazio e as permissões `{}` por padrão.

## Verificações locais

```bash
corepack pnpm test
python3 -m unittest discover -s hermes_plugins/painel_telegram_auth -p 'test_*.py' -v
hermes -p paineltaloes plugins validate --json <diretório-do-plugin>
```

## Referências oficiais

- [Hermes Telegram](https://hermes-agent.nousresearch.com/docs/user-guide/messaging/telegram)
- [Hermes plugin hooks](https://hermes-agent.nousresearch.com/docs/user-guide/features/hooks)
