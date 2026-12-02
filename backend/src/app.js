const express = require('express');
const cors = require('cors');
const db = require('./db');
const { ErroHttp, asyncHandler, tratarErro } = require('./erros');
const { lerId, dataValida, statusValidos, validar, validarVinculos } = require('./validacao');
const { auth, exigirSessao } = require('./auth');
const { calcularFim, gerarHorariosLivres } = require('./horarios');

const app = express();
const api = express.Router();
const fuso = process.env.FUSO_ATENDIMENTO || 'America/Recife';
const abertura = process.env.HORA_ABERTURA || '08:00';
const fechamento = process.env.HORA_FECHAMENTO || '18:00';
if (![abertura, fechamento].every((hora) => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) || abertura >= fechamento) {
  throw new Error('Configure um horário de atendimento válido, no mesmo dia.');
}
const calendario = new Intl.DateTimeFormat('sv-SE', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' });

app.use(cors());
app.use(express.json({ limit: '32kb', strict: false }));
app.use('/api', api);
api.use('/auth', auth);
api.use(['/clientes', '/servicos', '/profissionais', '/agendamentos', '/resumo'], exigirSessao);

const entidades = {
  profissionais: { tabela: 'profissional', padrao: { telefone: '', ativo: true, servicos: [] } },
  servicos: { tabela: 'servico', padrao: { descricao: '' } },
  clientes: { tabela: 'cliente', padrao: { cep: '', logradouro: '', bairro: '', cidade: '', uf: '' } },
};

async function transacao(trabalho) {
  const conexao = await db.connect();
  try {
    await conexao.query('BEGIN');
    const resultado = await trabalho(conexao);
    await conexao.query('COMMIT');
    return resultado;
  } catch (erro) {
    await conexao.query('ROLLBACK');
    throw erro;
  } finally {
    conexao.release();
  }
}

async function buscar(conexao, tabela, id, bloqueio = '') {
  const { rows: [registro] } = await conexao.query(
    'SELECT * FROM ' + tabela + ' WHERE id_' + tabela + ' = $1 ' + bloqueio, [id],
  );
  if (!registro) throw new ErroHttp(404, 'Registro não encontrado.');
  return registro;
}

async function gravar(conexao, tabela, dados, id) {
  // Os nomes de tabelas e colunas vêm exclusivamente das definições da API.
  const campos = Object.keys(dados);
  const valores = Object.values(dados);
  const parametros = campos.map((_, i) => '$' + (i + 1));
  const sql = id
    ? 'UPDATE ' + tabela + ' SET (' + campos.join(', ') + ') = ROW(' + parametros.join(', ') + ') WHERE id_' + tabela + ' = $' + (valores.length + 1)
    : 'INSERT INTO ' + tabela + ' (' + campos.join(', ') + ') VALUES (' + parametros.join(', ') + ')';
  if (id) valores.push(id);
  const { rows: [registro] } = await conexao.query(sql + ' RETURNING *', valores);
  return registro;
}

async function vincular(conexao, id, servicos) {
  const ids = [...new Set(servicos)];
  const { rowCount } = await conexao.query('SELECT id_servico FROM servico WHERE id_servico = ANY($1::int[])', [ids]);
  if (rowCount !== ids.length) throw new ErroHttp(422, 'Revise os serviços selecionados.', [
    { campo: 'servicos', mensagem: 'Um ou mais serviços não existem.' },
  ]);
  await conexao.query('DELETE FROM profissional_servico WHERE id_profissional = $1', [id]);
  await conexao.query('INSERT INTO profissional_servico SELECT $1, unnest($2::int[])', [id, ids]);
  return ids;
}

const selecaoProfissional = 'p.*, ARRAY(SELECT ps.id_servico FROM profissional_servico ps WHERE ps.id_profissional = p.id_profissional ORDER BY ps.id_servico) AS servicos';

for (const [rota, { tabela, padrao }] of Object.entries(entidades)) {
  const caminho = '/' + rota;
  const profissional = tabela === 'profissional';
  const selecao = profissional ? selecaoProfissional : 'p.*';
  api.get(caminho, asyncHandler(async (req, res) => {
    const busca = String(req.query.busca ?? '').trim();
    const { rows } = await db.query('SELECT ' + selecao + ' FROM ' + tabela
      + ' p WHERE strpos(lower(p.nome), lower($1)) > 0 OR $1 = \'\' ORDER BY p.nome, id_' + tabela, [busca]);
    res.json(rows);
  }));
  api.get(caminho + '/:id', asyncHandler(async (req, res) => {
    const id = lerId(req.params.id);
    const { rows: [registro] } = await db.query('SELECT ' + selecao + ' FROM ' + tabela
      + ' p WHERE id_' + tabela + ' = $1', [id]);
    if (!registro) throw new ErroHttp(404, 'Registro não encontrado.');
    res.json(registro);
  }));

  async function salvar(req, res) {
    const id = req.params.id === undefined ? null : lerId(req.params.id);
    const { servicos, ...dados } = validar(rota, req.body, padrao);
    const registro = await transacao(async (conexao) => {
      if (id) await buscar(conexao, tabela, id, 'FOR UPDATE');
      const salvo = await gravar(conexao, tabela, dados, id);
      if (profissional) salvo.servicos = await vincular(conexao, salvo.id_profissional, servicos);
      return salvo;
    });
    res.status(id ? 200 : 201).json(registro);
  }
  api.post(caminho, asyncHandler(salvar));
  api.put(caminho + '/:id', asyncHandler(salvar));

  api.delete(caminho + '/:id', asyncHandler(async (req, res) => {
    const id = lerId(req.params.id);
    await transacao(async (conexao) => {
      await buscar(conexao, tabela, id, 'FOR UPDATE');
      const { rowCount } = await conexao.query(
        "SELECT 1 FROM agendamento WHERE id_" + tabela + " = $1 AND status = 'agendado' AND fim > now() LIMIT 1", [id],
      );
      if (rowCount) throw new ErroHttp(409, 'Há atendimentos ativos na agenda. Cancele ou reagende antes de excluir.');
      await conexao.query('DELETE FROM ' + tabela + ' WHERE id_' + tabela + ' = $1', [id]);
    });
    res.sendStatus(204);
  }));
}

api.get('/profissionais/:id/servicos', asyncHandler(async (req, res) => {
  const id = lerId(req.params.id);
  await buscar(db, 'profissional', id);
  const { rows } = await db.query(
    'SELECT s.* FROM servico s JOIN profissional_servico ps USING (id_servico) WHERE ps.id_profissional = $1 ORDER BY s.nome', [id],
  );
  res.json(rows);
}));
api.put('/profissionais/:id/servicos', asyncHandler(async (req, res) => {
  const id = lerId(req.params.id);
  const servicos = validarVinculos(req.body);
  const ids = await transacao(async (conexao) => {
    await buscar(conexao, 'profissional', id, 'FOR UPDATE');
    return vincular(conexao, id, servicos);
  });
  res.json({ servicos: ids });
}));

const consultaAgenda = `SELECT a.*, c.nome AS cliente, p.nome AS profissional, s.nome AS servico
  FROM agendamento a LEFT JOIN cliente c USING (id_cliente)
  LEFT JOIN profissional p USING (id_profissional) LEFT JOIN servico s USING (id_servico)`;

async function buscarAgendamento(conexao, id) {
  const { rows: [registro] } = await conexao.query(consultaAgenda + ' WHERE a.id_agendamento = $1', [id]);
  if (!registro) throw new ErroHttp(404, 'Agendamento não encontrado.');
  return registro;
}

function lerData(data) {
  if (!dataValida(data)) throw new ErroHttp(400, 'Informe uma data válida no formato AAAA-MM-DD.');
  return data;
}

api.get('/agendamentos', asyncHandler(async (req, res) => {
  const { data, status, id_profissional, busca, a_partir, limite } = req.query;
  if (status !== undefined && !statusValidos.includes(status)) throw new ErroHttp(400, 'Status inválido.');
  const filtros = [];
  const valores = [];
  function filtrar(valor, expressao) {
    valores.push(valor);
    filtros.push(expressao.replace('?', '$' + valores.length));
  }
  if (data !== undefined || a_partir !== undefined) {
    valores.push(fuso);
    if (data !== undefined) filtrar(lerData(data), '(a.inicio AT TIME ZONE $1)::date = ?::date');
    if (a_partir !== undefined) filtrar(lerData(a_partir), '(a.inicio AT TIME ZONE $1)::date >= ?::date');
  }
  if (status !== undefined) filtrar(status, 'a.status = ?');
  if (id_profissional !== undefined) filtrar(lerId(id_profissional), 'a.id_profissional = ?');
  if (busca !== undefined && String(busca).trim()) filtrar(String(busca).trim(), 'strpos(lower(c.nome), lower(?)) > 0');
  const condicao = filtros.length ? ' WHERE ' + filtros.join(' AND ') : '';
  let paginacao = '';
  if (limite !== undefined) {
    valores.push(Math.min(100, lerId(limite)));
    paginacao = ' LIMIT $' + valores.length;
  }
  const { rows } = await db.query(consultaAgenda + condicao + ' ORDER BY a.inicio, a.id_agendamento' + paginacao, valores);
  res.json(rows);
}));
api.get('/agendamentos/:id', asyncHandler(async (req, res) => {
  res.json(await buscarAgendamento(db, lerId(req.params.id)));
}));

async function limites(conexao, dia) {
  const { rows: [periodo] } = await conexao.query(`SELECT
    ($1::date + $2::time) AT TIME ZONE $4 AS abertura,
    ($1::date + $3::time) AT TIME ZONE $4 AS fechamento`, [dia, abertura, fechamento, fuso]);
  return periodo;
}

async function verificarAtendimento(conexao, profissional, servico) {
  const { rowCount } = await conexao.query(
    'SELECT 1 FROM profissional_servico WHERE id_profissional = $1 AND id_servico = $2', [profissional.id_profissional, servico.id_servico],
  );
  if (!profissional.ativo || !rowCount) throw new ErroHttp(409, 'O profissional está inativo ou não atende esse serviço.');
}

async function salvarAgendamento(req, res) {
  const id = req.params.id === undefined ? null : lerId(req.params.id);
  const corpo = req.body;
  const salvo = await transacao(async (conexao) => {
    const anterior = id ? await buscar(conexao, 'agendamento', id, 'FOR UPDATE') : null;
    // Alterações de status preservam o horário histórico e sua duração.
    const trocaStatus = anterior && corpo && Object.keys(corpo).length === 1 && Object.hasOwn(corpo, 'status');
    if (trocaStatus) {
      if (!statusValidos.includes(corpo.status)) throw new ErroHttp(422, 'Status inválido.', [{ campo: 'status', mensagem: 'Escolha um status válido.' }]);
      if (corpo.status === 'cancelado' || anterior.status === corpo.status
        || (anterior.status === 'agendado' && corpo.status === 'concluido')) {
        await conexao.query('UPDATE agendamento SET status = $1 WHERE id_agendamento = $2', [corpo.status, id]);
        return buscarAgendamento(conexao, id);
      }
      if (!anterior.id_cliente || !anterior.id_servico || !anterior.id_profissional) {
        throw new ErroHttp(409, 'O agendamento tem um cadastro relacionado excluído.');
      }
    }
    const dados = validar('agendamentos', trocaStatus ? {
      ...anterior, inicio: anterior.inicio.toISOString(), status: corpo.status,
    } : corpo, { status: anterior?.status || 'agendado', observacao: '' });
    const inicio = new Date(dados.inicio);
    const profissional = await buscar(conexao, 'profissional', dados.id_profissional, 'FOR UPDATE');
    const servico = await buscar(conexao, 'servico', dados.id_servico, 'FOR SHARE');
    await buscar(conexao, 'cliente', dados.id_cliente, 'FOR KEY SHARE');
    await verificarAtendimento(conexao, profissional, servico);
    const fim = calcularFim(inicio, servico.duracao_minutos);
    const periodo = await limites(conexao, calendario.format(inicio));
    if (inicio < new Date()) throw new ErroHttp(422, 'Escolha um horário no futuro.', [{ campo: 'inicio', mensagem: 'O horário já passou.' }]);
    if (inicio < periodo.abertura || fim > periodo.fechamento) {
      throw new ErroHttp(422, 'Horário fora do atendimento.', [{ campo: 'inicio', mensagem: 'Atendimento das ' + abertura + ' às ' + fechamento + '.' }]);
    }
    if (dados.status !== 'cancelado') {
      const { rowCount } = await conexao.query(`SELECT 1 FROM agendamento
        WHERE id_profissional = $1 AND status <> 'cancelado'
        AND inicio < $3 AND fim > $2 AND ($4::int IS NULL OR id_agendamento <> $4) LIMIT 1`,
      [dados.id_profissional, inicio, fim, id]);
      if (rowCount) throw new ErroHttp(409, 'O profissional já tem um atendimento nesse horário.');
    }
    const registro = await gravar(conexao, 'agendamento', { ...dados, inicio, fim }, id);
    return buscarAgendamento(conexao, registro.id_agendamento);
  });
  res.status(id ? 200 : 201).json(salvo);
}
api.post('/agendamentos', asyncHandler(salvarAgendamento));
api.put('/agendamentos/:id', asyncHandler(salvarAgendamento));
api.delete('/agendamentos/:id', asyncHandler(async (req, res) => {
  const { rowCount } = await db.query('DELETE FROM agendamento WHERE id_agendamento = $1', [lerId(req.params.id)]);
  if (!rowCount) throw new ErroHttp(404, 'Agendamento não encontrado.');
  res.sendStatus(204);
}));

api.get('/profissionais/:id/horarios-livres', asyncHandler(async (req, res) => {
  const id = lerId(req.params.id);
  const dia = lerData(req.query.data);
  const idServico = lerId(req.query.id_servico);
  const ignorar = req.query.id_agendamento === undefined ? null : lerId(req.query.id_agendamento);
  const profissional = await buscar(db, 'profissional', id);
  const servico = await buscar(db, 'servico', idServico);
  await verificarAtendimento(db, profissional, servico);
  const periodo = await limites(db, dia);
  const { rows: ocupados } = await db.query(`SELECT inicio, fim FROM agendamento WHERE id_profissional = $1
    AND status <> 'cancelado' AND inicio < $3 AND fim > $2 AND ($4::int IS NULL OR id_agendamento <> $4)`,
  [id, periodo.abertura, periodo.fechamento, ignorar]);
  res.json({ data: dia, fuso, horarios: gerarHorariosLivres({ ...periodo, duracao: servico.duracao_minutos, ocupados }) });
}));

api.get('/health', asyncHandler(async (req, res) => {
  await db.query('SELECT 1');
  res.json({ status: 'ok' });
}));
api.get('/resumo', asyncHandler(async (req, res) => {
  const dia = calendario.format(new Date());
  const [{ rows: [totais] }, { rows: hoje }] = await Promise.all([
    db.query(`SELECT (SELECT count(*)::int FROM cliente) AS clientes,
      (SELECT count(*)::int FROM profissional) AS profissionais,
      (SELECT count(*)::int FROM servico) AS servicos,
      (SELECT count(*)::int FROM agendamento) AS agendamentos`),
    db.query(consultaAgenda + ' WHERE (a.inicio AT TIME ZONE $1)::date = $2::date ORDER BY a.inicio', [fuso, dia]),
  ]);
  res.json({ totais, hoje, data: dia, fuso });
}));

app.use((req, res) => res.status(404).json({ mensagem: 'Rota não encontrada.' }));
app.use(tratarErro);
module.exports = app;
