import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { cor } from '../constants/design';
import { Inicio } from '../screens/Inicio';
import { Agenda, ListaCadastro } from '../screens/Listas';
import type { Abas } from './types';

const Tab = createBottomTabNavigator<Abas>();
const Servicos = () => <ListaCadastro entidade="servicos" />;
const Profissionais = () => <ListaCadastro entidade="profissionais" />;
const Clientes = () => <ListaCadastro entidade="clientes" />;

export function NavegacaoAbas() {
  return <Tab.Navigator screenOptions={{
    headerShown: false, tabBarActiveTintColor: cor.destaque, tabBarInactiveTintColor: cor.suave,
    tabBarStyle: { backgroundColor: cor.painel, borderTopColor: cor.linha },
    tabBarIconStyle: { display: 'none' }, tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
    tabBarItemStyle: { justifyContent: 'center' },
  }}>
    <Tab.Screen name="Início" component={Inicio} />
    <Tab.Screen name="Agenda" component={Agenda} />
    <Tab.Screen name="Serviços" component={Servicos} />
    <Tab.Screen name="Profissionais" component={Profissionais} />
    <Tab.Screen name="Clientes" component={Clientes} />
  </Tab.Navigator>;
}
