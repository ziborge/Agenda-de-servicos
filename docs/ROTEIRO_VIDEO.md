# Roteiro do vídeo de demonstração

Duração aproximada de cinco minutos. Antes de gravar, rode o schema e a carga inicial em um banco de teste. Separe um dia futuro sem feriado e um horário livre. Abra o app web e um terminal com a API. Prepare uma conta de teste para entrar nas duas janelas.

| Tempo | Ação | Requisitos |
| --- | --- | --- |
| 0:00–0:30 | Apresente o objetivo. Mostre a tela animada, entre com a conta de teste e mostre as cinco abas e abra um detalhe para demonstrar a pilha e a passagem do ID. Mostre totais e feriados no Início. | RF02, RF06, RF07 |
| 0:30–1:25 | Abra Novo cliente. Tente salvar vazio para mostrar a validação. Digite `50030-010`, mostre o endereço preenchido pelo ViaCEP, complete os dados e salve. Consulte, edite o nome e encontre o cadastro pela busca. | RF01, RF02, RF03, RF05, RF06, RF09 |
| 1:25–2:15 | Mostre o vínculo de serviços no cadastro de profissional. Abra Novo agendamento e selecione cliente, serviço, profissional e data. Mostre um feriado bloqueado e, em dia comum, selecione um horário livre e salve. | RF01, RF06 |
| 2:15–3:10 | Antes de salvar em uma das sessões, abra o formulário de uma segunda sessão no mesmo horário. Salve na primeira e tente salvar a segunda. Mostre o conflito `409`, a mensagem e a atualização da lista de horários. Filtre a Agenda por dia na semana, status e cliente. | RF05, RF09 |
| 3:10–4:10 | Com o cadastro e o agendamento salvos, pare o backend. Troque de aba para disparar a consulta e mostrar o erro e o botão Tentar de novo. Suba a API com `npm.cmd run dev` e tente de novo. Feche e reabra o app, entre com a mesma conta e confirme que os dados continuam lá. | RF08, RF09 |
| 4:10–5:00 | Abra o detalhe, cancele o agendamento e mostre que o horário voltou a ficar livre. Exclua o agendamento de teste e o cliente criado. Mostre as tabelas da agenda e do acesso e o caminho app → API → PostgreSQL. | RF03, RF04, RF08 |
