"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { useCalendar, useSchedules } from "@/hooks";
import {
  StatisticsCards,
  UpcomingSchedules,
  DateNavigator,
  CalendarView,
} from "@/components/dashboard";
import "./painel.css";

export default function DashboardPage() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    getWeekDays,
    getMonthDays,
    navigateDate,
    goToToday,
  } = useCalendar();

  const {
    schedules,
    isLoading,
    loadSchedules,
    getSchedulesForDate,
    getUpcomingSchedules,
    getTodaysSchedulesCount,
  } = useSchedules();

  const weekDays = getWeekDays();
  const monthDays = getMonthDays();
  const upcomingSchedules = getUpcomingSchedules();
  const todaysSchedulesCount = getTodaysSchedulesCount();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/auth/login");
      return;
    }
    if (!authLoading && user) {
      loadSchedules();
    }
  }, [user, authLoading, router, loadSchedules]);

  const handleLogout = () => {
    logout();
    toast.success("Logout realizado com sucesso");
    router.push("/");
  };

  if (authLoading) {
    return <p className="painel-espera">Abrindo sua agenda...</p>;
  }

  if (!user) {
    router.push("/auth/login");
    return null;
  }

  return (
    <div className="painel" data-modo={viewMode}>
      <header className="painel-topo">
        <Link href="/" aria-label="AgendaBot, página inicial">
          <Logo />
        </Link>
        <span className="painel-dono">{user.name || "Usuário"}</span>
        <button type="button" className="painel-sair" onClick={handleLogout}>
          Sair
        </button>
      </header>

      <main className="painel-corpo" aria-busy={isLoading}>
        <DateNavigator
          viewMode={viewMode}
          currentDate={currentDate}
          weekDays={weekDays}
          onNavigate={navigateDate}
          onGoToToday={goToToday}
          onViewModeChange={setViewMode}
        />
        <CalendarView
          viewMode={viewMode}
          currentDate={currentDate}
          weekDays={weekDays}
          monthDays={monthDays}
          isLoading={isLoading}
          onPickDate={setCurrentDate}
          getSchedulesForDate={getSchedulesForDate}
        />
        <aside className="painel-lado">
          <StatisticsCards
            totalSchedules={schedules.length}
            todaysSchedules={todaysSchedulesCount}
          />
          <UpcomingSchedules schedules={upcomingSchedules} />
        </aside>
      </main>
    </div>
  );
}
