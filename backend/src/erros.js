class ErroHttp extends Error {
  constructor(status, mensagem, erros) {
    super(mensagem);
    this.status = status;
    this.erros = erros;
  }
}

const asyncHandler = (funcao) => (req, res, next) => Promise.resolve(funcao(req, res)).catch(next);

function tratarErro(erro, req, res, next) {
  if (erro instanceof ErroHttp) {
    return res.status(erro.status).json({ mensagem: erro.message, erros: erro.erros });
  }
  if (erro.type === 'entity.parse.failed') return res.status(400).json({ mensagem: 'JSON inválido.' });
  if (erro.type === 'entity.too.large') return res.status(413).json({ mensagem: 'Corpo da requisição muito grande.' });
  if (erro.code === '23P01') return res.status(409).json({ mensagem: 'O profissional já tem um atendimento nesse horário.' });
  if (erro.code === '23503') return res.status(409).json({ mensagem: 'A operação conflita com um registro relacionado.' });
  if (erro.code === '23505') return res.status(409).json({ mensagem: 'Já existe um registro com esses dados.' });
  console.error(erro);
  return res.status(500).json({ mensagem: 'Erro interno. Tente novamente.' });
}

module.exports = { ErroHttp, asyncHandler, tratarErro };
