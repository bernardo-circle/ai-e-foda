# ai-e-foda
Programação do grupo de WhatsApp Ai é foda Meu Consagrado.

## Testar o mural

Com [Bun](https://bun.sh) instalado, rode na pasta do projeto:

```sh
bun server.ts
```

Abra o link **No Mac** impresso no terminal. Para usar pelo celular, abra o link **Na rede** no mesmo Wi-Fi, com o Mac ligado e o servidor rodando. A porta padrão é 4173; se estiver ocupada, use `PORT=4174 bun server.ts`. Para parar, use `Ctrl+C` no terminal do servidor.

A programação inicial tem seis convites para 4 a 6 de dezembro de 2026. Use **Criar um evento** para criar outro, ou **Editar** para alterar ou excluir um convite. Marque **Destacar este evento ⭐** para dar ao convite o visual de ingresso na sua posição da agenda. A agenda mostra encontros futuros no horário local do Mac; eventos sem horário aparecem até o fim do dia.

Ao abrir ou recarregar a página, escolha um dos dez nomes para entrar. O botão **Trocar** permite mudar de pessoa no mesmo aparelho. Cada nome tem uma resposta por evento: escolher o mesmo nome em outro aparelho permite ver e alterar a resposta anterior. A escolha não tem senha. Abas abertas atualizam o mural a cada cinco segundos.

Os convites, respostas e o endereço do mural sobrevivem ao reinício em `.local/mural.sqlite`, fora do Git. Para rodar apenas no Mac não é preciso instalar dependências. Rode `bun test` para testar com um banco separado.

## Testar uma PR antes de publicar

O fluxo é uma PR da branch de trabalho diretamente para `main`. Workers Builds cria uma URL de Preview para a branch; ao mesclar a PR em `main`, o build de produção publica no Worker `ai-e-foda-meu-consagrado`, em `https://ai-e-foda-meu-consagrado.bevinhaes.workers.dev/`.

Os dados ficam separados por ambiente: desenvolvimento local usa `.local/mural.sqlite`; Previews usam o D1 de teste `programacao-consagrados-preview`; produção usa `programacao-consagrados`. A configuração seleciona o D1 de teste quando `cf` constrói um Preview. Nunca use o D1 de produção em um Preview.

Na Cloudflare, o Worker `ai-e-foda-meu-consagrado` precisa estar conectado ao repositório com `main` como branch de produção e **Preview Builds** habilitados. Seu nome precisa corresponder a `worker.name` em `cloudflare.config.ts`; antes de mesclar a mudança de nome, renomeie o Worker conectado na Cloudflare para `ai-e-foda-meu-consagrado`, sem alterar os bindings. Como é um Worker existente ligado a Workers Builds, a migração única para **Worker Previews** deve ser concluída em **Settings → Builds → Set up Worker Previews**. Confira a configuração de D1 de Preview antes de habilitar builds de branches: o nome do binding deve ser exatamente `DB` e o banco deve ser o D1 de teste. A build command continua `bun install --frozen-lockfile && bun test`; a preview command é `bunx --no-install cf previews deploy` (cf 1.0.0-beta.18 ou posterior). O comando de deploy de produção continua `bunx --no-install cf deploy`.

O D1 de Preview já foi criado e migrado com um evento fictício; nenhum convite, resposta ou recorde real foi copiado. Compartilhe a URL de Preview da PR com os colaboradores. Previews são públicas por padrão, assim como o app de produção.

## Publicação gratuita (Workers + D1)

### Atualizações após o merge

O GitHub Actions testa e compila as PRs para `main`. Para publicar o merge mesmo com o Mac desligado, conecte uma vez o **Worker existente** `ai-e-foda-meu-consagrado` ao repositório `bernardo-circle/ai-e-foda` em **Settings → Build → Connect** no painel da Cloudflare. Autorize apenas esse repositório no GitHub. A conexão fica na conta da Cloudflare, fora deste repositório.

| Configuração no Workers Builds | Valor |
| --- | --- |
| Branch de produção | `main` |
| Diretório | Raiz do repositório |
| Build command | `bun install --frozen-lockfile && bun test` |
| Deploy command (no ambiente da Cloudflare) | `bunx --no-install cf deploy` |
| Preview Builds | Habilitados após configurar Worker Previews e o D1 de teste |

O comando de publicação compila o Worker com Vite. Se os testes ou a compilação falharem, a versão anterior continua no ar. O histórico de builds no painel mostra qual commit foi publicado; o banco D1 existente continua vinculado entre versões.

### Publicação pelo Mac

O Worker usa o mesmo código de eventos do servidor local. Configure um subdomínio `workers.dev` na conta Free. No Mac desta instalação, o comando de publicação usa `~/.claude/.env` (`CLOUDFLARE_ACCOUNT_ID` e `CLOUDFLARE_API_TOKEN`, com Workers Scripts: Edit e D1: Edit na conta escolhida).

1. `bun install --frozen-lockfile` e `bunx --no-install cf deploy --dry-run` conferem o pacote sem publicação.
2. Para a primeira publicação, crie um **D1 vazio** chamado `programacao-consagrados` com `bun ~/.claude/LIFEOS/TOOLS/CfEnv.ts d1 create --name programacao-consagrados`. Anote o UUID.
3. Pause as edições no mural local para a transferência final. Gere a migração **fora do Git**, com `mkdir -p .local/d1-migrations` e `python3 scripts/export-d1.py > .local/d1-migrations/0001_mural.sql`. Esse arquivo contém os dados do grupo.
4. Importe uma única vez: `bun ~/.claude/LIFEOS/TOOLS/CfEnv.ts d1 migrations apply <UUID> --dir .local/d1-migrations`. Confira as contagens de `events` e `replies` contra o banco local. Se retomar após uma interrupção, verifique o histórico de migrações antes de criar recursos ou reaplicar o arquivo.
5. Execute `bun run deploy` e compartilhe o endereço HTTPS informado, sem acrescentar nenhum caminho. A pedido do grupo, a programação publicada é de leitura e edição públicas após a escolha de um nome, sem senha. O endereço anterior em `/m/…/` encaminha para o endereço principal. Atualizações de código não precisam copiar o banco outra vez.
