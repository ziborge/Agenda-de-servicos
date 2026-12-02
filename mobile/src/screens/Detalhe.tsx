import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CustomButton, Estado, estilos, Pagina, TextoErro } from '../components/Interface';
import type { Pilha } from '../navigation/types';
import { api, mensagemDeErro } from '../services/api';
import { useConsulta } from '../services/useConsulta';
import { Agendamento, Resumo, rotulos, Status } from '../types';
import { dataBrasil, diaLocal, horaLocal } from '../utils/datas';
import { confirmar } from '../utils/dialogos';

export function Detalhe({ navigation, route }: NativeStackScreenProps<Pilha, 'Detalhe'>) {
  const { id } = route.params;
  const consulta = useConsulta(useCallback(async (signal) => {
    const [item, resumo] = await Promise.all([
      api.get<Agendamento>('/agendamentos/' + id, { signal }),
      api.get<Resumo>('/resumo', { signal }),
    ]);
    return { item: item.data, fuso: resumo.data.fuso };
  }, [id]));
  const [falha, setFalha] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function alterar(status?: Status) {
    if ((!status || status === 'cancelado') && !await confirmar(
      status ? 'Cancelar agendamento' : 'Excluir agendamento',
      status ? 'O horário ficará disponível para outro atendimento.' : 'Deseja apagar o registro da agenda?',
    )) return;
    setOcupado(true);
    setFalha('');
    try {
      if (status) {
        await api.put('/agendamentos/' + id, { status });
        consulta.tentar();
      } else {
        await api.delete('/agendamentos/' + id);
        navigation.goBack();
      }
    } catch (erro) {
      setFalha(mensagemDeErro(erro));
    } finally {
      setOcupado(false);
    }
  }

  if (consulta.carregando || consulta.erro || !consulta.dados) return <Pagina><Estado {...consulta} /></Pagina>;
  const { item, fuso } = consulta.dados;
  return <Pagina>
    <Text style={estilos.titulo}>{item.cliente || 'Cliente excluído'}</Text>
    <View style={estilos.cartao}>
      <Text style={estilos.secao}>{item.servico || 'Serviço excluído'}</Text>
      <Text style={estilos.texto}>{item.profissional || 'Profissional excluído'}</Text>
      <Text style={estilos.texto}>{dataBrasil(diaLocal(new Date(item.inicio), fuso))} · {horaLocal(item.inicio, fuso)}–{horaLocal(item.fim, fuso)}</Text>
      <Text style={estilos.suave}>{rotulos[item.status]}</Text>
    </View>
    {item.observacao ? <Text style={estilos.texto}>{item.observacao}</Text> : null}
    <TextoErro texto={falha} />
    <CustomButton rotulo="Editar agendamento" acao={() => navigation.navigate('Agendamento', { id })} desativado={ocupado} />
    {item.status === 'agendado' ? <>
      <CustomButton rotulo="Marcar como concluído" acao={() => alterar('concluido')} tipo="secundario" desativado={ocupado} />
      <CustomButton rotulo="Cancelar agendamento" acao={() => alterar('cancelado')} tipo="secundario" desativado={ocupado} />
    </> : null}
    {item.status === 'cancelado' ? <CustomButton rotulo="Reativar agendamento" acao={() => alterar('agendado')} tipo="secundario" desativado={ocupado} /> : null}
    <CustomButton rotulo="Excluir agendamento" acao={() => alterar()} tipo="perigo" desativado={ocupado} />
  </Pagina>;
}
