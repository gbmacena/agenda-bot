import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ViewMode } from "@/types";

interface DateNavigatorProps {
  viewMode: ViewMode;
  currentDate: Date;
  weekDays: Date[];
  onNavigate: (direction: "prev" | "next") => void;
  onGoToToday: () => void;
  onViewModeChange: (mode: ViewMode) => void;
  /** Os botões do que dá para fazer na agenda. */
  children?: React.ReactNode;
}

const MODOS: Record<ViewMode, { nome: string; anterior: string; seguinte: string }> = {
  day: { nome: "Dia", anterior: "Dia anterior", seguinte: "Próximo dia" },
  week: { nome: "Semana", anterior: "Semana anterior", seguinte: "Próxima semana" },
  month: { nome: "Mês", anterior: "Mês anterior", seguinte: "Próximo mês" },
};

const mes = (d: Date) => d.toLocaleDateString("pt-BR", { month: "long" });

function titulo(modo: ViewMode, dia: Date, semana: Date[]) {
  if (modo === "day")
    return dia.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  if (modo === "month") return `${mes(dia)} de ${dia.getFullYear()}`;
  const [a, b] = [semana[0], semana[6]];
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} a ${b.getDate()} de ${mes(b)}`
    : `${a.getDate()} de ${mes(a)} a ${b.getDate()} de ${mes(b)}`;
}

export function DateNavigator({
  viewMode,
  currentDate,
  weekDays,
  onNavigate,
  onGoToToday,
  onViewModeChange,
  children,
}: DateNavigatorProps) {
  return (
    <div className="navegador">
      <h1 className="navegador-titulo" aria-live="polite">
        {titulo(viewMode, currentDate, weekDays)}
      </h1>
      {children && <div className="navegador-acoes">{children}</div>}
      <div className="modos" role="group" aria-label="Período mostrado">
        {(Object.keys(MODOS) as ViewMode[]).map((modo) => (
          <button
            key={modo}
            type="button"
            aria-pressed={viewMode === modo}
            onClick={() => onViewModeChange(modo)}
          >
            {MODOS[modo].nome}
          </button>
        ))}
      </div>
      <div className="passos">
        <button
          type="button"
          aria-label={MODOS[viewMode].anterior}
          onClick={() => onNavigate("prev")}
        >
          <ChevronLeft aria-hidden size={22} />
        </button>
        <button type="button" onClick={onGoToToday}>
          Hoje
        </button>
        <button
          type="button"
          aria-label={MODOS[viewMode].seguinte}
          onClick={() => onNavigate("next")}
        >
          <ChevronRight aria-hidden size={22} />
        </button>
      </div>
    </div>
  );
}
