import type { Entidade } from '../types';

export type Pilha = {
  Abas: undefined;
  Cadastro: { entidade: Entidade; id?: number };
  Agendamento: { id?: number };
  Detalhe: { id: number };
};

export type Abas = {
  'Início': undefined;
  Agenda: undefined;
  Serviços: undefined;
  Profissionais: undefined;
  Clientes: undefined;
};
