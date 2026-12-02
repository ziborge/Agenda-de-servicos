import type { ReactNode } from 'react';
import type { TextInputProps } from 'react-native';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { cor, espaco } from '../constants/design';

export const estilos = StyleSheet.create({
  pagina: { flex: 1, backgroundColor: cor.fundo },
  conteudo: { width: '100%', maxWidth: 780, alignSelf: 'center', padding: espaco.medio, gap: 14 },
  titulo: { color: cor.texto, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  secao: { color: cor.texto, fontSize: 20, fontWeight: '700' },
  texto: { color: cor.texto, fontSize: 15, lineHeight: 22 },
  suave: { color: cor.suave, fontSize: 14, lineHeight: 20 },
  erro: { color: cor.erro, fontSize: 14, lineHeight: 20 },
  linha: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cartao: { backgroundColor: cor.painel, borderRadius: 14, borderWidth: 1, borderColor: cor.linha, padding: 14, gap: 5 },
});

export function Pagina({ children }: { children: ReactNode }) {
  return <ScrollView style={estilos.pagina} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled">{children}</ScrollView>;
}

export function CustomButton({ rotulo, acao, tipo = 'principal', desativado = false, selecionado }:
  { rotulo: string; acao: () => void; tipo?: 'principal' | 'secundario' | 'perigo'; desativado?: boolean; selecionado?: boolean }) {
  const corFundo = tipo === 'principal' ? cor.destaque : tipo === 'perigo' ? cor.perigo : cor.painel;
  const estadoWeb = Platform.OS === 'web' ? { 'aria-pressed': selecionado } : {};
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: desativado, selected: selecionado }}
    {...estadoWeb}
    onPress={acao} disabled={desativado} style={({ pressed }) => ({
      backgroundColor: corFundo, borderWidth: 1, borderColor: selecionado ? cor.destaque : cor.linha,
      borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, justifyContent: 'center',
      opacity: desativado ? 0.45 : pressed ? 0.75 : 1,
    })}>
    <Text style={{ color: tipo !== 'secundario' ? cor.tinta : cor.texto, fontWeight: '700', textAlign: 'center' }}>{rotulo}</Text>
  </Pressable>;
}

export function Campo({ rotulo, valor, alterar, erro, dica, numerico, multiline, maximo, teclado, seguro, autoComplete }:
  { rotulo: string; valor: string; alterar: (valor: string) => void; erro?: string; dica?: string; numerico?: boolean;
    multiline?: boolean; maximo?: number; teclado?: TextInputProps['keyboardType'];
    seguro?: boolean; autoComplete?: TextInputProps['autoComplete'] }) {
  return <View style={{ gap: 5 }}>
    <Text style={estilos.texto}>{rotulo}</Text>
    <TextInput accessibilityLabel={rotulo} value={valor} onChangeText={alterar}
      placeholder={dica} placeholderTextColor={cor.suave} keyboardType={teclado ?? (numerico ? 'decimal-pad' : 'default')}
      secureTextEntry={seguro} autoComplete={autoComplete}
      autoCapitalize={teclado === 'email-address' || autoComplete === 'current-password' || autoComplete === 'new-password'
        ? 'none' : undefined}
      autoCorrect={false} multiline={multiline} maxLength={maximo}
      style={{ minHeight: multiline ? 88 : 46, padding: 10, color: cor.texto, backgroundColor: cor.painel,
        borderWidth: 1, borderColor: erro ? cor.erro : cor.linha, borderRadius: 10 }} />
    {erro ? <TextoErro texto={erro} /> : null}
  </View>;
}

export function TextoErro({ texto }: { texto?: string }) {
  return texto ? <Text accessibilityRole="alert" style={estilos.erro}>{texto}</Text> : null;
}

export function Estado({ carregando, erro, tentar, vazio = 'Nenhum registro encontrado.' }:
  { carregando?: boolean; erro?: string; tentar?: () => void; vazio?: string }) {
  if (carregando) return <ActivityIndicator accessibilityLabel="Carregando" color={cor.destaque} style={{ marginVertical: 16 }} />;
  return <View style={estilos.cartao}>
    {erro ? <TextoErro texto={erro} /> : <Text style={estilos.suave}>{vazio}</Text>}
    {erro && tentar ? <CustomButton rotulo="Tentar de novo" acao={tentar} tipo="secundario" /> : null}
  </View>;
}

export function Cartao({ titulo, legenda, detalhe, acao }: { titulo: string; legenda: string; detalhe?: string; acao: () => void }) {
  return <Pressable accessibilityRole="button" onPress={acao} style={({ pressed }) => [estilos.cartao, { opacity: pressed ? 0.75 : 1 }]}>
    <Text style={[estilos.texto, { fontWeight: '700' }]}>{titulo}</Text>
    <Text style={estilos.suave}>{legenda}</Text>
    {detalhe ? <Text style={{ color: cor.destaque, fontWeight: '700' }}>{detalhe}</Text> : null}
  </Pressable>;
}
