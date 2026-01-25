"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Calendar, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { useCalendar, useSchedules } from "@/hooks";
import {
  StatisticsCards,
  UpcomingSchedules,
  DateNavigator,
  CalendarView,
} from "@/components/dashboard";

export default function DashboardPage() {
  const { user, logout, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const {
    viewMode,
    setViewMode,
    currentDate,
    getWeekDays,
    getMonthDays,
    navigateDate,
    goToToday,
  } = useCalendar();

  const {
    schedules,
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
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    router.push("/auth/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
      {/* Header */}
      <header className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm shadow-lg border-b border-gray-200/50 dark:border-gray-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Calendar className="w-8 h-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                AgendaBot
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Olá, {user?.name || "Usuário"}
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="text-gray-700 hover:text-red-600 dark:text-gray-300 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Statistics Cards */}
        <StatisticsCards
          totalSchedules={schedules.length}
          todaysSchedules={todaysSchedulesCount}
        />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Próximos Agendamentos */}
          <UpcomingSchedules schedules={upcomingSchedules} />

          {/* Main Content - Agenda */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader>
                <DateNavigator
                  viewMode={viewMode}
                  currentDate={currentDate}
                  onNavigate={navigateDate}
                  onGoToToday={goToToday}
                  onViewModeChange={setViewMode}
                />
              </CardHeader>
              <CardContent>
                <CalendarView
                  viewMode={viewMode}
                  currentDate={currentDate}
                  weekDays={weekDays}
                  monthDays={monthDays}
                  getSchedulesForDate={getSchedulesForDate}
                />

                <div className="mt-4 flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded bg-blue-500"></div>
                    <span className="text-muted-foreground">Agendado</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
