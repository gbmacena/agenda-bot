import { Schedule } from "@/types";
import { chaveDoDia, contar, diaDoAtendimento } from "@/lib/agenda";

interface StatisticsCardsProps {
  schedules: Schedule[];
  agora: Date;
}

export function StatisticsCards({ schedules, agora }: StatisticsCardsProps) {
  const hoje = chaveDoDia(agora);
  return (
    <p className="resumo">
      <strong>
        {contar(schedules.filter((s) => diaDoAtendimento(s) === hoje).length)}{" "}
        hoje
      </strong>
      {schedules.length > 0 && <span>{schedules.length} na agenda toda</span>}
    </p>
  );
}
