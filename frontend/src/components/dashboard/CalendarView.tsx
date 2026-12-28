"use client";

import { Fragment, useState } from "react";
import { Bloqueio, CalendarDay, Horario, ViewMode } from "@/types";
import {
  contar,
  diaDaSemana,
  diaPorExtenso,
  duracaoPorExtenso,
  emFaixas,
  fimNaGrade,
  hora,
  horasDaGrade,
  intervalo,
  mesmoDia,
  chaveDoDia,
  marcado,
  minutos,
  porHora,
  primeiroEspaco,
  semCanceladoCoberto,
  SITUACAO,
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
  getSchedulesForDate: (date: Date) => Horario[];
  /** Da primeira à última hora trabalhada, em minutos. */
  expediente?: [number, number];
  bloqueios?: Bloqueio[];
  onAbrirBloqueio?: (bloqueio: Bloqueio) => void;
  /** Tocou em um espaço vazio. Sem ele, como na página inicial, a grade só mostra. */
  onMarcar?: (dia: Date, minuto: number) => void;
  /** Algum horário mudou pela ficha. */
  onMudou?: () => void;
  /** O período mudou e os horários dele ainda não chegaram. */
  esperando?: boolean;
}

const naoAtende = ({ de, ate }: Bloqueio) =>
  de === "00:00" && ate === "24:00" ? "Não atende" : `Não atende ${de} às ${ate}`;

const contarMarcados = (lista: Horario[]) =>
  contar(lista.filter(marcado).length);

interface BalaoProps {
  s: Horario;
  faixa: number;
  faixas: number;
  primeira: number;
  modo: "day" | "week";
  onOpen: (balao: HTMLElement) => void;
}

/** Em rem, as mesmas medidas do painel.css: altura da hora, linha do horário e linha do nome. */
const MEDIDAS = {
  week: { pc: [5.25, 1.05, 1.05], cel: [6.25, 1.2, 1.2] },
  day: { pc: [5.75, 1.26, 1.5], cel: [6.25, 1.21, 1.33] },
};

/** Quantas linhas de nome cabem no balão, sempre pelo menos uma. */
const linhasDoNome = ([alto, linhaHora, linhaNome]: number[], min: number) =>
  Math.max(1, Math.floor(((min / 60) * alto - 0.75 - linhaHora) / linhaNome));

/** O atendimento é um balão de conversa com a altura da sua duração. */
function Balao({ s, faixa, faixas, primeira, modo, onOpen }: BalaoProps) {
  const { inicio, duracao, fim } = intervalo(s);
  const altura = fimNaGrade(s) - inicio;
  return (
    <li
      className="balao"
      data-muitas={modo === "week" && faixas > 2}
      data-curto={altura < 45}
      data-status={s.status}
      data-dividido={faixas > 1}
      style={
        {
          "--de": (inicio - primeira * 60) / 60,
          "--dura": altura / 60,
          "--linhas-pc": linhasDoNome(MEDIDAS[modo].pc, altura),
          "--linhas-cel": linhasDoNome(MEDIDAS[modo].cel, altura),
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
          `${s.hora} às ${hora(fim)}`,
          s.cliente.nome,
          s.servico.nome,
          SITUACAO[s.status],
        ]
          .filter(Boolean)
          .join(", ")}
      >
        <time>
          {s.hora}
          {SITUACAO[s.status] && (
            <em className="balao-situacao"> {SITUACAO[s.status]}</em>
          )}
          <span className="balao-dura">
            {" "}
            às {hora(fim)}, {duracaoPorExtenso(duracao)}
          </span>
        </time>
        <strong>{s.cliente.nome}</strong>
        <span className="balao-resto">
          {s.servico.nome && <span className="balao-servico">{s.servico.nome}</span>}
        </span>
      </button>
    </li>
  );
}

interface JuntosProps {
  lista: Horario[];
  primeira: number;
  dia: Date;
  onOpen: () => void;
}

/** Três ou mais atendimentos cruzados na semana: um balão só, que abre o dia. */
function Juntos({ lista, primeira, dia, onOpen }: JuntosProps) {
  const inicio = intervalo(lista[0]).inicio;
  const fim = Math.max(...lista.map((s) => intervalo(s).fim));
  const altura = Math.max(...lista.map(fimNaGrade)) - inicio;
  return (
    <li
      className="balao juntos"
      style={
        {
          "--de": (inicio - primeira * 60) / 60,
          "--dura": altura / 60,
          "--faixa": 0,
          "--faixas": 1,
          "--linhas-pc": 1,
        } as React.CSSProperties
      }
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Abrir ${diaPorExtenso(dia)}. ${contar(lista.length)} das ${hora(inicio)} às ${hora(fim)}: ${lista.map((s) => s.cliente.nome).join(", ")}`}
      >
        <time>
          {hora(inicio)} às {hora(fim)}
        </time>
        <strong>{contar(lista.length)}</strong>
        <span className="juntos-nomes">
          {lista.map((s) => (
            <span key={s.id}>{s.cliente.nome}</span>
          ))}
        </span>
      </button>
    </li>
  );
}

/** O período em que não se atende, por trás dos balões. */
function Fechado({
  b,
  horas,
  lista,
  onOpen,
}: {
  b: Bloqueio;
  horas: number[];
  /** Os balões do dia, em ordem: o texto não fica embaixo deles. */
  lista: Horario[];
  onOpen: () => void;
}) {
  const [abre, fecha] = [horas[0], horas[0] + horas.length];
  const de = Math.max(minutos(b.de) / 60, abre);
  const ate = Math.min(minutos(b.ate) / 60, fecha);
  if (ate <= de) return null;
  const texto = primeiroEspaco(lista, de * 60, ate * 60) / 60 - de;
  return (
    <button
      type="button"
      className="fechado"
      style={
        {
          "--de": de - abre,
          "--dura": ate - de,
          "--texto": texto,
        } as React.CSSProperties
      }
      onClick={onOpen}
    >
      <span>Não atende</span>
    </button>
  );
}

function Vazio({
  periodo,
  onMarcar,
}: {
  periodo: string;
  onMarcar?: () => void;
}) {
  return (
    <div className="aviso">
      <p>
        <strong>Nada marcado {periodo}.</strong>
      </p>
      {onMarcar && (
        <button type="button" className="ligacao" onClick={onMarcar}>
          Marcar horário
        </button>
      )}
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
  expediente,
  bloqueios = [],
  onAbrirBloqueio,
  onMarcar,
  onMudou,
  esperando = false,
}: CalendarViewProps) {
  const [aberto, setAberto] = useState<{
    s: Horario;
    hoje: boolean;
    balao: HTMLElement;
  } | null>(null);

  if (viewMode === "month") {
    const vazio = !esperando && monthDays.every(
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
            .filter(marcado)
            .sort(porHora);
          const fechados = bloqueios
            .filter((b) => b.dia === chaveDoDia(date))
            .map(naoAtende);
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
                aria-label={[
                  `Abrir ${diaPorExtenso(date)}`,
                  contar(lista.length),
                  ...fechados,
                ].join(". ")}
              >
                {date.getDate()}
              </button>
              {fechados.map((texto) => (
                <p key={texto} className="mes-fechado" aria-hidden>
                  <span>{texto}</span>
                </p>
              ))}
              {lista.length > 0 && (
                <>
                  <span className="mes-conta" aria-hidden>
                    {lista.length}
                  </span>
                  <ul>
                    {lista.slice(0, lista.length > 3 ? 2 : 3).map((s) => (
                      <li key={s.id}>
                        <time>{s.hora}</time> {s.cliente.nome}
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
  const horas = horasDaGrade(listas.flat(), expediente);
  const semanaVazia =
    !esperando && !bloqueios.length && listas.every((l) => l.length === 0);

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
            data-marca={!!onMarcar}
            // Atalho do mouse e do toque. No teclado, o botão "Marcar" faz o mesmo
            onClick={(e) => {
              if (!onMarcar || e.target !== e.currentTarget) return;
              const { top, height } = e.currentTarget.getBoundingClientRect();
              const passo = ((e.clientY - top) / height) * horas.length * 2;
              onMarcar(d, horas[0] * 60 + Math.floor(passo) * 30);
            }}
          >
            {bloqueios
              .filter((b) => b.dia === chaveDoDia(d))
              .map((b) => (
                <Fechado
                  key={b.id}
                  b={b}
                  horas={horas}
                  lista={listas[i]}
                  onOpen={() => onAbrirBloqueio?.(b)}
                />
              ))}
            {listas[i].length > 0 && (
              <ul aria-label={diaPorExtenso(d)}>
                {emFaixas(listas[i]).map((grupo) => {
                  const juntar =
                    viewMode === "week" && grupo[0].faixas > 2 && !!onOpenDay;
                  return (
                    <Fragment key={grupo[0].s.id}>
                      {juntar && (
                        <Juntos
                          lista={grupo.map(({ s }) => s)}
                          primeira={horas[0]}
                          dia={d}
                          onOpen={() => onOpenDay(d)}
                        />
                      )}
                      {grupo.map(({ s, faixa, faixas }) => (
                        <Balao
                          key={s.id}
                          s={s}
                          faixa={faixa}
                          faixas={faixas}
                          primeira={horas[0]}
                          modo={viewMode}
                          onOpen={(balao) =>
                            setAberto({ s, hoje: mesmoDia(d, today), balao })
                          }
                        />
                      ))}
                    </Fragment>
                  );
                })}
              </ul>
            )}
            {viewMode === "week" && !esperando && !semanaVazia && listas[i].length === 0 &&
              !bloqueios.some((b) => b.dia === chaveDoDia(d)) && (
              <p className="aviso so-celular">Nada marcado neste dia.</p>
            )}
          </div>
        ))}
        {semanaVazia && (
          <Vazio
            periodo={viewMode === "day" ? "neste dia" : "nesta semana"}
            onMarcar={
              onMarcar && (() => onMarcar(currentDate, horas[0] * 60 + 60))
            }
          />
        )}
      </div>
      <ScheduleDetails
        schedule={aberto?.s ?? null}
        hoje={!!aberto?.hoje}
        voltarPara={aberto?.balao}
        onClose={() => setAberto(null)}
        onMudou={onMudou}
      />
    </section>
  );
}
