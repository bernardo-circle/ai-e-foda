# Mural de eventos

## Ideal State
### L3 · One sentence
Qualquer amigo abre o mural e já sabe qual é o próximo evento e quem vai.

### L2 · Summary
Um convite no WhatsApp leva direto à agenda da turma.
- Lista contínua em ordem cronológica, com ⭐ e visual de ingresso apenas nos eventos destacados pela turma.
- Qualquer pessoa com o link pode criar, editar ou excluir um evento.
- A cada acesso, a pessoa escolhe seu nome em ordem alfabética. Pode trocar a resposta em outro aparelho ou tocar de novo na opção marcada para ficar sem resposta.
- O mesmo mural abre no computador e no celular na rede local.

Hospedagem: o convite deve abrir via HTTPS fora do Wi-Fi, mesmo com o Mac desligado. A migração precisa preservar eventos, respostas e identificadores; até a publicação confirmada, o mural local continua sendo a referência.

### L1 · Full articulation
Referência aprovada na conversa em 03/12/2026: convite “Churrasco na casa da Bia”, data, nomes confirmados e botões “Vou” e “Não vou”. Fundo de papel creme, títulos cobalto e datas tomate; sem navegação por períodos.

O cabeçalho traz “Ai é foda Meu Consagrado” com o letreiro inclinado da referência “Bigorrilho Leblon”, em branco sobre fundo grafite.

A seção “Programação” lista os seis convites de 4 a 6 de dezembro de 2026. Cada convite separa as respostas “Vou”, “Pensando” e “Não vou”; não responder é diferente de estar pensando.

## Criteria
- ISC-1: Exibir os próximos eventos em ordem de data e horário.
- ISC-2: Persistir a criação, edição e exclusão em um mural compartilhado sem login.
- ISC-3: Substituir a resposta anterior da mesma pessoa sem alterar as demais.
- ISC-4: Permitir usar o convite e os formulários nas larguras de celular e desktop.
- ISC-5: Permitir marcar e desmarcar o destaque na criação ou edição, sem alterar a ordem dos eventos.
- [x] ISC-6: Preservar no D1 os seis eventos e as seis respostas do banco local (migração aplicada e contagens conferidas em 03/12/2026).
- ISC-7: Abrir a programação e consultar respostas diretamente na raiz HTTPS do Worker, sem código na URL, mantendo o convite antigo funcional.

## Test Strategy
| isc | type | check | threshold | tool | anchors_to |
|---|---|---|---|---|---|
| ISC-1 | assert | Ordem e filtro com banco temporário | pass | bun test | lista contínua |
| ISC-2 | assert | Operações HTTP por dois clientes e reabertura do banco | pass | bun test | mural compartilhado |
| ISC-3 | assert | Respostas independentes e troca de opção | pass | bun test | presença |
| ISC-4 | manual | Abrir convite e formulários no desktop e celular | utilizável | navegador | convite aprovado |
| ISC-5 | assert | Criar, preservar e retirar o destaque | pass | bun test | destaque manual |
| ISC-6 | assert | Conferir registros no D1 após migração | iguais ao banco local | consulta SQL | dados existentes |
| ISC-7 | assert | Consultar página, assets e API na raiz e no convite anterior; ambos mostram a mesma programação | pass | HTTP | hospedagem |

## Status
Hospedagem em 03/12/2026: versão `18fd039e-c34c-4f8d-bf5e-fcce2a525daa` confirmada em `workers.dev`. O convite HTTPS retornou os dez nomes, os três recursos da interface e os mesmos seis eventos e seis respostas da API local. A raiz sem convite retornou 404 e a API sem identificação, 403.
ISC-1 a ISC-3: `bun test` passou em 03/12/2026, com dois clientes HTTP e banco temporário. ISC-4 aguarda teste visual: o Interceptor não está instalado no PATH. Os endpoints do mural responderam no localhost e no endereço de rede do Mac.
