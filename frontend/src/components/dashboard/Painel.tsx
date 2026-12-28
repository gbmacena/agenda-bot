"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Digitando } from "@/components/digitando";
import { Logo } from "@/components/logo";
import { useAgora, useCalendar, useHorarios } from "@/hooks";
import { chaveDoDia } from "@/lib/agenda";
import { useAuth } from "@/lib/auth";
import {
  StatisticsCards,
  UpcomingSchedules,
  DateNavigator,
  CalendarView,
} from "@/components/dashboard";

export function Painel() {
  const { user, logout } = useAuth();
  const router = useRouter();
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
  const { proximos, situacao, erro, tentarDeNovo, doDia, trocando } = useHorarios(
    chaveDoDia(de),
    chaveDoDia(ate),
    chaveDoDia(agora),
  );

  const handleLogout = () => {
    logout();
    toast.success("Você saiu da sua conta.");
    router.push("/");
  };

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
    <div className="painel">
      <header className="painel-topo">
        <Link href="/" aria-label="AgendaBot, página inicial">
          <Logo />
        </Link>
        <span className="painel-dono">{user?.name}</span>
        <button type="button" className="painel-sair" onClick={handleLogout}>
          Sair
        </button>
      </header>

      <main className="painel-corpo">
        <DateNavigator
          viewMode={viewMode}
          currentDate={currentDate}
          weekDays={weekDays}
          onNavigate={navigateDate}
          onGoToToday={goToToday}
          onViewModeChange={setViewMode}
        />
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
      </main>
    </div>
  );
}
