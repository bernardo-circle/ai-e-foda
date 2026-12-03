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

Hospedagem: o endereço principal do Worker deve abrir via HTTPS fora do Wi-Fi, mesmo com o Mac desligado. Os dados compartilhados ficam no D1.

Decisão do grupo em 03/12/2026: após confirmar que qualquer pessoa com o endereço poderá escolher um nome e editar, o responsável pediu “sim quero compartilhar sem o codigo”. A raiz é pública, inclusive para gravar eventos e respostas após a escolha de nome. O UUID fica apenas para compatibilidade com o link que já circulou; não é um controle de acesso.

### L1 · Full articulation
Referência aprovada na conversa em 03/12/2026: convite “Churrasco na casa da Bia”, data, nomes confirmados e botões “Vou” e “Não vou”. Fundo de papel creme, títulos cobalto e datas tomate; sem navegação por períodos.

O cabeçalho traz “Ai é foda Meu Consagrado” com o letreiro inclinado da referência “Bigorrilho Leblon”, em branco sobre fundo grafite.

A seção “Programação” lista os seis convites de 4 a 6 de dezembro de 2026. Cada convite separa as respostas “Vou”, “Pensando” e “Não vou”; não responder é diferente de estar pensando.

## Criteria
- ISC-1: Exibir os próximos eventos em ordem de data e horário.
- ISC-2: Persistir a criação, edição e exclusão em um mural compartilhado sem login.
- ISC-3: Substituir a resposta anterior da mesma pessoa sem alterar as demais.
- ISC-4: Permitir usar o convite e os formulários nas larguras de celular e desktop, com letreiro do grupo entre 1,8 e 2,5 rem.
- ISC-5: Permitir marcar e desmarcar o destaque na criação ou edição, sem alterar a ordem dos eventos.
- [x] ISC-6: Preservar no D1 os seis eventos e as seis respostas do banco local (migração aplicada e contagens conferidas em 03/12/2026).
- [x] ISC-7: Abrir a programação pública de leitura e edição diretamente na raiz HTTPS, sem código na URL, encaminhando o convite antigo para a raiz.
- [x] ISC-8: Entregar no cabeçalho o tamanho responsivo de 1,8 a 2,5 rem aprovado na PR #1 (regra `.brand` em `public/mural.css`).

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
Na publicação inicial foram conferidos os dez nomes, seis eventos e seis respostas. Na versão 0.1.3, a raiz HTTPS abriu a identificação, o convite antigo encaminhou para a raiz e os dois caminhos da API retornaram a mesma programação.
ISC-1 a ISC-3: `bun test` passou em 03/12/2026, com dois clientes HTTP e banco temporário. ISC-4 aguarda teste visual: o Interceptor não está instalado no PATH. Os endpoints do mural responderam no localhost e no endereço de rede do Mac.
