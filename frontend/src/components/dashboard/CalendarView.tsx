"use client";

import { useState } from "react";
import { ViewMode, Schedule, CalendarDay } from "@/types";
import { BOT } from "@/lib/bot";
import {
  cancelado,
  contar,
  diaDaSemana,
  diaPorExtenso,
  duracaoPorExtenso,
  emFaixas,
  hora,
  horasDaGrade,
  intervalo,
  mesmoDia,
  porHora,
  semCanceladoCoberto,
} from "@/lib/agenda";
import { ScheduleDetails } from "./ScheduleDetails";

interface CalendarViewProps {
  viewMode: ViewMode;
  currentDate: Date;
  weekDays: Date[];
  monthDays: CalendarDay[];
  today: Date;
  /** Escolhe o dia mostrado na semana do celular. */
  onPickDate: (date: Date) => void;
  /** Abre a visão de um dia. Sem isso, os dias do computador não são botões. */
  onOpenDay?: (date: Date) => void;
  getSchedulesForDate: (date: Date) => Schedule[];
}

const contarMarcados = (lista: Schedule[]) =>
  contar(lista.filter((s) => !cancelado(s)).length);

interface BalaoProps {
  s: Schedule;
  faixa: number;
  faixas: number;
  primeira: number;
  onOpen: (balao: HTMLElement) => void;
}

/** O atendimento é um balão de conversa com a altura da sua duração. */
function Balao({ s, faixa, faixas, primeira, onOpen }: BalaoProps) {
  const { inicio, duracao, fim } = intervalo(s);
  const tamanho =
    duracao < 30
      ? "minimo"
      : duracao < 45
        ? "curto"
        : duracao < 60
          ? "medio"
          : duracao < 90
            ? "longo"
            : "cheio";
  return (
    <li
      className="balao"
      data-tamanho={tamanho}
      data-cancelado={cancelado(s)}
      data-dividido={faixas > 1}
      style={
        {
          "--de": (inicio - primeira * 60) / 60,
          "--dura": duracao / 60,
          "--faixa": faixa,
          "--faixas": faixas,
        } as React.CSSProperties
      }
    >
      <button
        type="button"
        onClick={(e) => onOpen(e.currentTarget)}
        aria-haspopup="dialog"
        aria-label={[
          `${s.startTime} às ${hora(fim)}`,
          s.clientName,
          s.service,
          cancelado(s) && "cancelado",
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <time>
          {s.startTime}
          <span className="balao-dura">
            {" "}
            às {hora(fim)}, {duracaoPorExtenso(duracao)}
          </span>
        </time>
        <strong>{s.clientName}</strong>
        {s.service && <span className="balao-servico">{s.service}</span>}
      </button>
    </li>
  );
}

function Vazio({ periodo }: { periodo: string }) {
  return (
    <div className="aviso">
      <p>
        <strong>Nada marcado {periodo}.</strong> Para marcar, mande uma mensagem
        ao bot e responda 1.
      </p>
      <a
        href={BOT}
        target="_blank"
        rel="noopener noreferrer"
        className="ligacao"
      >
        Conversar com o bot
      </a>
    </div>
  );
}

export function CalendarView({
  viewMode,
  currentDate,
  weekDays,
  monthDays,
  today,
  onPickDate,
  onOpenDay,
  getSchedulesForDate,
}: CalendarViewProps) {
  const [aberto, setAberto] = useState<{
    s: Schedule;
    hoje: boolean;
    balao: HTMLElement;
  } | null>(null);

  if (viewMode === "month") {
    const vazio = monthDays.every(
      ({ date, isCurrentMonth }) =>
        !isCurrentMonth || getSchedulesForDate(date).length === 0,
    );
    return (
      <section className="mes" aria-label="Horários do mês">
        {vazio && <Vazio periodo="neste mês" />}
        {weekDays.map((d) => (
          <div key={d.getDay()} className="mes-semana" aria-hidden>
            {diaDaSemana(d, "short")}
          </div>
        ))}
        {monthDays.map(({ date, isCurrentMonth }) => {
          const lista = getSchedulesForDate(date)
            .filter((s) => !cancelado(s))
            .sort(porHora);
          return (
            <div
              key={date.toDateString()}
              className="mes-dia"
              data-fora={!isCurrentMonth}
              data-hoje={mesmoDia(date, today)}
            >
              <button
                type="button"
                className="mes-abrir"
                onClick={() => onOpenDay?.(date)}
                aria-label={`Abrir ${diaPorExtenso(date)}. ${contar(lista.length)}`}
              >
                {date.getDate()}
              </button>
              {lista.length > 0 && (
                <>
                  <span className="mes-conta" aria-hidden>
                    {lista.length}
                  </span>
                  <ul>
                    {lista.slice(0, lista.length > 3 ? 2 : 3).map((s) => (
                      <li key={s.id}>
                        <time>{s.startTime}</time> {s.clientName}
                      </li>
                    ))}
                    {lista.length > 3 && <li>mais {lista.length - 2}</li>}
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
  const listas = dias.map((d) => {
    const lista = getSchedulesForDate(d).sort(porHora);
    return viewMode === "day" ? lista : semCanceladoCoberto(lista);
  });
  const horas = horasDaGrade(listas.flat());
  const semanaVazia = listas.every((l) => l.length === 0);

  const escolher = (d: Date) => {
    const celular = window.matchMedia("(max-width: 900px)").matches;
    if (celular || !onOpenDay) onPickDate(d);
    else onOpenDay(d);
  };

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
              data-abre={!!onOpenDay}
              data-escolhido={mesmoDia(d, currentDate)}
              data-hoje={mesmoDia(d, today)}
              aria-label={`${diaPorExtenso(d)}. ${contarMarcados(listas[i])}`}
              onClick={() => escolher(d)}
            >
              <span>{diaDaSemana(d, "short")}</span>
              <b>{d.getDate()}</b>
              <i data-cheio={listas[i].length > 0} />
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
          <div
            key={d.toDateString()}
            className="coluna"
            data-hoje={mesmoDia(d, today)}
            data-escolhido={mesmoDia(d, currentDate)}
          >
            {listas[i].length > 0 && (
              <ul aria-label={diaPorExtenso(d)}>
                {emFaixas(listas[i]).map(({ s, faixa, faixas }) => (
                  <Balao
                    key={s.id}
                    s={s}
                    faixa={faixa}
                    faixas={faixas}
                    primeira={horas[0]}
                    onOpen={(balao) =>
                      setAberto({ s, hoje: mesmoDia(d, today), balao })
                    }
                  />
                ))}
              </ul>
            )}
            {viewMode === "week" && !semanaVazia && listas[i].length === 0 && (
              <p className="aviso so-celular">Nada marcado neste dia.</p>
            )}
          </div>
        ))}
        {semanaVazia && (
          <Vazio periodo={viewMode === "day" ? "neste dia" : "nesta semana"} />
        )}
      </div>
      <ScheduleDetails
        schedule={aberto?.s ?? null}
        hoje={!!aberto?.hoje}
        voltarPara={aberto?.balao}
        onClose={() => setAberto(null)}
      />
    </section>
  );
}
