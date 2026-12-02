const MINUTO = 60_000;

function calcularFim(inicio, duracao) {
  return new Date(+new Date(inicio) + duracao * MINUTO);
}

function sobrepoe(inicio, fim, ocupado) {
  return +new Date(inicio) < +new Date(ocupado.fim)
    && +new Date(fim) > +new Date(ocupado.inicio);
}

function gerarHorariosLivres({ abertura, fechamento, duracao, ocupados, agora = new Date(), passo = 15 }) {
  const horarios = [];
  for (let momento = +new Date(abertura); momento < +new Date(fechamento); momento += passo * MINUTO) {
    const inicio = new Date(momento);
    const fim = calcularFim(inicio, duracao);
    if (inicio >= agora && fim <= new Date(fechamento)
      && !ocupados.some((ocupado) => sobrepoe(inicio, fim, ocupado))) {
      horarios.push(inicio.toISOString());
    }
  }
  return horarios;
}

module.exports = { calcularFim, sobrepoe, gerarHorariosLivres };
