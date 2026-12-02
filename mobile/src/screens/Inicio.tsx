import { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CustomButton, Estado, estilos, TextoErro } from '../components/Interface';
import type { Pilha } from '../navigation/types';
import { useSessao } from '../services/sessao';
import { api, mensagemDeErro } from '../services/api';
import { buscarFeriados, Feriado } from '../services/externas';
import { useConsulta } from '../services/useConsulta';
import type { Agendamento, Resumo } from '../types';
import { dataBrasil } from '../utils/datas';
import { CartaoAgendamento } from './Listas';

export function Inicio() {
  const nav = useNavigation<NativeStackNavigationProp<Pilha>>();
  const { sessao, sair } = useSessao();
  const [saindo, setSaindo] = useState(false);
  const [falhaSaida, setFalhaSaida] = useState('');

  async function encerrarSessao() {
    setSaindo(true);
    setFalhaSaida('');
    try {
      await sair();
    } catch (erro) {
      setFalhaSaida(mensagemDeErro(erro));
      setSaindo(false);
    }
  }
  const consulta = useConsulta(useCallback(async (signal) => {
    const { data: resumo } = await api.get<Resumo>('/resumo', { signal });
    const { data: agenda } = await api.get<Agendamento[]>('/agendamentos', {
      signal, params: { a_partir: resumo.data, status: 'agendado' },
    });
    return { resumo, proximos: agenda.filter((item) => +new Date(item.inicio) >= Date.now()).slice(0, 5) };
  }, []));
  const dia = consulta.dados?.resumo.data;
  const [resultado, setResultado] = useState<{ chave: string; feriados: Feriado[]; erro?: string }>();
  const [tentativa, setTentativa] = useState(0);
  const chave = dia ? dia + '/' + tentativa : '';
  const externos = resultado?.chave === chave ? resultado : undefined;

  useEffect(() => {
    if (!dia) return;
    const controle = new AbortController();
    const data = dia;
    const ano = data.slice(0, 4);
    async function carregar() {
      const atuais = (await buscarFeriados(ano, controle.signal)).filter((item) => item.date >= data);
      const seguintes = atuais.length < 3 ? await buscarFeriados(String(Number(ano) + 1), controle.signal) : [];
      if (!controle.signal.aborted) {
        const feriados = [...atuais, ...seguintes].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
        setResultado({ chave, feriados });
      }
    }
    carregar().catch(() => {
      if (!controle.signal.aborted) setResultado({ chave, feriados: [], erro: 'Não foi possível consultar os feriados na BrasilAPI.' });
    });
    return () => controle.abort();
  }, [dia, chave]);

  const resumo = consulta.dados?.resumo;
  return <FlatList style={estilos.pagina} contentContainerStyle={estilos.conteudo}
    data={consulta.erro ? [] : consulta.dados?.proximos} keyExtractor={(item) => String(item.id_agendamento)}
    ListHeaderComponent={<View style={{ gap: 14, marginBottom: 12 }}>
      <View style={[estilos.linha, { justifyContent: 'space-between', alignItems: 'center' }]}>
        <Text style={estilos.titulo}>Agenda de Serviços</Text>
        <CustomButton tipo="secundario" rotulo={saindo ? 'Saindo…' : 'Sair'} desativado={saindo} acao={encerrarSessao} />
      </View>
      <Text style={estilos.texto}>Olá, {sessao?.usuario.nome}</Text>
      <TextoErro texto={falhaSaida} />
      {resumo ? <Text style={estilos.suave}>{dataBrasil(resumo.data)} · {resumo.hoje.filter((a) => a.status !== 'cancelado').length} atendimentos hoje</Text> : null}
      <CustomButton rotulo="Novo agendamento" acao={() => nav.navigate('Agendamento', {})} />
      {resumo ? <View style={estilos.linha}>
        {([['Clientes', resumo.totais.clientes], ['Profissionais', resumo.totais.profissionais],
          ['Serviços', resumo.totais.servicos], ['Agendamentos', resumo.totais.agendamentos]] as const).map(([nome, total]) =>
          <View key={nome} style={[estilos.cartao, { flexGrow: 1, minWidth: '42%' }]}>
            <Text style={estilos.secao}>{total}</Text><Text style={estilos.suave}>{nome}</Text>
          </View>)}
      </View> : null}
      <Text style={estilos.secao}>Próximos atendimentos</Text>
    </View>}
    ListEmptyComponent={<Estado {...consulta} vazio="Nenhum atendimento futuro." />}
    renderItem={({ item }) => <CartaoAgendamento item={item} fuso={resumo?.fuso} abrir={() => nav.navigate('Detalhe', { id: item.id_agendamento })} />}
    ListFooterComponent={dia ? <View style={{ gap: 8, marginTop: 12 }}>
      <Text style={estilos.secao}>Próximos feriados</Text>
      {!externos || externos.erro || !externos.feriados.length
        ? <Estado carregando={!externos} erro={externos?.erro} tentar={() => setTentativa((v) => v + 1)} vazio="Nenhum feriado próximo." />
        : externos.feriados.map((item) => <View key={item.date + item.name} style={estilos.cartao}>
          <Text style={estilos.texto}>{item.name}</Text><Text style={estilos.suave}>{dataBrasil(item.date)}</Text>
        </View>)}
    </View> : undefined} />;
}
