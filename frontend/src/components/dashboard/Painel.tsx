"use client";

import { useCallback, useEffect, useState } from "react";
import { Digitando } from "@/components/digitando";
import { useAgora, useCalendar, useDados, useHorarios } from "@/hooks";
import { Marcar } from "@/components/painel/Marcar";
import { type DiaEHora } from "@/components/painel/Quando";
import { chaveDoDia, comoData, hora, limites } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import {
  StatisticsCards,
  UpcomingSchedules,
  DateNavigator,
  CalendarView,
} from "@/components/dashboard";

export function Painel() {
  const agora = useAgora();
  const {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    getWeekDays,
    getMonthDays,
    navigateDate,
    goToToday,
  } = useCalendar(agora);
  const weekDays = getWeekDays();
  const monthDays = getMonthDays();
  const [de, ate] =
    viewMode === "month"
      ? [monthDays[0].date, monthDays[monthDays.length - 1].date]
      : [weekDays[0], weekDays[6]];
  const { proximos, situacao, erro, buscar, tentarDeNovo, doDia, trocando } = useHorarios(
    chaveDoDia(de),
    chaveDoDia(ate),
    chaveDoDia(agora),
  );

  const { dados: expediente } = useDados(apiClient.getExpediente);
  const [marcando, setMarcando] = useState<DiaEHora | true | null>(null);
  const abrirEm = useCallback(
    (dia: Date, minuto: number) =>
      setMarcando({ dia: chaveDoDia(dia), hora: hora(minuto) }),
    [],
  );

  // O Voltar do navegador desfaz a abertura do dia
  useEffect(() => {
    const voltar = (e: PopStateEvent) => {
      if (!e.state?.painel) return;
      setViewMode(e.state.painel.modo);
      setCurrentDate(e.state.painel.dia);
    };
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, [setViewMode, setCurrentDate]);

  const abrirDia = (dia: Date) => {
    window.history.replaceState(
      { ...window.history.state, painel: { modo: viewMode, dia: currentDate } },
      "",
    );
    window.history.pushState({ painel: { modo: "day", dia } }, "");
    setCurrentDate(dia);
    setViewMode("day");
    window.scrollTo({ top: 0 });
  };

  return (
    <>
        <DateNavigator
          viewMode={viewMode}
          currentDate={currentDate}
          weekDays={weekDays}
          onNavigate={navigateDate}
          onGoToToday={goToToday}
          onViewModeChange={setViewMode}
        >
          <button
            type="button"
            className="botao"
            onClick={() => setMarcando(true)}
          >
            Marcar
          </button>
        </DateNavigator>
        <div className="folha" data-situacao={situacao}>
          {situacao === "carregando" && (
            <div className="espera" role="status">
              <p className="aviso">
                Buscando seus horários <Digitando />
              </p>
            </div>
          )}
          {situacao === "erro" && (
            <div className="espera">
              <div className="aviso" role="alert">
                <h2>Sua agenda não carregou</h2>
                <p>
                  {erro} Isso não quer dizer que ela esteja vazia.
                </p>
                <button type="button" className="botao" onClick={tentarDeNovo}>
                  Tentar de novo
                </button>
              </div>
            </div>
          )}
          {situacao === "pronto" && (
            <>
              <CalendarView
                viewMode={viewMode}
                currentDate={currentDate}
                weekDays={weekDays}
                monthDays={monthDays}
                today={agora}
                onPickDate={setCurrentDate}
                onOpenDay={abrirDia}
                expediente={
                  expediente ? limites(expediente.atual.dias) : undefined
                }
                onMarcar={abrirEm}
                onMudou={() => buscar(true)}
                esperando={trocando}
                getSchedulesForDate={doDia}
              />
              <aside className="painel-lado">
                <StatisticsCards schedules={proximos} agora={agora} />
                <UpcomingSchedules schedules={proximos} agora={agora} />
              </aside>
            </>
          )}
        </div>
      {marcando && (
        <Marcar
          quando={marcando === true ? undefined : marcando}
          onClose={() => setMarcando(null)}
          onMarcado={(h) => {
            setMarcando(null);
            setCurrentDate(comoData(h.dia));
            buscar(true);
          }}
        />
      )}
    </>
  );
}
