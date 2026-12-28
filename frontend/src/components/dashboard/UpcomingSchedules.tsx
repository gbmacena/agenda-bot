import { Horario } from "@/types";
import {
  comoData,
  diaPorExtenso,
  hora,
  intervalo,
  mesmoDia,
  porVir,
} from "@/lib/agenda";

interface UpcomingSchedulesProps {
  schedules: Horario[];
  agora: Date;
}

export function UpcomingSchedules({ schedules, agora }: UpcomingSchedulesProps) {
  const proximos = porVir(schedules, agora).slice(0, 4);
  const amanha = new Date(agora);
  amanha.setDate(amanha.getDate() + 1);

  const quando = (s: Horario) => {
    const dia = comoData(s.dia);
    const { inicio, fim } = intervalo(s);
    if (mesmoDia(dia, agora))
      return inicio <= agora.getHours() * 60 + agora.getMinutes()
        ? `Agora, até ${hora(fim)}`
        : "Hoje";
    return mesmoDia(dia, amanha) ? "Amanhã" : diaPorExtenso(dia);
  };

  return (
    <div className="proximos">
      <h2>Próximos horários</h2>
      {proximos.length === 0 && <p>Nada marcado daqui para a frente.</p>}
      <ul>
        {proximos.map((s) => (
          <li key={s.id}>
            <time>{s.hora}</time>
            <strong>{s.cliente.nome}</strong>
            {s.servico.nome && <span>{s.servico.nome}</span>}
            <span className="proximos-dia">{quando(s)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
