import { useEffect, useState } from "react";

/** A hora atual, conferida a cada meio minuto. O painel costuma ficar aberto o dia todo. */
export function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setAgora(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return agora;
}
