import { create, isAxiosError } from 'axios';

export const api = create({
  baseURL: (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '') + '/api',
  timeout: 8000,
});

type RespostaErro = { mensagem?: string; erros?: { campo: string; mensagem: string }[] };

export function mensagemDeErro(erro: unknown) {
  if (isAxiosError<RespostaErro>(erro)) {
    if (erro.response?.data?.mensagem) return erro.response.data.mensagem;
    if (erro.code === 'ECONNABORTED') return 'A conexão demorou. Tente novamente.';
    if (!erro.response) return 'Sem conexão com a API. Confira a rede e a URL do servidor.';
  }
  return 'Não foi possível completar a operação. Tente novamente.';
}

export function errosDosCampos(erro: unknown): Record<string, string> {
  if (!isAxiosError<RespostaErro>(erro)) return {};
  return Object.fromEntries((erro.response?.data?.erros ?? []).map(({ campo, mensagem }) => [campo, mensagem]));
}
