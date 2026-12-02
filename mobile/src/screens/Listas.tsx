import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Campo, Cartao, CustomButton, Estado, estilos } from '../components/Interface';
import { FiltroSemana } from '../components/FiltroSemana';
import type { Pilha } from '../navigation/types';
import { api } from '../services/api';
import { useConsulta } from '../services/useConsulta';
import { Agendamento, Entidade, Registro, rotulos, Status } from '../types';
import { dataBrasil, dataValida, diaLocal, horaLocal } from '../utils/datas';

export const nomes = {
  clientes: { lista: 'Clientes', singular: 'cliente', novo: 'Novo cliente' },
  servicos: { lista: 'Serviços', singular: 'serviço', novo: 'Novo serviço' },
  profissionais: { lista: 'Profissionais', singular: 'profissional', novo: 'Novo profissional' },
};

function idRegistro(registro: Registro) {
  if ('id_cliente' in registro) return registro.id_cliente;
  if ('id_servico' in registro) return registro.id_servico;
  return registro.id_profissional;
}

function legendaRegistro(registro: Registro) {
  if ('id_cliente' in registro) return [registro.telefone, registro.cidade].filter(Boolean).join(' · ');
  if ('id_servico' in registro) return registro.duracao_minutos + ' min · '
    + Number(registro.preco).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  return registro.especialidade + ' · ' + (registro.ativo ? 'Ativo' : 'Inativo');
}

export function ListaCadastro({ entidade }: { entidade: Entidade }) {
  const nav = useNavigation<NativeStackNavigationProp<Pilha>>();
  const [busca, setBusca] = useState('');
  const consulta = useConsulta(useCallback(async (signal) => (await api.get<Registro[]>('/' + entidade, { signal })).data, [entidade]));
  const registros = consulta.dados?.filter((item) => item.nome.toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')));
  return <FlatList style={estilos.pagina} contentContainerStyle={estilos.conteudo}
    keyboardShouldPersistTaps="handled" data={consulta.erro ? [] : registros}
    keyExtractor={(item) => String(idRegistro(item))}
    ListHeaderComponent={<View style={{ gap: 12, marginBottom: 12 }}>
      <Text style={estilos.titulo}>{nomes[entidade].lista}</Text>
      <Campo rotulo="Buscar por nome" valor={busca} alterar={setBusca} />
      <CustomButton rotulo={nomes[entidade].novo} acao={() => nav.navigate('Cadastro', { entidade })} />
    </View>}
    ListEmptyComponent={<Estado {...consulta} />}
    renderItem={({ item }) => <Cartao titulo={item.nome} legenda={legendaRegistro(item)}
      acao={() => nav.navigate('Cadastro', { entidade, id: idRegistro(item) })} />} />;
}

export function CartaoAgendamento({ item, abrir, fuso }: { item: Agendamento; abrir: () => void; fuso?: string }) {
  return <Cartao titulo={item.cliente || 'Cliente excluído'} acao={abrir}
    legenda={(item.servico || 'Serviço excluído') + ' · ' + (item.profissional || 'Profissional excluído')}
    detalhe={dataBrasil(diaLocal(new Date(item.inicio), fuso)) + ' às ' + horaLocal(item.inicio, fuso) + ' · ' + rotulos[item.status]} />;
}

export function Agenda() {
  const nav = useNavigation<NativeStackNavigationProp<Pilha>>();
  const [busca, setBusca] = useState('');
  const [data, setData] = useState('');
  const [status, setStatus] = useState<Status>();
  const diaInvalido = !!data && !dataValida(data);
  const consulta = useConsulta(useCallback(async (signal) => {
    const [agenda, resumo] = await Promise.all([
      api.get<Agendamento[]>('/agendamentos', { signal, params: { data: diaInvalido ? undefined : data || undefined, status } }),
      api.get<{ fuso: string; data: string }>('/resumo', { signal }),
    ]);
    return { agenda: agenda.data, fuso: resumo.data.fuso, hoje: resumo.data.data };
  }, [data, status, diaInvalido]));
  const lista = consulta.dados?.agenda.filter((item) => (item.cliente ?? '').toLocaleLowerCase('pt-BR').includes(busca.trim().toLocaleLowerCase('pt-BR')));
  return <FlatList style={estilos.pagina} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled"
    data={consulta.erro || diaInvalido || consulta.carregando ? [] : lista}
    keyExtractor={(item) => String(item.id_agendamento)}
    ListHeaderComponent={<View style={{ gap: 12, marginBottom: 12 }}>
      <Text style={estilos.titulo}>Agenda</Text>
      <CustomButton rotulo="Novo agendamento" acao={() => nav.navigate('Agendamento', {})} />
      <Campo rotulo="Buscar cliente" valor={busca} alterar={setBusca} />
      {consulta.dados ? <FiltroSemana hoje={consulta.dados.hoje} selecionado={data} selecionar={setData} /> : null}
      <Campo rotulo="Filtrar por data" valor={data} alterar={setData} dica="AAAA-MM-DD"
        maximo={10} erro={diaInvalido ? 'Informe uma data válida ou deixe em branco.' : undefined} />
      <View style={estilos.linha}>
        <CustomButton rotulo="Todos" tipo={!status ? 'principal' : 'secundario'} selecionado={!status} acao={() => setStatus(undefined)} />
        {(Object.keys(rotulos) as Status[]).map((valor) => <CustomButton key={valor} rotulo={rotulos[valor]}
          tipo={status === valor ? 'principal' : 'secundario'} selecionado={status === valor} acao={() => setStatus(valor)} />)}
      </View>
    </View>}
    ListEmptyComponent={diaInvalido ? undefined : <Estado {...consulta} />}
    renderItem={({ item }) => <CartaoAgendamento item={item} fuso={consulta.dados?.fuso}
      abrir={() => nav.navigate('Detalhe', { id: item.id_agendamento })} />} />;
}
