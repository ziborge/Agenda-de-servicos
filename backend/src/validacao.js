const { ErroHttp } = require('./erros');

const statusValidos = ['agendado', 'concluido', 'cancelado'];
const idValido = (valor) => Number.isInteger(valor) && valor > 0 && valor <= 2147483647;

function lerId(valor) {
  if (!/^\d+$/.test(String(valor)) || !idValido(Number(valor))) {
    throw new ErroHttp(400, 'ID inválido.');
  }
  return Number(valor);
}

function dataValida(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith('0000')) return false;
  const data = new Date(valor + 'T00:00:00Z');
  return Number.isFinite(+data) && data.toISOString().slice(0, 10) === valor;
}

function inicioValido(valor) {
  return typeof valor === 'string' && dataValida(valor.slice(0, 10))
    && /^T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(valor.slice(10))
    && Number.isFinite(Date.parse(valor));
}

function texto(maximo, obrigatorio = false) {
  return [(v) => typeof v === 'string' && v.length <= maximo && !v.includes('\u0000') && (!obrigatorio || v.length > 0),
    obrigatorio ? 'Informe até ' + maximo + ' caracteres.' : 'Use até ' + maximo + ' caracteres.'];
}

const regras = {
  profissionais: {
    nome: texto(120, true), especialidade: texto(120, true), telefone: texto(25),
    ativo: [(v) => typeof v === 'boolean', 'Informe verdadeiro ou falso.'],
    servicos: [(v) => Array.isArray(v) && v.every(idValido), 'Informe uma lista de IDs de serviços.'],
  },
  servicos: {
    nome: texto(120, true), descricao: texto(500),
    duracao_minutos: [(v) => Number.isInteger(v) && v >= 1 && v <= 1440, 'Informe uma duração entre 1 e 1440 minutos.'],
    preco: [(v) => typeof v === 'number' && v >= 0 && v <= 99999999.99 && /^\d+(\.\d{1,2})?$/.test(String(v)), 'Informe um preço válido com até duas casas decimais.'],
  },
  clientes: {
    nome: texto(120, true), telefone: texto(25, true),
    cep: [(v) => typeof v === 'string' && /^(?:\d{5}-?\d{3})?$/.test(v), 'Informe um CEP válido.'],
    logradouro: texto(160), bairro: texto(100), cidade: texto(100),
    uf: [(v) => typeof v === 'string' && /^(?:[A-Z]{2})?$/.test(v), 'Informe a sigla do estado.'],
  },
  agendamentos: {
    id_cliente: [idValido, 'Selecione um cliente.'],
    id_profissional: [idValido, 'Selecione um profissional.'],
    id_servico: [idValido, 'Selecione um serviço.'],
    inicio: [inicioValido, 'Informe data e hora ISO com fuso.'],
    status: [(v) => statusValidos.includes(v), 'Status inválido.'],
    observacao: texto(500),
  },
};

function validar(entidade, corpo, padrao = {}) {
  if (!corpo || typeof corpo !== 'object' || Array.isArray(corpo)) {
    throw new ErroHttp(422, 'Revise os campos do formulário.', [{ campo: 'corpo', mensagem: 'Envie um objeto JSON.' }]);
  }
  const dados = {};
  const erros = [];
  for (const [campo, [teste, mensagem]] of Object.entries(regras[entidade])) {
    const valor = Object.hasOwn(corpo, campo) ? corpo[campo] : padrao[campo];
    dados[campo] = typeof valor === 'string' ? valor.trim() : valor;
    if (!teste(dados[campo])) erros.push({ campo, mensagem });
  }
  if (erros.length) throw new ErroHttp(422, 'Revise os campos do formulário.', erros);
  return dados;
}

function validarVinculos(corpo) {
  const [teste, mensagem] = regras.profissionais.servicos;
  if (!corpo || !teste(corpo.servicos)) {
    throw new ErroHttp(422, 'Revise os serviços selecionados.', [{ campo: 'servicos', mensagem }]);
  }
  return corpo.servicos;
}

module.exports = { lerId, dataValida, statusValidos, validar, validarVinculos };
