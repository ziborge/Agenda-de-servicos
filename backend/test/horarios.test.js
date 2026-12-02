const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calcularFim, sobrepoe, gerarHorariosLivres } = require('../src/horarios');

const hora = (h) => '2027-01-14T' + h + ':00.000Z';
const ocupado = { inicio: hora('12:15'), fim: hora('12:45') };

test('calcula o término atravessando a meia-noite', () => {
  assert.equal(calcularFim(hora('23:45'), 30).toISOString(), '2027-01-15T00:15:00.000Z');
});

test('detecta interseção e permite horários consecutivos', () => {
  assert.equal(sobrepoe(hora('12:00'), hora('12:15'), ocupado), false);
  assert.equal(sobrepoe(hora('12:10'), hora('12:30'), ocupado), true);
  assert.equal(sobrepoe(hora('12:00'), hora('13:00'), ocupado), true);
  assert.equal(sobrepoe(hora('12:45'), hora('13:00'), ocupado), false);
});

test('gera horários futuros respeitando ocupação e fechamento', () => {
  assert.deepEqual(gerarHorariosLivres({
    abertura: hora('12:00'), fechamento: hora('13:30'), duracao: 30,
    ocupados: [ocupado], agora: new Date(hora('12:01')),
  }), [hora('12:45'), hora('13:00')]);
});
