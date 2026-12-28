import { useCallback, useEffect, useRef, useState } from "react";
import { lerErro } from "@/lib/erros";

/** Busca ao abrir a tela. "buscar" precisa ser estável: função do cliente da API ou useCallback. */
export function useDados<T>(buscar: () => Promise<T>) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<{ status?: number; mensagem: string } | null>(
    null,
  );
  const pedido = useRef(0);

  const recarregar = useCallback(async () => {
    const este = ++pedido.current;
    try {
      const novos = await buscar();
      if (este !== pedido.current) return;
      setDados(novos);
      setErro(null);
    } catch (e) {
      const lido = lerErro(e);
      if (este === pedido.current && lido.status !== 401) setErro(lido);
    }
  }, [buscar]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recarregar();
  }, [recarregar]);

  return { dados, erro, recarregar, setDados };
}
