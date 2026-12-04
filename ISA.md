# Mural de eventos

## Ideal State
### L3 · One sentence
Qualquer amigo abre o app e encontra a agenda da turma ou um jogo para jogar junto, com recordes persistentes e versões de teste seguras antes da produção.

### L2 · Summary
Um link público leva a pessoa à sua identidade, à agenda compartilhada e aos jogos da turma.
- A agenda mostra os eventos e permite combinar respostas entre aparelhos.
- O Bigo Run oferece uma partida acessível no celular e no desktop.
- O Ranking guarda o recorde de cada pessoa no banco persistente do ambiente.
- A branch `staging` permite testar mudanças antes de promovê-las à produção.

Hospedagem: o endereço principal do Worker deve abrir via HTTPS fora do Wi-Fi, mesmo com o Mac desligado. Os dados compartilhados ficam no D1.

Decisão do grupo em 03/12/2026: após confirmar que qualquer pessoa com o endereço poderá escolher um nome e editar, o responsável pediu “sim quero compartilhar sem o codigo”. A raiz é pública, inclusive para gravar eventos e respostas após a escolha de nome. O UUID fica apenas para compatibilidade com o link que já circulou; não é um controle de acesso.

### L1 · Full articulation
Referência aprovada na conversa em 03/12/2026: convite “Churrasco na casa da Bia”, data, nomes confirmados e botões “Vou” e “Não vou”. Fundo de papel creme, títulos cobalto e datas tomate; sem navegação por períodos.

O cabeçalho traz “Ai é foda Meu Consagrado” com o letreiro inclinado da referência “Bigorrilho Leblon”, em branco sobre fundo grafite.

A seção “Programação” lista os seis convites de 4 a 6 de dezembro de 2026. Cada convite separa as respostas “Vou”, “Pensando” e “Não vou”; não responder é diferente de estar pensando.

Depois de escolher seu nome, a home oferece os caminhos “Programação” e “Jogos”. A programação mantém os convites compartilhados; Jogos abre Bigo Run, uma corrida de obstáculos jogável por teclado e toque. Os caixotes, garrafas, o copo de Rabo de Galo, Patrick Estrela e a mudança para noite aparecem conforme a pontuação.

Cada partida terminada salva a maior pontuação da pessoa selecionada. O Ranking ordena os recordes da turma. O servidor local guarda pontuações em `.local/mural.sqlite`; produção e prévia usam bancos D1 distintos, e o D1 de teste não recebe dados pessoais da produção.

Cada branch de PR publica uma URL de Preview do Worker para teste antes do merge. Previews usam o D1 de teste; o merge da PR em `main` promove o código validado ao Worker de produção e ao D1 de produção.

## Criteria
- ISC-1: Exibir os próximos eventos em ordem de data e horário.
- ISC-2: Persistir a criação, edição e exclusão em um mural compartilhado sem login.
- ISC-3: Substituir a resposta anterior da mesma pessoa sem alterar as demais.
- ISC-4: Permitir usar o convite e os formulários nas larguras de celular e desktop, com letreiro do grupo entre 1,8 e 2,5 rem.
- ISC-5: Permitir marcar e desmarcar o destaque na criação ou edição, sem alterar a ordem dos eventos.
- [x] ISC-6: Preservar no D1 os seis eventos e as seis respostas do banco local (migração aplicada e contagens conferidas em 03/12/2026).
- [x] ISC-7: Abrir a programação pública de leitura e edição diretamente na raiz HTTPS, sem código na URL, encaminhando o convite antigo para a raiz.
- [x] ISC-8: Entregar no cabeçalho o tamanho responsivo de 1,8 a 2,5 rem aprovado na PR #1 (regra `.brand` em `public/mural.css`).
- [x] ISC-9: Após escolher o nome, exibir os caminhos “Programação” e “Jogos” com os textos acordados, sem saudação ou título introdutório.
- [x] ISC-10: Bigo Run aceita teclado e toque e inclui obstáculos graduais, modo de teste local e mudança visual para noite aos 1000 pontos.
- [x] ISC-11: Salvar a maior pontuação por pessoa sem permitir que uma partida menor substitua o recorde.
- [x] ISC-12: Exibir o Ranking em ordem decrescente e manter os recordes após reiniciar o servidor.
- [x] ISC-13: Isolar os dados de jogo locais, da prévia e da produção em bancos diferentes; a prévia começa apenas com dados fictícios.
- [x] ISC-14: Publicar cada branch de PR em uma URL de Preview acessível ligada somente ao D1 de teste.
- [ ] ISC-15: Anti: o Worker de prévia ou as partidas locais escrevem no D1 de produção.
- [x] ISC-16: Mesclar uma PR em `main` publica a versão validada no Worker de produção sem trocar ou recriar o D1 de produção.
- [x] ISC-17: Usar o Worker `ai-eh-foda-meu-consagrado` na produção e disponibilizá-la em `https://ai-eh-foda-meu-consagrado.bevinhaes.workers.dev/`, sem trocar o D1 de produção.
- [x] ISC-18: Exibir “Ai é foda meu consagrado” como título da aba do navegador, sem o prefixo “Programação”.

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
| ISC-9 | bun-test | Página renderizada oferece as duas áreas e os textos aprovados | pass | bun test | navegação |
| ISC-10 | manual | Jogar com teclado, toque e modo de teste; observar obstáculos e noite | usável | navegador local | Bigo Run |
| ISC-11 | bun-test | Enviar scores crescente e decrescente por pessoa e reabrir o banco | máximo persistido | bun test | recorde pessoal |
| ISC-12 | bun-test | Consultar dois recordes e verificar a ordenação decrescente | pass | bun test | Ranking |
| ISC-13 | manual | Comparar bindings locais, staging e produção; conferir que o D1 preview contém apenas evento fictício | bancos distintos | consulta D1 | fronteira de dados |
| ISC-14 | manual | Uma PR gera URL de Preview e o binding efetivo aponta para o UUID do D1 de teste | URL acessível; D1 de teste | Workers Builds | ambiente de teste |
| ISC-15 | manual | Conferir IDs D1 nos dois Workers e a persistência local no SQLite isolado | nenhum acesso cruzado | revisão de configuração | segurança de dados |
| ISC-16 | manual | Merge em main gera build de produção e mantém o binding do D1 de produção | versão ativa; D1 preservado | Workers Builds | promoção |
| ISC-17 | manual | Abrir a nova URL HTTPS e confirmar que serve o app com o D1 de produção existente | HTTP 200; dados preservados | curl + navegador | URL compartilhável |
| ISC-18 | manual | Conferir o elemento `<title>` da página | “Ai é foda meu consagrado” | navegador | identidade do app |

## Status
Na publicação inicial foram conferidos os dez nomes, seis eventos e seis respostas. Na versão 0.1.3, a raiz HTTPS abriu a identificação, o convite antigo encaminhou para a raiz e os dois caminhos da API retornaram a mesma programação.
ISC-1 a ISC-3: `bun test` passou em 03/12/2026, com dois clientes HTTP e banco temporário. ISC-4 aguarda teste visual: o Interceptor não está instalado no PATH. Os endpoints do mural responderam no localhost e no endereço de rede do Mac.
Na versão 0.1.5, `bun test` passou com 59 verificações; os recordes estão cobertos por testes de máximo, ordenação e persistência. A PR #3 gerou uma URL de Preview com o D1 de teste; o endpoint de ranking respondeu HTTP 200. A URL de produção `https://ai-eh-foda-meu-consagrado.bevinhaes.workers.dev/` está ativa e responde HTTP 200. O D1 de produção permanece ligado pelo mesmo UUID.
O título da aba foi atualizado para “Ai é foda meu consagrado”, sem “Programação”.
