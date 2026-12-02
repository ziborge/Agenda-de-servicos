import axios from 'axios';

export type Feriado = { date: string; name: string };
type Endereco = { logradouro: string; bairro: string; localidade: string; uf: string; erro?: boolean | string };

export async function buscarCep(cep: string, signal?: AbortSignal) {
  const { data } = await axios.get<Endereco>('https://viacep.com.br/ws/' + cep.replace(/\D/g, '') + '/json/', { timeout: 6500, signal });
  return data.erro ? null : { logradouro: data.logradouro, bairro: data.bairro, cidade: data.localidade, uf: data.uf };
}

export async function buscarFeriados(ano: string, signal?: AbortSignal) {
  const { data } = await axios.get<Feriado[]>('https://brasilapi.com.br/api/feriados/v1/' + ano, { timeout: 6500, signal });
  if (!Array.isArray(data)) throw new Error('Resposta inválida da BrasilAPI.');
  return data;
}
