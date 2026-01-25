import { useState, useEffect, useCallback } from "react";
import { Schedule } from "@/types";
import { apiClient } from "@/lib/api";
import { toast } from "sonner";

export function useSchedules() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [filteredSchedules, setFilteredSchedules] = useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadSchedules = useCallback(async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        return;
      }
      const response = await apiClient.getSchedules();
      if (response.success && response.data) {
        setSchedules(response.data);
      }
    } catch (_error) {
      toast.error("Erro ao carregar agendamentos");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getSchedulesForDate = useCallback(
    (date: Date) => {
      const dateStr = date.toISOString().split("T")[0];
      return filteredSchedules.filter((s) => {
        const scheduleDate = new Date(s.date).toISOString().split("T")[0];
        return scheduleDate === dateStr;
      });
    },
    [filteredSchedules],
  );

  const getUpcomingSchedules = useCallback(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return filteredSchedules
      .filter((schedule) => {
        const scheduleDate = new Date(schedule.date);
        return scheduleDate >= today;
      })
      .sort((a, b) => {
        const dateCompare =
          new Date(a.date).getTime() - new Date(b.date).getTime();
        if (dateCompare === 0) {
          return a.startTime.localeCompare(b.startTime);
        }
        return dateCompare;
      })
      .slice(0, 4);
  }, [filteredSchedules]);

  const getTodaysSchedulesCount = useCallback(() => {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];
    return schedules.filter((s) => {
      const scheduleDate = new Date(s.date).toISOString().split("T")[0];
      return scheduleDate === todayStr;
    }).length;
  }, [schedules]);

  // Atualizar filteredSchedules quando schedules mudar
  useEffect(() => {
    setFilteredSchedules(schedules);
  }, [schedules]);

  return {
    schedules,
    filteredSchedules,
    isLoading,
    loadSchedules,
    getSchedulesForDate,
    getUpcomingSchedules,
    getTodaysSchedulesCount,
  };
}
