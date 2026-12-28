import { useRef, useState } from "react";
import { lerErro } from "@/lib/erros";

/** Um envio por vez. Guarda a falha geral e a de cada campo. */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState("");
  const [campos, setCampos] = useState<Record<string, string>>({});
  const ocupado = useRef(false);

  /** Devolve o erro lido quando falha, para quem precisa decidir por ele. */
  const enviar = async (acao: () => Promise<void>) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setEnviando(true);
    setFalha("");
    setCampos({});
    try {
      await acao();
    } catch (e) {
      const erro = lerErro(e);
      setCampos(erro.campos);
      if (!Object.keys(erro.campos).length) setFalha(erro.mensagem);
      return erro;
    } finally {
      ocupado.current = false;
      setEnviando(false);
    }
  };

  return { enviando, falha, campos, setCampos, setFalha, enviar };
}
