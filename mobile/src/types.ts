export type Servico = { id_servico: number; nome: string; descricao: string; duracao_minutos: number; preco: string };
export type Profissional = { id_profissional: number; nome: string; especialidade: string; telefone: string; ativo: boolean; servicos: number[] };
export type Cliente = { id_cliente: number; nome: string; telefone: string; cep: string; logradouro: string; bairro: string; cidade: string; uf: string };
export type Entidade = 'servicos' | 'profissionais' | 'clientes';
export type Registro = Servico | Profissional | Cliente;
export type Status = 'agendado' | 'concluido' | 'cancelado';
export const rotulos: Record<Status, string> = { agendado: 'Agendado', concluido: 'Concluído', cancelado: 'Cancelado' };
export type Agendamento = {
  id_agendamento: number; id_cliente: number | null; id_profissional: number | null; id_servico: number | null;
  inicio: string; fim: string; status: Status; observacao: string;
  cliente: string | null; profissional: string | null; servico: string | null;
};
export type Resumo = { totais: Record<Entidade | 'agendamentos', number>; hoje: Agendamento[]; data: string; fuso: string };
export type Horarios = { data: string; fuso: string; horarios: string[] };
