import { useEffect, useState } from "react";

/** A hora atual, conferida a cada meio minuto. O painel costuma ficar aberto o dia todo. */
export function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const conferir = () => setAgora(new Date());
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
