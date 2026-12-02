import { createContext, useContext } from 'react';

export type Sessao = {
  token: string;
  expiraEm: string;
  usuario: { id: number; nome: string; email: string };
};

type EstadoSessao = {
  sessao: Sessao | null;
  aviso: string;
  iniciar: (sessao: Sessao) => void;
  sair: () => Promise<void>;
};

export const ContextoSessao = createContext<EstadoSessao | null>(null);

export function useSessao() {
  const contexto = useContext(ContextoSessao);
  if (!contexto) throw new Error('Contexto de sessão ausente.');
  return contexto;
}
