# Agenda de Serviços

Aplicativo para cadastrar clientes, profissionais e serviços, consultar horários livres e gerenciar agendamentos. Projeto Segunda Unidade de Desenvolvimento Mobile da UNINASSAU.

O app usa Expo, TypeScript e React Navigation. A API própria usa Node.js, Express e `pg`, com persistência em PostgreSQL. O app consulta ViaCEP para endereços e BrasilAPI para feriados. O projeto web existente está em [frontend](frontend/README.md).

## Executar no Windows com PowerShell

1. Instale Git e Node.js 24 LTS. Crie um projeto no Supabase ou um banco local chamado `agenda` no PostgreSQL.
2. No PowerShell, entre na pasta da branch do projeto. A partir da pasta raiz, prepare o backend.

   ```powershell
   cd C:\caminho\Agenda-de-servicos\backend
   npm ci
   Copy-Item .env.example .env
   notepad .env
   ```

3. Preencha `DATABASE_URL` no `backend/.env`. No Supabase, use **Connect → Session pooler**, substitua a senha na URL e configure `DB_SSL=true`. Codifique símbolos especiais da senha com percent-encoding. Para PostgreSQL local, ajuste host, porta e senha conforme sua instalação e use `DB_SSL=false`. A extensão `btree_gist` precisa estar disponível no banco. Se o login usado pelo app não puder habilitá-la, habilite-a com a conta administradora antes de executar o schema.

   ```powershell
   npm run db:init
   npm run db:seed
   npm test
   npm run dev
   ```

   A carga inicial é opcional e roda somente se o banco estiver vazio. A API usa a porta 3000. Confira em `http://localhost:3000/api/health`.

4. Abra outro PowerShell e prepare o app.

   ```powershell
   cd C:\caminho\Agenda-de-servicos\mobile
   npm ci
   Copy-Item .env.example .env
   notepad .env
   npx expo start
   ```

   Pressione **w** para web. Para Android, pressione **a** com um emulador configurado. Em aparelho físico, use um Expo Go compatível com o SDK do app e escaneie o QR Code. Se a versão instalada do Expo Go não suportar o SDK, use uma build de desenvolvimento.

| Ambiente | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Web e simulador iOS | `http://localhost:3000` |
| Emulador Android | `http://10.0.2.2:3000` |
| Celular na mesma rede | `http://IP_DO_PC:3000` |

No Windows, descubra o IPv4 com `ipconfig`. Use a mesma rede Wi-Fi e permita conexões à porta 3000 na rede privada do firewall, se necessário. Depois de editar o `.env`, reinicie o Expo com `npx expo start -c`. Para conferir a compilação, execute `npx tsc --noEmit` e `npx expo export --platform web` na pasta `mobile`.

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
| Cinco tabelas e relações | `database/schema.sql`, [Arquitetura](docs/ARQUITETURA.md) |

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
