import { useCallback, useMemo, useState } from "react";
import { Schedule } from "@/types";
import { apiClient } from "@/lib/api";
import { cancelado, chaveDoDia, diaDoAtendimento } from "@/lib/agenda";
import { lerErro } from "@/lib/erros";

type Situacao = "carregando" | "pronto" | "erro";

export function useSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [situacao, setSituacao] = useState<Situacao>("carregando");
  const [erro, setErro] = useState("");

  const loadSchedules = useCallback(async () => {
    try {
      const response = await apiClient.getSchedules();
      setSchedules(response.data ?? []);
      setSituacao("pronto");
    } catch (error) {
      const { status, mensagem } = lerErro(error);
      // Sessão vencida: o cliente da API já está levando para o login
      if (status === 401) return;
      setErro(mensagem);
      setSituacao("erro");
    }
  }, []);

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
