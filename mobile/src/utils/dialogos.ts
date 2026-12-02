import { Alert, Platform } from 'react-native';

export function avisar(titulo: string, mensagem: string) {
  if (Platform.OS === 'web') window.alert(titulo + '\n' + mensagem);
  else Alert.alert(titulo, mensagem);
}

export function confirmar(titulo: string, mensagem: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(titulo + '\n' + mensagem));
  return new Promise((resolve) => Alert.alert(titulo, mensagem, [
    { text: 'Voltar', style: 'cancel', onPress: () => resolve(false) },
    { text: 'Confirmar', style: 'destructive', onPress: () => resolve(true) },
  ], { cancelable: true, onDismiss: () => resolve(false) }));
}
