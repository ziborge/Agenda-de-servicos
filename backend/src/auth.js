const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const express = require('express');
const { rateLimit } = require('express-rate-limit');
const db = require('./db');
const { ErroHttp } = require('./erros');

const auth = express.Router();
const derivarSenha = promisify(scrypt);
const custoSenha = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const duracaoSessao = 12 * 60 * 60;
const formatoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

const limitarTentativas = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { mensagem: 'Muitas tentativas de acesso. Aguarde alguns minutos.' },
});

function validarAcesso(corpo, cadastro) {
  const nome = typeof corpo?.nome === 'string' ? corpo.nome.trim() : '';
  const email = typeof corpo?.email === 'string' ? corpo.email.trim().toLowerCase() : '';
  const senha = typeof corpo?.senha === 'string' ? corpo.senha : '';
  const erros = [];
  if (cadastro && (nome.length < 2 || nome.length > 100 || nome.includes('\0'))) {
    erros.push({ campo: 'nome', mensagem: 'Informe um nome de 2 a 100 caracteres.' });
  }
  if (email.length > 254 || !formatoEmail.test(email) || email.includes('\0')) {
    erros.push({ campo: 'email', mensagem: 'Informe um e-mail válido.' });
  }
  if (senha.length < (cadastro ? 8 : 1) || senha.length > 128) {
    erros.push({ campo: 'senha', mensagem: cadastro ? 'Use de 8 a 128 caracteres.' : 'Informe a senha da conta.' });
  }
  if (erros.length) throw new ErroHttp(422, 'Revise os dados de acesso.', erros);
  return { nome, email, senha };
}

function prepararSessao() {
  const token = randomBytes(32).toString('hex');
  return { token, hash: hashToken(token), expiraEm: new Date(Date.now() + duracaoSessao * 1000) };
}

function responderSessao(res, status, usuario, sessao) {
  res.set('Cache-Control', 'no-store').status(status).json({
    token: sessao.token, expiraEm: sessao.expiraEm, usuario,
  });
}

auth.post('/cadastro', limitarTentativas, async (req, res) => {
  const { nome, email, senha } = validarAcesso(req.body, true);
  const sal = randomBytes(16).toString('hex');
  const senhaHash = (await derivarSenha(senha, sal, 64, custoSenha)).toString('hex');
  const sessao = prepararSessao();
  const { rows: [usuario] } = await db.query(`
    WITH novo AS (
      INSERT INTO usuario (nome, email, senha_sal, senha_hash)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (email) DO NOTHING
      RETURNING id_usuario, nome, email
    ), sessao AS (
      INSERT INTO sessao_usuario (token_hash, id_usuario, expira_em)
      SELECT $5, id_usuario, $6 FROM novo
    )
    SELECT id_usuario AS id, nome, email FROM novo
  `, [nome, email, sal, senhaHash, sessao.hash, sessao.expiraEm]);
  if (!usuario) throw new ErroHttp(409, 'Já existe uma conta com esse e-mail.');
  responderSessao(res, 201, usuario, sessao);
});

auth.post('/login', limitarTentativas, async (req, res) => {
  const { email, senha } = validarAcesso(req.body, false);
  const { rows: [usuario] } = await db.query(
    'SELECT id_usuario AS id, nome, email, senha_sal, senha_hash FROM usuario WHERE email = $1', [email],
  );
  // Executa a comparação também para e-mails inexistentes.
  const chave = await derivarSenha(senha, usuario?.senha_sal ?? '0'.repeat(32), 64, custoSenha);
  const esperada = Buffer.from(usuario?.senha_hash ?? '0'.repeat(128), 'hex');
  if (!timingSafeEqual(chave, esperada) || !usuario) throw new ErroHttp(401, 'E-mail ou senha incorretos.');
  const sessao = prepararSessao();
  await db.query('DELETE FROM sessao_usuario WHERE expira_em <= now()');
  await db.query('INSERT INTO sessao_usuario (token_hash, id_usuario, expira_em) VALUES ($1, $2, $3)',
    [sessao.hash, usuario.id, sessao.expiraEm]);
  responderSessao(res, 200, { id: usuario.id, nome: usuario.nome, email: usuario.email }, sessao);
});

async function exigirSessao(req, res, next) {
  const token = /^Bearer ([a-f0-9]{64})$/i.exec(req.get('Authorization') ?? '')?.[1];
  if (!token) throw new ErroHttp(401, 'Entre na sua conta para continuar.');
  const hash = hashToken(token);
  const { rowCount } = await db.query(
    'SELECT 1 FROM sessao_usuario WHERE token_hash = $1 AND expira_em > now()', [hash],
  );
  if (!rowCount) throw new ErroHttp(401, 'Sua sessão expirou. Entre novamente.');
  req.sessaoHash = hash;
  res.set('Cache-Control', 'no-store');
  next();
}

auth.post('/sair', exigirSessao, async (req, res) => {
  await db.query('DELETE FROM sessao_usuario WHERE token_hash = $1', [req.sessaoHash]);
  res.sendStatus(204);
});

module.exports = { auth, exigirSessao };
