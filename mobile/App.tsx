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

const Stack = createNativeStackNavigator<Pilha>();
const tema = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: cor.fundo,
  card: cor.painel, border: cor.linha, primary: cor.destaque, text: cor.texto, notification: cor.erro } };

function AbasComAreaSegura() {
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: cor.fundo }}>
    <NavegacaoAbas />
  </SafeAreaView>;
}

export default function App() {
  return <NavigationContainer theme={tema}>
    <StatusBar style="dark" />
    <Stack.Navigator screenOptions={{ headerBackTitle: 'Voltar' }}>
      <Stack.Screen name="Abas" component={AbasComAreaSegura} options={{ headerShown: false }} />
      <Stack.Screen name="Cadastro" component={Cadastro} options={{ title: 'Cadastro' }} />
      <Stack.Screen name="Agendamento" component={Agendamento} options={{ title: 'Agendamento' }} />
      <Stack.Screen name="Detalhe" component={Detalhe} options={{ title: 'Detalhes do atendimento' }} />
    </Stack.Navigator>
  </NavigationContainer>;
}
