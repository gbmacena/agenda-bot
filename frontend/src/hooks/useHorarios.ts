import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Horario } from "@/types";
import { apiClient } from "@/lib/api";
import { chaveDoDia } from "@/lib/agenda";
import { lerErro } from "@/lib/erros";

type Situacao = "carregando" | "pronto" | "erro";

/** Até onde a coluna "Próximos horários" procura. */
const DIAS_A_FRENTE = 30;

/** Os horários do período na tela e, à parte, os dos próximos dias. */
export function useHorarios(de: string, ate: string, hoje: string) {
  const [horarios, setHorarios] = useState<Horario[]>([]);
  const [proximos, setProximos] = useState<Horario[]>([]);
  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [erro, setErro] = useState("");
  const [mostrado, setMostrado] = useState("");
  const pedido = useRef(0);

  const buscar = useCallback(
    async (emSilencio = false) => {
      const este = ++pedido.current;
      const fim = new Date(`${hoje}T12:00:00`);
      fim.setDate(fim.getDate() + DIAS_A_FRENTE);
      try {
        const [periodo, depois] = await Promise.all([
          apiClient.getHorarios(de, ate),
          apiClient.getHorarios(hoje, chaveDoDia(fim)),
        ]);
        // Navegou no meio: vale a resposta do último pedido
        if (este !== pedido.current) return;
        setHorarios(periodo);
        setProximos(depois);
        setMostrado(de);
        setSituacao("pronto");
      } catch (error) {
        if (este !== pedido.current) return;
        const { status, mensagem } = lerErro(error);
        // Sessão vencida: o cliente da API já está levando para o login
        if (status === 401 || emSilencio) return;
        setErro(mensagem);
        setSituacao("erro");
      }
    },
    [de, ate, hoje],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    buscar();
  }, [buscar]);

  // De volta à aba: atualiza sem trocar a tela. Se falhar, fica o que já estava.
  useEffect(() => {
    const voltou = () => {
      if (document.visibilityState === "visible") buscar(true);
    };
    document.addEventListener("visibilitychange", voltou);
    return () => document.removeEventListener("visibilitychange", voltou);
  }, [buscar]);

  const tentarDeNovo = useCallback(() => {
    setSituacao("carregando");
    return buscar();
  }, [buscar]);

  const porDia = useMemo(() => {
    const dias = new Map<string, Horario[]>();
    for (const h of horarios) dias.set(h.dia, [...(dias.get(h.dia) ?? []), h]);
    return dias;
  }, [horarios]);

  const doDia = useCallback(
    (date: Date) => [...(porDia.get(chaveDoDia(date)) ?? [])],
    [porDia],
  );

  return {
    proximos,
    situacao,
    erro,
    buscar,
    tentarDeNovo,
    doDia,
    /** Navegou e o novo período ainda não chegou: não dá para dizer que está vazio. */
    trocando: mostrado !== de,
  };
}
