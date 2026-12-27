import React from "react";
import { ViewMode, Schedule, CalendarDay } from "@/types";
import {
  contar,
  diaDaSemana,
  duracaoPorExtenso,
  hora,
  horasDaGrade,
  intervalo,
  mesmoDia,
  porHora,
} from "@/lib/agenda";

interface CalendarViewProps {
  viewMode: ViewMode;
  currentDate: Date;
  weekDays: Date[];
  monthDays: CalendarDay[];
  isLoading?: boolean;
  today?: Date;
  onPickDate?: (date: Date) => void;
  getSchedulesForDate: (date: Date) => Schedule[];
}

/** O atendimento é um balão de conversa com a altura da sua duração. */
function Balao({ s, primeira }: { s: Schedule; primeira: number }) {
  const { inicio, duracao, fim } = intervalo(s);
  const tamanho =
    duracao < 30 ? "minimo" : duracao < 45 ? "curto" : duracao < 60 ? "medio" : duracao < 90 ? "longo" : "cheio";
  return (
    <li
      className="balao"
      data-tamanho={tamanho}
      style={
        {
          "--de": (inicio - primeira * 60) / 60,
          "--dura": duracao / 60,
        } as React.CSSProperties
      }
      title={`${s.startTime} às ${hora(fim)}, ${s.clientName}, ${s.service}`}
    >
      <time>{s.startTime}</time>
      <strong>{s.clientName}</strong>
      <span className="balao-servico">{s.service}</span>
      <span className="balao-dura">{duracaoPorExtenso(duracao)}</span>
    </li>
  );
}

export function CalendarView({
  viewMode,
  currentDate,
  weekDays,
  monthDays,
  isLoading,
  today = new Date(),
  onPickDate,
  getSchedulesForDate,
}: CalendarViewProps) {
  if (viewMode === "month") {
    return (
      <section className="mes" aria-label="Horários do mês">
        {weekDays.map((d) => (
          <div key={d.getDay()} className="mes-semana" aria-hidden>
            {diaDaSemana(d, "short")}
          </div>
        ))}
        {monthDays.map(({ date, isCurrentMonth }) => {
          const lista = getSchedulesForDate(date).sort(porHora);
          return (
            <div
              key={date.toDateString()}
              className="mes-dia"
              data-fora={!isCurrentMonth}
              data-hoje={mesmoDia(date, today)}
            >
              <b>{date.getDate()}</b>
              {lista.length > 0 && (
                <>
                  <span className="mes-conta">
                    {lista.length}
                    <span className="sr-only"> marcados</span>
                  </span>
                  <ul>
                    {lista.slice(0, 3).map((s) => (
                      <li key={s.id}>
                        <time>{s.startTime}</time> {s.clientName}
                      </li>
                    ))}
                    {lista.length > 3 && <li>mais {lista.length - 3}</li>}
                  </ul>
                </>
              )}
            </div>
          );
        })}
      </section>
    );
  }

  const dias = viewMode === "day" ? [currentDate] : weekDays;
  const listas = dias.map((d) => getSchedulesForDate(d).sort(porHora));
  const horas = horasDaGrade(listas.flat());
  const vazio = !isLoading && listas.every((l) => l.length === 0);

  return (
    <section
      className="grade"
      data-dias={dias.length}
      style={{ "--horas": horas.length } as React.CSSProperties}
      aria-label={viewMode === "day" ? "Horários do dia" : "Horários da semana"}
    >
      {viewMode === "week" && (
        <div className="dias">
          {dias.map((d, i) => (
            <button
              key={d.toDateString()}
              type="button"
              disabled={!onPickDate}
              aria-pressed={mesmoDia(d, currentDate)}
              data-hoje={mesmoDia(d, today)}
              onClick={() => onPickDate?.(d)}
            >
              <span>{diaDaSemana(d, "short")}</span>
              <b>{d.getDate()}</b>
              <i data-cheio={listas[i].length > 0} aria-hidden />
              <span className="sr-only">{contar(listas[i].length)}</span>
            </button>
          ))}
        </div>
      )}
      <ol className="horas" aria-hidden>
        {horas.map((h) => (
          <li key={h}>{hora(h * 60)}</li>
        ))}
      </ol>
      <div className="colunas">
        {dias.map((d, i) => (
          <ul
            key={d.toDateString()}
            className="coluna"
            aria-label={`${diaDaSemana(d)}, ${d.getDate()}`}
            data-hoje={mesmoDia(d, today)}
            data-escolhido={mesmoDia(d, currentDate)}
          >
            {listas[i].map((s) => (
              <Balao key={s.id} s={s} primeira={horas[0]} />
            ))}
          </ul>
        ))}
        {(vazio || isLoading) && (
          <p className="grade-aviso">
            {isLoading
              ? "Buscando seus horários..."
              : viewMode === "day"
                ? "Nada marcado neste dia. Para marcar, mande uma mensagem ao AgendaBot no WhatsApp e responda 1."
                : "Nada marcado nesta semana. Para marcar, mande uma mensagem ao AgendaBot no WhatsApp e responda 1."}
          </p>
        )}
      </div>
    </section>
  );
}
