import { useState, useCallback } from "react";
import { ViewMode, CalendarDay } from "@/types";
import { mesmoDia } from "@/lib/agenda";
import { agoraEmSaoPaulo } from "@/lib/agora";

export function useCalendar(agora: Date) {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [currentDate, setCurrentDate] = useState(agora);
  const [hoje, setHoje] = useState(agora);

  // Virou o dia com o painel aberto: quem estava em hoje acompanha, quem navegou fica
  if (!mesmoDia(hoje, agora)) {
    setHoje(agora);
    if (mesmoDia(currentDate, hoje)) setCurrentDate(agora);
  }

  const getWeekDays = useCallback(() => {
    const start = new Date(currentDate);
    const dayOfWeek = start.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    start.setDate(start.getDate() + daysToMonday);

    return Array.from({ length: 7 }, (_, i) => {
      const day = new Date(start.getTime());
      day.setDate(day.getDate() + i);
      return day;
    });
  }, [currentDate]);

  const getMonthDays = useCallback((): CalendarDay[] => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const days: CalendarDay[] = [];

    const firstDayOfWeek = firstDay.getDay();
    const daysToAdd = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    for (let i = daysToAdd; i > 0; i--) {
      const day = new Date(year, month, 1 - i);
      days.push({ date: day, isCurrentMonth: false });
    }

    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push({ date: new Date(year, month, i), isCurrentMonth: true });
    }

    const remainingDays = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remainingDays; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
  }, [currentDate]);

  const navigateDate = useCallback(
    (direction: "prev" | "next") => {
      const newDate = new Date(currentDate);
      if (viewMode === "day") {
        newDate.setDate(newDate.getDate() + (direction === "next" ? 1 : -1));
      } else if (viewMode === "week") {
        newDate.setDate(newDate.getDate() + (direction === "next" ? 7 : -7));
      } else {
        // 31 de janeiro avança para 28 de fevereiro, sem pular para março
        const dia = newDate.getDate();
        newDate.setDate(1);
        newDate.setMonth(newDate.getMonth() + (direction === "next" ? 1 : -1));
        const ultimo = new Date(
          newDate.getFullYear(),
          newDate.getMonth() + 1,
          0,
        ).getDate();
        newDate.setDate(Math.min(dia, ultimo));
      }
      setCurrentDate(newDate);
    },
    [currentDate, viewMode],
  );

  const goToToday = useCallback(() => {
    setCurrentDate(agoraEmSaoPaulo());
  }, []);

  return {
    viewMode,
    setViewMode,
    currentDate,
    setCurrentDate,
    getWeekDays,
    getMonthDays,
    navigateDate,
    goToToday,
  };
}
