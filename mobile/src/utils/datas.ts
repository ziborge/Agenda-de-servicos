export const fusoPadrao = 'America/Recife';
export const diaLocal = (data = new Date(), fuso = fusoPadrao) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit' }).format(data);
export const horaLocal = (data: string, fuso = fusoPadrao) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(data));
export const dataBrasil = (data: string) => data.split('-').reverse().join('/');
export function dataValida(valor: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor) || valor.startsWith('0000')) return false;
  const data = new Date(valor + 'T00:00:00Z');
  return Number.isFinite(+data) && data.toISOString().slice(0, 10) === valor;
}
export function somarDias(dia: string, dias: number) {
  const data = new Date(dia + 'T00:00:00Z');
  data.setUTCDate(data.getUTCDate() + dias);
  return data.toISOString().slice(0, 10);
}
