# Agenda de Serviços

Aplicativo com criação de conta e acesso à agenda para cadastrar clientes, profissionais e serviços, consultar horários livres e gerenciar agendamentos. Projeto Segunda Unidade de Desenvolvimento Mobile da UNINASSAU.

O app usa Expo, TypeScript e React Navigation. A API própria usa Node.js, Express e `pg`, com persistência em PostgreSQL. O app consulta ViaCEP para endereços e BrasilAPI para feriados. O projeto web existente está em [frontend](frontend/README.md).

## Vídeo de demonstração

Veja o cadastro de conta, a consulta de CEP pelo ViaCEP e o agendamento até o cancelamento. [Baixar a demonstração em MP4 (2 min e 3 s)](https://github.com/ziborge/Agenda-de-servicos/raw/refs/heads/video-demonstracao/docs/demonstracao-agenda-pausada.mp4)

## Executar no Windows com PowerShell

1. Instale Git e Node.js 24 LTS. Crie um projeto no Supabase ou um banco local chamado `agenda` no PostgreSQL.
2. No PowerShell, entre na pasta da branch do projeto. A partir da pasta raiz, prepare o backend.

   ```powershell
   cd C:\caminho\Agenda-de-servicos\backend
   npm.cmd ci
   Copy-Item .env.example .env
   notepad .env
   ```

3. Preencha `DATABASE_URL` no `backend/.env`. No Supabase, use **Connect → Session pooler**, substitua a senha na URL e configure `DB_SSL=true`. Codifique símbolos especiais da senha com percent-encoding. Para PostgreSQL local, ajuste host, porta e senha conforme sua instalação e use `DB_SSL=false`. A extensão `btree_gist` precisa estar disponível no banco. Se o login usado pelo app não puder habilitá-la, habilite-a com a conta administradora antes de executar o schema.

   ```powershell
   npm.cmd run db:init
   npm.cmd run db:seed
   npm.cmd test
   npm.cmd run dev
   ```

   Se o Node não reconhecer o certificado do Supabase, baixe o certificado em **Database → Settings → SSL Configuration**, coloque-o em `backend/` e rode `$env:NODE_EXTRA_CA_CERTS = (Resolve-Path .\prod-ca-2021.*).Path` antes de iniciar a API. Ajuste o nome se o arquivo baixado vier com outro nome.

   A carga inicial é opcional e roda somente se o banco estiver vazio. A API usa a porta 3000. Confira em `http://localhost:3000/api/health`.

4. Abra outro PowerShell e prepare o app.

   ```powershell
   cd C:\caminho\Agenda-de-servicos\mobile
   npm.cmd ci
   Copy-Item .env.example .env
   notepad .env
   npx.cmd expo start
   ```

   Pressione **w** para web. Para Android, pressione **a** com um emulador configurado. Em aparelho físico, use um Expo Go compatível com o SDK do app e escaneie o QR Code. Se a versão instalada do Expo Go não suportar o SDK, use uma build de desenvolvimento.

| Ambiente | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Web e simulador iOS | `http://localhost:3000` |
| Emulador Android | `http://10.0.2.2:3000` |
| Celular na mesma rede | `http://IP_DO_PC:3000` |

No Windows, descubra o IPv4 com `ipconfig`. Use a mesma rede Wi-Fi e permita conexões à porta 3000 na rede privada do firewall, se necessário. Depois de editar o `.env`, reinicie o Expo com `npx expo start -c`. Para conferir a compilação, execute `npx tsc --noEmit` e `npx expo export --platform web` na pasta `mobile`.

## Criar conta e atualizar uma instalação existente

Na tela ServiceHub, escolha **Criar conta** e informe nome, e-mail e senha. Depois, use **Já tenho uma conta** para voltar. A sessão fica em memória no app, por isso recarregar a página ou fechar o aplicativo pede login novamente. Contas e agendamentos continuam no PostgreSQL. As contas têm acesso à mesma agenda da equipe. Use a versão acadêmica com dados de teste em um ambiente controlado.

Se você já configurou o banco, preserve os arquivos `.env` e o certificado local. Com a versão nova, rode `npm.cmd ci` e `npm.cmd run db:init` na pasta `backend`, depois reinicie o servidor. Esse comando cria as tabelas de autenticação e preserva os cadastros e agendamentos existentes. Use a navegação semanal na aba **Agenda** para filtrar as reservas por dia.

## Requisitos do professor

| Requisito | Onde está |
| --- | --- |
| RF01 Cadastro por formulário | `mobile/src/screens/Cadastro.tsx`, `Agendamento.tsx` |
| RF02 Consulta de dados do banco | `mobile/src/screens/Listas.tsx`, `Inicio.tsx`, `backend/src/app.js` |
| RF03 Atualização | `mobile/src/screens/Cadastro.tsx`, `Agendamento.tsx`, `Detalhe.tsx` |
| RF04 Exclusão | `mobile/src/screens/Cadastro.tsx`, `Detalhe.tsx` |
| RF05 Pesquisa e filtros | `mobile/src/screens/Listas.tsx`, `backend/src/app.js` |
| RF06 API externa | `mobile/src/services/externas.ts`, formulários e Início |
| RF07 Stack, Bottom Tabs e parâmetros | `mobile/App.tsx`, `mobile/src/navigation/` |
| RF08 Persistência real | `database/schema.sql`, `backend/src/db.js` |
| RF09 Mensagens claras | `backend/src/erros.js`, `mobile/src/services/api.ts`, `mobile/src/components/Interface.tsx` |
| Telas, componentes, FlatList, hooks, loading e retry | Cinco listas/abas, três modos de formulário de cadastro, formulário e detalhe de agendamento em `mobile/src/screens/` e `mobile/src/components/` |
| Axios e backend próprio com CRUD JSON | `mobile/src/services/api.ts`, `backend/src/app.js`, [API](docs/API.md) |
| Entidades da agenda, contas e sessões | `database/schema.sql`, [Arquitetura](docs/ARQUITETURA.md) |

## Documentação

- [API REST](docs/API.md)
- [Arquitetura e modelo de dados](docs/ARQUITETURA.md)
- [Roteiro do vídeo](docs/ROTEIRO_VIDEO.md)
- [Modelo de participação](docs/RELATORIO_PARTICIPACAO.md)

## Equipe

| Integrante | Responsabilidade no front-end |
| --- | --- |
| [Vinicius Teles](https://github.com/ViniciusTeles06) | Estrutura do projeto, layout, acesso, serviços, profissionais e workspace |
| [Heitor Luiz](https://github.com/heitorsiu) | Agendamentos e calendário |
| [Saul Saldanha de Moura](https://github.com/SaulSaldanhadeMoura-spec) | Landing page e configurações do negócio |
| [Farlysson Katzenberg](https://github.com/ziborge) | Clientes |
| [Manoel Davi de Moura](https://github.com/DaviMoura-giithub) | Categorias de serviços e folgas/férias dos profissionais |
| [Maria Clara Lourenço](https://github.com/mariaclarals) | Pagamentos |
