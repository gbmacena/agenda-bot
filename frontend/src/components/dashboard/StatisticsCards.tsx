import { Horario } from "@/types";
import { cancelado, chaveDoDia, contar } from "@/lib/agenda";

interface StatisticsCardsProps {
  schedules: Horario[];
  agora: Date;
}

export function StatisticsCards({ schedules, agora }: StatisticsCardsProps) {
  const hoje = chaveDoDia(agora);
  return (
    <p className="resumo">
      <strong>
        {contar(schedules.filter((s) => s.dia === hoje && !cancelado(s)).length)}{" "}
        hoje
      </strong>
    </p>
  );
}
