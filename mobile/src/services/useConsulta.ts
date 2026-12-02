import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { mensagemDeErro } from './api';

export function useConsulta<T>(carregar: (signal: AbortSignal) => Promise<T>) {
  const [dados, setDados] = useState<T>();
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [tentativa, setTentativa] = useState(0);
  const [ultimaTentativa, setUltimaTentativa] = useState(0);

  useFocusEffect(useCallback(() => {
    const controle = new AbortController();
    setCarregando(true);
    setErro('');
    carregar(controle.signal)
      .then((valor) => { if (!controle.signal.aborted) setDados(valor); })
      .catch((falha: unknown) => { if (!controle.signal.aborted) setErro(mensagemDeErro(falha)); })
      .finally(() => {
        if (!controle.signal.aborted) {
          setUltimaTentativa(tentativa);
          setCarregando(false);
        }
      });
    return () => controle.abort();
  }, [carregar, tentativa]));

  return { dados, erro, carregando: carregando || ultimaTentativa !== tentativa, tentar: () => setTentativa((v) => v + 1) };
}
