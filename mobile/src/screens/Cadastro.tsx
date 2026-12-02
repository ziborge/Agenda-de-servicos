import { useCallback, useEffect, useState } from 'react';
import { Switch, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Campo, CustomButton, Estado, estilos, Pagina, TextoErro } from '../components/Interface';
import { cor } from '../constants/design';
import type { Pilha } from '../navigation/types';
import { api, errosDosCampos, mensagemDeErro } from '../services/api';
import { buscarCep } from '../services/externas';
import { useConsulta } from '../services/useConsulta';
import type { Registro, Servico } from '../types';
import { avisar, confirmar } from '../utils/dialogos';
import { nomes } from './Listas';

type Props = NativeStackScreenProps<Pilha, 'Cadastro'>;
type Campos = Record<string, string>;
type CampoCadastro = { chave: string; rotulo: string; maximo: number; obrigatorio?: boolean; numerico?: boolean };
const nome = { chave: 'nome', rotulo: 'Nome', maximo: 120, obrigatorio: true };
const telefone = { chave: 'telefone', rotulo: 'Telefone', maximo: 25 };
const configuracao: Record<Props['route']['params']['entidade'], CampoCadastro[]> = {
  clientes: [nome, { ...telefone, obrigatorio: true }, { chave: 'cep', rotulo: 'CEP', maximo: 9, numerico: true },
    { chave: 'logradouro', rotulo: 'Logradouro', maximo: 160 }, { chave: 'bairro', rotulo: 'Bairro', maximo: 100 },
    { chave: 'cidade', rotulo: 'Cidade', maximo: 100 }, { chave: 'uf', rotulo: 'UF', maximo: 2 }],
  profissionais: [nome, { chave: 'especialidade', rotulo: 'Especialidade', maximo: 120, obrigatorio: true }, telefone],
  servicos: [nome, { chave: 'descricao', rotulo: 'Descrição', maximo: 500 },
    { chave: 'duracao_minutos', rotulo: 'Duração em minutos', maximo: 4, obrigatorio: true, numerico: true },
    { chave: 'preco', rotulo: 'Preço em reais', maximo: 11, obrigatorio: true, numerico: true }],
};

export function Cadastro(props: Props) {
  const { entidade, id } = props.route.params;
  const consulta = useConsulta(useCallback(async (signal) => {
    const registro = id ? (await api.get<Registro>('/' + entidade + '/' + id, { signal })).data : null;
    const servicos = entidade === 'profissionais' ? (await api.get<Servico[]>('/servicos', { signal })).data : [];
    return { registro, servicos };
  }, [entidade, id]));
  if (consulta.erro || !consulta.dados) return <Pagina><Estado {...consulta} /></Pagina>;
  return <Formulario {...props} {...consulta.dados} />;
}

function Formulario({ navigation, route, registro, servicos }: Props & { registro: Registro | null; servicos: Servico[] }) {
  const { entidade, id } = route.params;
  const campos = configuracao[entidade];
  const [valores, setValores] = useState<Campos>(() => Object.fromEntries(campos.map(({ chave }) =>
    [chave, registro && chave in registro ? String(registro[chave as keyof Registro]) : ''])));
  const [ativo, setAtivo] = useState(registro && 'ativo' in registro ? registro.ativo : true);
  const [vinculos, setVinculos] = useState<number[]>(registro && 'servicos' in registro ? registro.servicos : []);
  const [erros, setErros] = useState<Campos>({});
  const [falha, setFalha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [cepConsulta, setCepConsulta] = useState('');
  const [avisoCep, setAvisoCep] = useState('');
  const [consultandoCep, setConsultandoCep] = useState(false);
  const [tentativaCep, setTentativaCep] = useState(0);

  useEffect(() => {
    if (!cepConsulta) return;
    const controle = new AbortController();
    buscarCep(cepConsulta, controle.signal)
      .then((endereco) => {
        if (controle.signal.aborted) return;
        if (!endereco) setAvisoCep('CEP não encontrado. Confira o número ou preencha o endereço manualmente.');
        else setValores((v) => ({ ...v, ...endereco }));
      })
      .catch(() => { if (!controle.signal.aborted) setAvisoCep('Não foi possível consultar o ViaCEP. Confira sua conexão.'); })
      .finally(() => { if (!controle.signal.aborted) setConsultandoCep(false); });
    return () => controle.abort();
  }, [cepConsulta, tentativaCep]);

  function alterar(chave: string, valor: string) {
    if (chave === 'uf') valor = valor.replace(/[^a-z]/gi, '').toUpperCase();
    if (chave === 'cep') {
      const digitos = valor.replace(/\D/g, '').slice(0, 8);
      valor = digitos.length > 5 ? digitos.slice(0, 5) + '-' + digitos.slice(5) : digitos;
      setAvisoCep('');
      if (valor !== cepConsulta) setConsultandoCep(digitos.length === 8);
      setCepConsulta(digitos.length === 8 ? valor : '');
    }
    setValores((v) => ({ ...v, [chave]: valor }));
    setErros((v) => ({ ...v, [chave]: '' }));
  }

  async function salvar() {
    const dados = Object.fromEntries(campos.map(({ chave }) => [chave, valores[chave].trim()]));
    const problemas: Campos = {};
    for (const campo of campos) {
      if (campo.obrigatorio && !dados[campo.chave]) problemas[campo.chave] = 'Preencha este campo.';
    }
    if (dados.cep && !/^\d{5}-?\d{3}$/.test(dados.cep)) problemas.cep = 'Informe um CEP de oito dígitos.';
    if (dados.uf && !/^[A-Z]{2}$/.test(dados.uf)) problemas.uf = 'Use duas letras.';
    const duracao = Number(dados.duracao_minutos);
    const preco = Number(dados.preco?.replace(',', '.'));
    if (entidade === 'servicos') {
      if (!/^\d+$/.test(dados.duracao_minutos) || duracao < 1 || duracao > 1440) problemas.duracao_minutos = 'Use entre 1 e 1440 minutos.';
      if (!/^\d{1,8}([.,]\d{1,2})?$/.test(dados.preco)) problemas.preco = 'Informe um preço com até duas casas decimais.';
    }
    setErros(problemas);
    if (Object.keys(problemas).length) return;
    const corpo = entidade === 'servicos' ? { ...dados, duracao_minutos: duracao, preco }
      : entidade === 'profissionais' ? { ...dados, ativo, servicos: vinculos } : dados;
    setOcupado(true);
    setFalha('');
    try {
      if (id) await api.put('/' + entidade + '/' + id, corpo);
      else await api.post('/' + entidade, corpo);
      navigation.goBack();
    } catch (erro) {
      setErros(errosDosCampos(erro));
      setFalha(mensagemDeErro(erro));
    } finally {
      setOcupado(false);
    }
  }

  async function excluir() {
    if (!id || !await confirmar('Excluir cadastro', 'Deseja excluir este cadastro?')) return;
    setOcupado(true);
    setFalha('');
    try {
      await api.delete('/' + entidade + '/' + id);
      navigation.goBack();
    } catch (erro) {
      avisar('Não foi possível excluir', mensagemDeErro(erro));
    } finally {
      setOcupado(false);
    }
  }

  return <Pagina>
    <Text style={estilos.titulo}>{id ? 'Editar ' + nomes[entidade].singular : nomes[entidade].novo}</Text>
    {campos.map((campo) => <View key={campo.chave} style={{ gap: 6 }}>
      <Campo rotulo={campo.rotulo} valor={valores[campo.chave]} alterar={(v) => alterar(campo.chave, v)}
        maximo={campo.maximo} numerico={campo.numerico} erro={erros[campo.chave]} multiline={campo.chave === 'descricao'} />
      {campo.chave === 'cep' && consultandoCep ? <Text style={estilos.suave}>Consultando CEP…</Text> : null}
      {campo.chave === 'cep' && avisoCep ? <Estado erro={avisoCep} tentar={() => { setConsultandoCep(true); setAvisoCep(''); setTentativaCep((v) => v + 1); }} /> : null}
    </View>)}
    {entidade === 'profissionais' ? <>
      <View style={[estilos.linha, { alignItems: 'center' }]}>
        <Text style={estilos.texto}>Ativo</Text><Switch accessibilityLabel="Profissional ativo" value={ativo} onValueChange={setAtivo} trackColor={{ true: cor.destaque }} />
      </View>
      <Text style={estilos.secao}>Serviços que atende</Text>
      {servicos.length ? <View style={estilos.linha}>{servicos.map((item) => {
        const selecionado = vinculos.includes(item.id_servico);
        return <CustomButton key={item.id_servico} rotulo={item.nome} selecionado={selecionado}
          tipo={selecionado ? 'principal' : 'secundario'} acao={() => setVinculos((v) => selecionado
            ? v.filter((valor) => valor !== item.id_servico) : [...v, item.id_servico])} />;
      })}</View> : <Estado vazio="Cadastre serviços para vincular a este profissional." />}
      <TextoErro texto={erros.servicos} />
    </> : null}
    <TextoErro texto={falha} />
    <CustomButton rotulo={ocupado ? 'Aguarde…' : 'Salvar cadastro'} acao={salvar} desativado={ocupado || consultandoCep} />
    {id ? <CustomButton rotulo="Excluir cadastro" acao={excluir} tipo="perigo" desativado={ocupado} /> : null}
  </Pagina>;
}
