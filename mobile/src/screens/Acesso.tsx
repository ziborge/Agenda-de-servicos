import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Image, Platform, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Campo, CustomButton, estilos, Pagina, TextoErro } from '../components/Interface';
import { cor } from '../constants/design';
import type { Pilha } from '../navigation/types';
import { api, errosDosCampos, mensagemDeErro } from '../services/api';
import { Sessao, useSessao } from '../services/sessao';

const marca = require('../../assets/favicon.png');

export function BoasVindas({ navigation }: NativeStackScreenProps<Pilha, 'BoasVindas'>) {
  const [progresso] = useState(() => new Animated.Value(1));
  const { aviso } = useSessao();

  useEffect(() => {
    let ativa = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduzir) => {
      if (!ativa || reduzir) return;
      progresso.setValue(0);
      Animated.timing(progresso, {
        toValue: 1, duration: 450, useNativeDriver: Platform.OS !== 'web',
      }).start();
    }).catch(() => {});
    return () => {
      ativa = false;
      progresso.stopAnimation();
    };
  }, [progresso]);

  return <Pagina>
    <Animated.View style={[visual.hero, { opacity: progresso,
      transform: [{ translateY: progresso.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
    }]}>
      <View style={visual.marca}>
        <Image source={marca} accessible={false} style={visual.icone} />
        <Text style={visual.nomeMarca}>ServiceHub</Text>
      </View>
      <Text accessibilityRole="header" style={estilos.titulo}>Organize sua rotina.</Text>
      <Text style={estilos.texto}>Gerencie atendimentos, clientes, serviços e disponibilidade da equipe em um só lugar.</Text>
      <TextoErro texto={aviso} />
      <CustomButton rotulo="Criar conta" acao={() => navigation.navigate('CriarConta')} />
      <CustomButton tipo="secundario" rotulo="Já tenho uma conta" acao={() => navigation.navigate('Entrar')} />
    </Animated.View>
  </Pagina>;
}

type PropsAcesso = NativeStackScreenProps<Pilha, 'Entrar'> | NativeStackScreenProps<Pilha, 'CriarConta'>;

export function FormularioAcesso({ navigation, route }: PropsAcesso) {
  const { iniciar } = useSessao();
  const cadastro = route.name === 'CriarConta';
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [falha, setFalha] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const emEnvio = useRef(false);

  async function enviar() {
    if (emEnvio.current) return;
    const invalidos: Record<string, string> = {};
    if (cadastro && nome.trim().length < 2) invalidos.nome = 'Informe pelo menos dois caracteres.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) invalidos.email = 'Informe um e-mail válido.';
    if (senha.length < (cadastro ? 8 : 1)) invalidos.senha = cadastro ? 'Use pelo menos oito caracteres.' : 'Informe sua senha.';
    if (cadastro && confirmacao !== senha) invalidos.confirmacao = 'As senhas precisam ser iguais.';
    setErros(invalidos);
    setFalha('');
    if (Object.keys(invalidos).length) return;

    emEnvio.current = true;
    setOcupado(true);
    try {
      const { data } = await api.post<Sessao>(cadastro ? '/auth/cadastro' : '/auth/login',
        cadastro ? { nome, email, senha } : { email, senha });
      iniciar(data);
    } catch (erro) {
      setErros(errosDosCampos(erro));
      setFalha(mensagemDeErro(erro));
    } finally {
      emEnvio.current = false;
      setOcupado(false);
    }
  }

  return <Pagina>
    <View style={visual.formulario}>
      <View style={visual.marca}>
        <Image source={marca} accessible={false} style={visual.icone} />
        <Text style={visual.nomeMarca}>ServiceHub</Text>
      </View>
      <Text accessibilityRole="header" style={estilos.titulo}>{cadastro ? 'Crie sua conta' : 'Entre na sua conta'}</Text>
      {cadastro ? <Campo rotulo="Nome" valor={nome} alterar={setNome} erro={erros.nome} maximo={100} autoComplete="name" /> : null}
      <Campo rotulo="E-mail" valor={email} alterar={setEmail} erro={erros.email} maximo={254} teclado="email-address" autoComplete="email" />
      <Campo rotulo="Senha" valor={senha} alterar={setSenha} erro={erros.senha} maximo={128} seguro={!mostrarSenha}
        autoComplete={cadastro ? 'new-password' : 'current-password'} />
      {cadastro ? <Campo rotulo="Confirme a senha" valor={confirmacao} alterar={setConfirmacao} erro={erros.confirmacao}
        maximo={128} seguro={!mostrarSenha} autoComplete="new-password" /> : null}
      <View style={estilos.linha}>
        <CustomButton tipo="secundario" rotulo={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
          acao={() => setMostrarSenha((visivel) => !visivel)} selecionado={mostrarSenha} />
      </View>
      <TextoErro texto={falha} />
      <CustomButton rotulo={ocupado ? 'Aguarde…' : cadastro ? 'Criar conta' : 'Entrar'} acao={enviar} desativado={ocupado} />
      <CustomButton tipo="secundario" rotulo={cadastro ? 'Já tenho uma conta' : 'Ainda não tenho conta'}
        acao={() => navigation.replace(cadastro ? 'Entrar' : 'CriarConta')} desativado={ocupado} />
    </View>
  </Pagina>;
}

const visual = StyleSheet.create({
  hero: { gap: 16, width: '100%', maxWidth: 520, alignSelf: 'center', paddingVertical: 44 },
  formulario: { gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center', paddingVertical: 12 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icone: { width: 48, height: 48 },
  nomeMarca: { color: cor.destaque, fontSize: 20, fontWeight: '700' },
});
