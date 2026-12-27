import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Schedule } from "@/types";
import { apiClient } from "@/lib/api";
import { cancelado, chaveDoDia, diaDoAtendimento } from "@/lib/agenda";
import { lerErro } from "@/lib/erros";

type Situacao = "carregando" | "pronto" | "erro";

export function useSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [erro, setErro] = useState("");
  const buscando = useRef(false);

  const loadSchedules = useCallback(async (emSilencio = false) => {
    if (emSilencio && buscando.current) return;
    buscando.current = true;
    try {
      const response = await apiClient.getSchedules();
      setSchedules(response.data ?? []);
      setSituacao("pronto");
    } catch (error) {
      const { status, mensagem } = lerErro(error);
      // Sessão vencida: o cliente da API já está levando para o login
      if (status === 401 || emSilencio) return;
      setErro(mensagem);
      setSituacao("erro");
    } finally {
      buscando.current = false;
    }
  }, []);

  // De volta à aba: atualiza sem trocar a tela. Se falhar, fica o que já estava.
  useEffect(() => {
    const voltou = () => {
      if (document.visibilityState === "visible") loadSchedules(true);
    };
    document.addEventListener("visibilitychange", voltou);
    return () => document.removeEventListener("visibilitychange", voltou);
  }, [loadSchedules]);

  const retry = useCallback(() => {
    setSituacao("carregando");
    return loadSchedules();
  }, [loadSchedules]);

  const porDia = useMemo(() => {
    const dias = new Map<string, Schedule[]>();
    for (const s of schedules) {
      const dia = diaDoAtendimento(s);
      dias.set(dia, [...(dias.get(dia) ?? []), s]);
    }
    return dias;
  }, [schedules]);

  const getSchedulesForDate = useCallback(
    (date: Date) => [...(porDia.get(chaveDoDia(date)) ?? [])],
    [porDia],
  );

  const marcados = useMemo(
    () => schedules.filter((s) => !cancelado(s)),
    [schedules],
  );

  return {
    marcados,
    situacao,
    erro,
    loadSchedules,
    retry,
    getSchedulesForDate,
  };
}
