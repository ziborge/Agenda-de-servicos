# Arquitetura

![Fluxo de dados entre app, backend, banco e APIs externas](arquitetura.svg)

O app Expo usa Axios para chamar o backend Express. Os formulários validam entradas antes de enviar. O servidor valida novamente, responde em JSON e usa consultas parametrizadas com `pg`. ViaCEP preenche o endereço no formulário de cliente. A BrasilAPI alimenta a lista de feriados e bloqueia datas com feriado no formulário de agendamento. Quando a BrasilAPI está indisponível, o app avisa e permite tentar de novo ou seguir com a data escolhida.

## Acesso

O Expo reutiliza o fluxo de boas-vindas, cadastro e login do ServiceHub. O backend guarda senhas com scrypt e sal individual. Gera tokens aleatórios de sessão e persiste apenas os hashes desses tokens. Antes de servir dados da agenda, valida o token e a expiração. O app mantém o token em memória e o envia como Bearer. A agenda é compartilhada entre as contas do mesmo banco.

## Agendamentos

O backend calcula o fim usando a duração atual do serviço. O fuso e o expediente são definidos no backend. A consulta de horários gera opções a cada 15 minutos, dentro do expediente, e descarta horários passados e ocupados. O POST e o PUT completo verificam novamente esses requisitos antes de gravar.

A transação bloqueia o registro do profissional durante a reserva e consulta sobreposição com `inicio < outro_fim` e `fim > outro_inicio`. A constraint GiST no PostgreSQL também protege requisições concorrentes e inserções diretas. O intervalo `[inicio, fim)` permite iniciar outro atendimento no mesmo instante em que o anterior termina. Cancelados não ocupam horário.

A exclusão de clientes, serviços e profissionais consulta primeiro a agenda ativa. A exclusão autorizada preserva horários e status do histórico com `ON DELETE SET NULL`. Vínculos entre profissionais e serviços são removidos em cascata.

## Modelo entidade-relacionamento

```mermaid
erDiagram
    USUARIO ||--o{ SESSAO_USUARIO : abre
    USUARIO {
        int id_usuario PK
        string nome
        string email UK
        string senha_sal
        string senha_hash
    }
    SESSAO_USUARIO {
        string token_hash PK
        int id_usuario FK
        timestamptz expira_em
    }
    PROFISSIONAL ||--o{ PROFISSIONAL_SERVICO : atende
    SERVICO ||--o{ PROFISSIONAL_SERVICO : vincula
    CLIENTE o|--o{ AGENDAMENTO : solicita
    PROFISSIONAL o|--o{ AGENDAMENTO : executa
    SERVICO o|--o{ AGENDAMENTO : define
    PROFISSIONAL {
        int id_profissional PK
        string nome
        string especialidade
        string telefone
        boolean ativo
    }
    SERVICO {
        int id_servico PK
        string nome
        string descricao
        int duracao_minutos
        numeric preco
    }
    PROFISSIONAL_SERVICO {
        int id_profissional PK, FK
        int id_servico PK, FK
    }
    CLIENTE {
        int id_cliente PK
        string nome
        string telefone
        string cep
        string logradouro
        string bairro
        string cidade
        string uf
    }
    AGENDAMENTO {
        int id_agendamento PK
        int id_cliente FK
        int id_profissional FK
        int id_servico FK
        timestamptz inicio
        timestamptz fim
        string status
        string observacao
    }
```
