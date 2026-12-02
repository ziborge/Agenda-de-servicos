import { useEffect, useRef, useState } from 'react';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cor } from './src/constants/design';
import { NavegacaoAbas } from './src/navigation/Abas';
import type { Pilha } from './src/navigation/types';
import { Agendamento } from './src/screens/Agendamento';
import { Cadastro } from './src/screens/Cadastro';
import { Detalhe } from './src/screens/Detalhe';
import { BoasVindas, FormularioAcesso } from './src/screens/Acesso';
import { api } from './src/services/api';
import { ContextoSessao, Sessao } from './src/services/sessao';

const Stack = createNativeStackNavigator<Pilha>();
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: cor.fundo,
  card: cor.painel, border: cor.linha, primary: cor.destaque, text: cor.texto, notification: cor.erro } };

function AbasComAreaSegura() {
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: cor.fundo }}>
    <NavegacaoAbas />
  </SafeAreaView>;
}

export default function App() {
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [aviso, setAviso] = useState('');
  const tokenAtual = useRef<string | null>(null);

  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, (erro) => {
      const token = tokenAtual.current;
      if (erro.response?.status === 401 && token
        && erro.config?.headers?.Authorization === 'Bearer ' + token) {
        tokenAtual.current = null;
        delete api.defaults.headers.common.Authorization;
        setSessao(null);
        setAviso('Sua sessão terminou. Entre novamente para continuar.');
      }
      return Promise.reject(erro);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  function iniciar(novaSessao: Sessao) {
    tokenAtual.current = novaSessao.token;
    api.defaults.headers.common.Authorization = 'Bearer ' + novaSessao.token;
    setAviso('');
    setSessao(novaSessao);
  }

  async function sair() {
    const token = tokenAtual.current;
    await api.post('/auth/sair');
    if (tokenAtual.current === token) {
      tokenAtual.current = null;
      delete api.defaults.headers.common.Authorization;
      setSessao(null);
      setAviso('');
    }
  }

  return <ContextoSessao.Provider value={{ sessao, aviso, iniciar, sair }}>
    <NavigationContainer theme={tema}>
      <StatusBar style="dark" />
      <Stack.Navigator screenOptions={{ headerBackTitle: 'Voltar' }}>
        {sessao ? <Stack.Group navigationKey="agenda">
          <Stack.Screen name="Abas" component={AbasComAreaSegura} options={{ headerShown: false }} />
          <Stack.Screen name="Cadastro" component={Cadastro} options={{ title: 'Cadastro' }} />
          <Stack.Screen name="Agendamento" component={Agendamento} options={{ title: 'Agendamento' }} />
          <Stack.Screen name="Detalhe" component={Detalhe} options={{ title: 'Detalhes do atendimento' }} />
        </Stack.Group> : <Stack.Group navigationKey="acesso">
          <Stack.Screen name="BoasVindas" component={BoasVindas} options={{ title: 'ServiceHub' }} />
          <Stack.Screen name="Entrar" component={FormularioAcesso} options={{ title: 'Entrar' }} />
          <Stack.Screen name="CriarConta" component={FormularioAcesso} options={{ title: 'Criar conta' }} />
        </Stack.Group>}
      </Stack.Navigator>
    </NavigationContainer>
  </ContextoSessao.Provider>;
}
