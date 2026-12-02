import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Campo, CustomButton, Estado, estilos, Pagina, TextoErro } from '../components/Interface';
import type { Pilha } from '../navigation/types';
import { api, errosDosCampos, mensagemDeErro } from '../services/api';
import { buscarFeriados } from '../services/externas';
import { useConsulta } from '../services/useConsulta';
import type { Agendamento as Registro, Cliente, Horarios, Profissional, Resumo, Servico } from '../types';
import { dataValida, diaLocal, horaLocal, somarDias } from '../utils/datas';

type Props = NativeStackScreenProps<Pilha, 'Agendamento'>;
type Dados = { clientes: Cliente[]; servicos: Servico[]; profissionais: Profissional[]; registro: Registro | null; resumo: Resumo };
type Opcao = { id: number; nome: string };

function Opcoes({ titulo, opcoes, valor, escolher, erro, vazio }:
  { titulo: string; opcoes: Opcao[]; valor?: number; escolher: (id: number) => void; erro?: string; vazio: string }) {
  return <View style={{ gap: 8 }}>
    <Text style={estilos.secao}>{titulo}</Text>
    {opcoes.length ? <View style={estilos.linha}>
      {opcoes.map((item) => <CustomButton key={item.id} rotulo={item.nome} selecionado={valor === item.id}
        tipo={valor === item.id ? 'principal' : 'secundario'} acao={() => escolher(item.id)} />)}
    </View> : <Estado vazio={vazio} />}
    <TextoErro texto={erro} />
  </View>;
}

export function Agendamento(props: Props) {
  const { id } = props.route.params;
  const consulta = useConsulta(useCallback(async (signal): Promise<Dados> => {
    const [clientes, servicos, profissionais, resumo, registro] = await Promise.all([
      api.get<Cliente[]>('/clientes', { signal }),
      api.get<Servico[]>('/servicos', { signal }),
      api.get<Profissional[]>('/profissionais', { signal }),
      api.get<Resumo>('/resumo', { signal }),
      id ? api.get<Registro>('/agendamentos/' + id, { signal }) : null,
    ]);
    return { clientes: clientes.data, servicos: servicos.data, profissionais: profissionais.data, resumo: resumo.data, registro: registro?.data ?? null };
  }, [id]));
  if (consulta.erro || !consulta.dados) return <Pagina><Estado {...consulta} /></Pagina>;
  return <Formulario {...props} {...consulta.dados} />;
}

function Formulario({ navigation, route, clientes, servicos, profissionais, registro, resumo }: Props & Dados) {
  const { id } = route.params;
  const { data: hoje, fuso } = resumo;
  const [cliente, setCliente] = useState(registro?.id_cliente ?? undefined);
  const [servico, setServico] = useState(registro?.id_servico ?? undefined);
  const [profissional, setProfissional] = useState(registro?.id_profissional ?? undefined);
  const [data, setData] = useState(registro ? diaLocal(new Date(registro.inicio), fuso) : hoje);
  const [inicio, setInicio] = useState(registro?.inicio ?? '');
  const [observacao, setObservacao] = useState(registro?.observacao ?? '');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [falha, setFalha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [agenda, setAgenda] = useState<{ chave: string; horarios: string[]; feriado?: string; aviso?: string; erro?: string }>();
  const dataOk = dataValida(data) && data >= hoje;
  const chave = cliente && servico && profissional && dataOk ? [cliente, servico, profissional, data, tentativa].join('|') : '';
  const resultado = chave && agenda?.chave === chave ? agenda : undefined;
  const aptos = profissionais.filter((item) => item.ativo && servico !== undefined && item.servicos.includes(servico));

  useEffect(() => {
    if (!chave) return;
    const controle = new AbortController();
    async function carregar() {
      const feriados = buscarFeriados(data.slice(0, 4), controle.signal).then(
        (lista) => ({ feriado: lista.find((item) => item.date === data)?.name, aviso: undefined }),
        () => ({ feriado: undefined, aviso: 'Feriados indisponíveis. Confira a data antes de confirmar.' }),
      );
      const [periodo, externo] = await Promise.all([api.get<Horarios>('/profissionais/' + profissional + '/horarios-livres', {
        signal: controle.signal, params: { data, id_servico: servico, id_agendamento: id },
      }), feriados]);
      if (!controle.signal.aborted) {
        setAgenda({ chave, horarios: periodo.data.horarios, ...externo });
      }
    }
    carregar().catch((erro: unknown) => {
      if (!controle.signal.aborted) setAgenda({ chave, horarios: [], erro: mensagemDeErro(erro) });
    });
    return () => controle.abort();
  }, [chave, data, profissional, servico, id]);

  function alterarData(valor: string) {
    setData(valor);
    setInicio('');
    setErros((v) => ({ ...v, inicio: '' }));
  }

  async function salvar() {
    const problemas: Record<string, string> = {};
    if (!cliente) problemas.id_cliente = 'Escolha um cliente.';
    if (!servico) problemas.id_servico = 'Escolha um serviço.';
    if (!profissional || !aptos.some((p) => p.id_profissional === profissional)) problemas.id_profissional = 'Escolha um profissional disponível para este serviço.';
    if (!dataOk) problemas.inicio = 'Informe uma data válida a partir de hoje.';
    else if (resultado?.feriado) problemas.inicio = 'Escolha uma data sem feriado.';
    else if (!resultado?.horarios.includes(inicio)) problemas.inicio = 'Escolha um horário disponível.';
    setErros(problemas);
    if (Object.keys(problemas).length) return;
    const corpo = { id_cliente: cliente, id_servico: servico, id_profissional: profissional, inicio, observacao };
    setFalha('');
    setSalvando(true);
    try {
      if (id) await api.put('/agendamentos/' + id, corpo);
      else await api.post('/agendamentos', corpo);
      navigation.goBack();
    } catch (erro) {
      setErros(errosDosCampos(erro));
      setFalha(mensagemDeErro(erro));
      setTentativa((v) => v + 1);
    } finally {
      setSalvando(false);
    }
  }

  return <Pagina>
    <Text style={estilos.titulo}>{id ? 'Editar agendamento' : 'Novo agendamento'}</Text>
    <Opcoes titulo="Cliente" opcoes={clientes.map(({ id_cliente, nome }) => ({ id: id_cliente, nome }))}
      valor={cliente} escolher={setCliente} erro={erros.id_cliente} vazio="Cadastre um cliente na aba Clientes." />
    {cliente ? <Opcoes titulo="Serviço" opcoes={servicos.map(({ id_servico, nome }) => ({ id: id_servico, nome }))}
      valor={servico} escolher={(novo) => {
        if (novo !== servico) { setServico(novo); setProfissional(undefined); setInicio(''); }
      }} erro={erros.id_servico} vazio="Cadastre um serviço na aba Serviços." /> : null}
    {cliente && servico ? <Opcoes titulo="Profissional" opcoes={aptos.map(({ id_profissional, nome }) => ({ id: id_profissional, nome }))}
      valor={profissional} escolher={(novo) => { if (novo !== profissional) { setProfissional(novo); setInicio(''); } }}
      erro={erros.id_profissional} vazio="Nenhum profissional ativo atende esse serviço." /> : null}
    {cliente && servico && profissional ? <>
      <Campo rotulo="Data do atendimento" valor={data} alterar={alterarData} maximo={10} dica="AAAA-MM-DD"
        erro={dataOk ? undefined : erros.inicio || 'Use AAAA-MM-DD com uma data a partir de hoje.'} />
      <View style={estilos.linha}>
        <CustomButton rotulo="Hoje" tipo="secundario" acao={() => alterarData(hoje)} />
        <CustomButton rotulo="Amanhã" tipo="secundario" acao={() => alterarData(somarDias(hoje, 1))} />
      </View>
      {chave ? <>
        <Text style={estilos.secao}>Horários livres</Text>
        {!resultado || resultado.erro ? <Estado carregando={!resultado} erro={resultado?.erro} tentar={() => setTentativa((v) => v + 1)} />
          : resultado.feriado ? <TextoErro texto={'Feriado: ' + resultado.feriado + '. Escolha outra data.'} />
          : <>
            {resultado.aviso ? <Estado erro={resultado.aviso} tentar={() => setTentativa((v) => v + 1)} /> : null}
            {resultado.horarios.length ? <View style={estilos.linha}>
              {resultado.horarios.map((hora) => <CustomButton key={hora} rotulo={horaLocal(hora, fuso)}
                selecionado={inicio === hora} tipo={inicio === hora ? 'principal' : 'secundario'}
                acao={() => { setInicio(hora); setErros((v) => ({ ...v, inicio: '' })); }} />)}
            </View> : <Estado vazio="Nenhum horário livre nesta data." />}
          </>}
      </> : null}
      <TextoErro texto={dataOk ? erros.inicio : undefined} />
    </> : null}
    <Campo rotulo="Observação" valor={observacao} alterar={setObservacao} maximo={500} multiline erro={erros.observacao} />
    <TextoErro texto={falha} />
    <CustomButton rotulo={salvando ? 'Salvando…' : 'Salvar agendamento'} acao={salvar} desativado={salvando} />
  </Pagina>;
}
