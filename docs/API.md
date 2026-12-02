# API REST

Base local `http://localhost:3000/api`. Envie `Content-Type: application/json` para escritas. Os IDs são inteiros positivos. Datas de filtro usam `AAAA-MM-DD` no fuso configurado do atendimento. Horários de entrada incluem fuso ou `Z`. A API devolve horários em UTC e preços como texto decimal, conforme o retorno de `numeric` do PostgreSQL.

Envie `Authorization: Bearer SEU_TOKEN` para consultar ou alterar dados da agenda. A verificação de saúde, o cadastro de conta e o login são públicos. As sessões valem 12 horas no servidor ou até o usuário sair. As contas representam membros da mesma equipe e compartilham a agenda.

## Rotas

| Método | Rota | Parâmetros ou corpo | Resposta de sucesso |
| --- | --- | --- | --- |
| POST | `/auth/cadastro` | `nome`, `email`, `senha` | `201` com usuário, token e expiração |
| POST | `/auth/login` | `email`, `senha` | `200` com usuário, token e expiração |
| POST | `/auth/sair` | Bearer token | `204` |
| GET | `/health` | — | `200 {"status":"ok"}` após consultar o banco |
| GET | `/resumo` | — | `200` com objetos `totais`, `hoje`, `data` e `fuso` |
| GET | `/clientes` | `busca` opcional, por nome | `200` lista de clientes |
| GET | `/clientes/:id` | `id` | `200` cliente |
| POST | `/clientes` | Corpo cliente | `201` cliente |
| PUT | `/clientes/:id` | `id`, corpo cliente | `200` cliente |
| DELETE | `/clientes/:id` | `id` | `204` |
| GET | `/servicos` | `busca` opcional, por nome | `200` lista de serviços |
| GET | `/servicos/:id` | `id` | `200` serviço |
| POST | `/servicos` | Corpo serviço | `201` serviço |
| PUT | `/servicos/:id` | `id`, corpo serviço | `200` serviço |
| DELETE | `/servicos/:id` | `id` | `204` |
| GET | `/profissionais` | `busca` opcional, por nome | `200` lista de profissionais, cada um com `servicos` |
| GET | `/profissionais/:id` | `id` | `200` profissional com `servicos` |
| POST | `/profissionais` | Corpo profissional | `201` profissional |
| PUT | `/profissionais/:id` | `id`, corpo profissional | `200` profissional |
| DELETE | `/profissionais/:id` | `id` | `204` |
| GET | `/profissionais/:id/servicos` | `id` | `200` lista com os serviços vinculados |
| PUT | `/profissionais/:id/servicos` | `id`, `{ "servicos": [1, 2] }` | `200` lista de IDs em `servicos` |
| GET | `/profissionais/:id/horarios-livres` | `data`, `id_servico`, `id_agendamento` opcional para edição | `200` com `data`, `fuso`, `horarios` |
| GET | `/agendamentos` | `data`, `status`, `id_profissional`, `busca` por cliente, `a_partir` e `limite` opcional de até 100 | `200` lista ordenada por início, com nomes |
| GET | `/agendamentos/:id` | `id` | `200` agendamento com nomes |
| POST | `/agendamentos` | Corpo agendamento | `201` agendamento com nomes |
| PUT | `/agendamentos/:id` | `id`, corpo completo ou somente `status` | `200` agendamento com nomes |
| DELETE | `/agendamentos/:id` | `id` | `204` |

As listas vazias retornam `[]`. As buscas ignoram maiúsculas e minúsculas. O vínculo por PUT substitui a lista anterior. Em um PUT completo de profissional, omitir `servicos` equivale a enviar `[]`. Cadastros com atendimentos ativos futuros ou em curso retornam `409` ao excluir. Quando a exclusão é permitida, o histórico mantém os horários e os IDs relacionados podem retornar `null`.

## Exemplos de corpos e respostas

### Acesso

`POST /auth/cadastro`

```json
{"nome":"Equipe Demo","email":"equipe@example.com","senha":"SenhaDeExemplo"}
```

O login recebe apenas `email` e `senha`. Cadastro e login retornam o mesmo formato. O banco guarda o hash da senha e o hash do token. No exemplo, o token foi abreviado para documentação.

```json
{"usuario":{"id":1,"nome":"Equipe Demo","email":"equipe@example.com"},"token":"TOKEN_DE_EXEMPLO","expiraEm":"2027-01-12T23:00:00.000Z"}
```

`POST /auth/sair` usa o cabeçalho Bearer e invalida o token atual.

### Cliente

`POST /clientes`

```json
{"nome":"Beatriz Monteiro","telefone":"81900002001","cep":"50030-010","logradouro":"Rua Vigário Tenório","bairro":"Recife","cidade":"Recife","uf":"PE"}
```

```json
{"id_cliente":1,"nome":"Beatriz Monteiro","telefone":"81900002001","cep":"50030-010","logradouro":"Rua Vigário Tenório","bairro":"Recife","cidade":"Recife","uf":"PE"}
```

`nome` e `telefone` são obrigatórios. Os campos de endereço são opcionais.

### Serviço

`POST /servicos`

```json
{"nome":"Corte","descricao":"Corte e finalização","duracao_minutos":45,"preco":55}
```

```json
{"id_servico":1,"nome":"Corte","descricao":"Corte e finalização","duracao_minutos":45,"preco":"55.00"}
```

`nome`, `duracao_minutos` e `preco` são obrigatórios. A duração é um inteiro de 1 a 1440. O preço aceita duas casas decimais e deve ser maior ou igual a zero.

### Profissional e vínculos

`POST /profissionais`

```json
{"nome":"Ana Ribeiro","especialidade":"Cabelo","telefone":"81900001001","ativo":true,"servicos":[1]}
```

```json
{"id_profissional":1,"nome":"Ana Ribeiro","especialidade":"Cabelo","telefone":"81900001001","ativo":true,"servicos":[1]}
```

`nome` e `especialidade` são obrigatórios. `ativo` tem padrão `true`. `PUT /profissionais/1/servicos` recebe e devolve `{"servicos":[1]}`. `GET /profissionais/1/servicos` devolve os objetos completos dos serviços vinculados.

### Agendamento

`GET /profissionais/1/horarios-livres?data=2027-01-12&id_servico=1` devolve, por exemplo, `{"data":"2027-01-12","fuso":"America/Recife","horarios":["2027-01-12T11:00:00.000Z"]}`. Os horários começam em intervalos de 15 minutos e precisam comportar a duração toda do serviço.

`POST /agendamentos`

```json
{"id_cliente":1,"id_profissional":1,"id_servico":1,"inicio":"2027-01-12T08:00:00-03:00","observacao":"Primeira visita"}
```

```json
{"id_agendamento":1,"id_cliente":1,"id_profissional":1,"id_servico":1,"inicio":"2027-01-12T11:00:00.000Z","fim":"2027-01-12T11:45:00.000Z","status":"agendado","observacao":"Primeira visita","cliente":"Beatriz Monteiro","profissional":"Ana Ribeiro","servico":"Corte"}
```

Os três IDs e `inicio` são obrigatórios. O backend calcula `fim`. O status padrão no POST é `agendado`, e a edição completa preserva o status se omitido. Para uma alteração só de status, envie `PUT /agendamentos/1` com `{"status":"cancelado"}`. Estados aceitos são `agendado`, `concluido` e `cancelado`. Reativar um cancelado verifica novamente disponibilidade, vínculo e horário.

`GET /agendamentos?data=2027-01-12&status=agendado&id_profissional=1&busca=Beatriz` devolve uma lista com o registro acima, se corresponder aos filtros.

### Resumo

`GET /resumo`

```json
{"totais":{"clientes":5,"profissionais":4,"servicos":6,"agendamentos":5},"hoje":[],"data":"2027-01-12","fuso":"America/Recife"}
```

`hoje` contém os agendamentos do dia de atendimento, com nomes. Os totais incluem todos os registros de cada tabela principal.

## Status HTTP

| Código | Significado |
| --- | --- |
| 200 | Leitura ou atualização concluída |
| 201 | Registro criado |
| 204 | Registro excluído, corpo vazio |
| 400 | ID, filtro ou JSON inválido |
| 401 | Credenciais inválidas ou sessão ausente, inválida ou expirada |
| 404 | Recurso ou rota inexistente |
| 409 | Conflito de horário, vínculo, exclusão ou integridade |
| 413 | Corpo maior que o limite da API |
| 422 | Campos ausentes ou inválidos, horário passado ou fora do expediente |
| 429 | Muitas tentativas de cadastro ou login |
| 500 | Erro interno com mensagem genérica |

Exemplo de erro `422`

```json
{"mensagem":"Revise os campos do formulário.","erros":[{"campo":"nome","mensagem":"Informe até 120 caracteres."}]}
```

Exemplo de erro `409`

```json
{"mensagem":"O profissional já tem um atendimento nesse horário."}
```
