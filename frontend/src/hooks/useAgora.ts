import { useEffect, useState } from "react";
import { agoraEmSaoPaulo } from "@/lib/agora";

/** A hora atual em São Paulo, conferida a cada meio minuto. O painel costuma ficar aberto o dia todo. */
export function useAgora() {
  const [agora, setAgora] = useState(() => agoraEmSaoPaulo());
  useEffect(() => {
    const conferir = () => setAgora(agoraEmSaoPaulo());
    const id = setInterval(conferir, 30_000);
    // Com a aba escondida o navegador atrasa o relógio
    document.addEventListener("visibilitychange", conferir);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", conferir);
    };
  }, []);
  return agora;
}
