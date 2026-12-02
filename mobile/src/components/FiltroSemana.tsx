import { useState } from 'react';
import { Text, View } from 'react-native';
import { dataBrasil, somarDias } from '../utils/datas';
import { CustomButton, estilos } from './Interface';

const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function FiltroSemana({ hoje, selecionado, selecionar }:
  { hoje: string; selecionado: string; selecionar: (dia: string) => void }) {
  const [semana, setSemana] = useState(0);
  const diaDaSemana = new Date(hoje + 'T00:00:00Z').getUTCDay();
  const segunda = somarDias(hoje, semana * 7 - (diaDaSemana + 6) % 7);
  const domingo = somarDias(segunda, 6);

  return <View style={[estilos.cartao, { gap: 8 }]}>
    <Text style={estilos.secao}>Semana</Text>
    <Text style={estilos.suave}>{dataBrasil(segunda)} a {dataBrasil(domingo)}</Text>
    <View style={estilos.linha}>
      <CustomButton tipo="secundario" rotulo="Semana anterior" acao={() => setSemana((valor) => valor - 1)} />
      <CustomButton tipo="secundario" rotulo="Esta semana" acao={() => setSemana(0)} />
      <CustomButton tipo="secundario" rotulo="Próxima semana" acao={() => setSemana((valor) => valor + 1)} />
    </View>
    <View style={estilos.linha}>
      {dias.map((rotulo, indice) => {
        const dia = somarDias(segunda, indice);
        const ativo = dia === selecionado;
        return <CustomButton key={dia} tipo={ativo ? 'principal' : 'secundario'}
          rotulo={rotulo + ' ' + dataBrasil(dia).slice(0, 5)} selecionado={ativo}
          acao={() => selecionar(ativo ? '' : dia)} />;
      })}
    </View>
  </View>;
}
