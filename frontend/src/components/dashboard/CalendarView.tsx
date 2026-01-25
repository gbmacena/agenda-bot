import React from "react";
import { ViewMode, Schedule, CalendarDay } from "@/types";

interface CalendarViewProps {
  viewMode: ViewMode;
  currentDate: Date;
  weekDays: Date[];
  monthDays: CalendarDay[];
  getSchedulesForDate: (date: Date) => Schedule[];
}

const hours = Array.from({ length: 11 }, (_, i) => i + 8);

const getScheduleColor = () => {
  return "border-blue-500 bg-blue-100 dark:bg-blue-900/30 text-blue-900 dark:text-blue-300";
};

export function CalendarView({
  viewMode,
  currentDate,
  weekDays,
  monthDays,
  getSchedulesForDate,
}: CalendarViewProps) {
  if (viewMode === "day") {
    return (
      <div className="grid grid-cols-[80px_1fr] gap-px border border-border bg-border">
        {/* Header Row */}
        <div className="bg-background p-3"></div>
        <div className="bg-background p-3 text-center">
          <div className="text-xs font-medium text-muted-foreground">
            {currentDate.toLocaleDateString("pt-BR", {
              weekday: "short",
            })}
          </div>
          <div className="mt-1 text-lg font-semibold text-foreground">
            {currentDate.getDate()}
          </div>
        </div>

        {/* Time Rows */}
        {hours.map((hour) => {
          const daySchedules = getSchedulesForDate(currentDate).filter((s) => {
            const sessionHour = Number.parseInt(s.startTime.split(":")[0]);
            return sessionHour === hour;
          });

          return (
            <React.Fragment key={hour}>
              <div className="bg-background p-3 text-right text-xs text-muted-foreground">
                {hour}:00
              </div>
              <div className="relative min-h-[60px] bg-background p-1">
                {daySchedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className={`w-full rounded border p-2 text-left text-xs ${getScheduleColor()}`}
                  >
                    <div className="font-medium leading-relaxed">
                      {schedule.service}
                    </div>
                    <div className="mt-1 text-xs opacity-80">
                      {schedule.startTime} - {schedule.endTime || "N/A"}
                    </div>
                  </div>
                ))}
              </div>
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  if (viewMode === "week") {
    return (
      <div className="grid grid-cols-[80px_repeat(7,1fr)] gap-px border border-border bg-border">
        {/* Header Row */}
        <div className="bg-background p-3"></div>
        {weekDays.map((day) => (
          <div
            key={day.toISOString()}
            className="bg-background p-3 text-center"
          >
            <div className="text-xs font-medium text-muted-foreground">
              {day.toLocaleDateString("pt-BR", {
                weekday: "short",
              })}
            </div>
            <div className="mt-1 text-lg font-semibold text-foreground">
              {day.getDate()}
            </div>
          </div>
        ))}

        {/* Time Rows */}
        {hours.map((hour) => (
          <React.Fragment key={hour}>
            <div className="bg-background p-3 text-right text-xs text-muted-foreground">
              {hour}:00
            </div>
            {weekDays.map((day) => {
              const daySchedules = getSchedulesForDate(day).filter((s) => {
                const sessionHour = Number.parseInt(s.startTime.split(":")[0]);
                return sessionHour === hour;
              });

              return (
                <div
                  key={`${day.toISOString()}-${hour}`}
                  className="relative min-h-[60px] bg-background p-1"
                >
                  {daySchedules.map((schedule) => (
                    <div
                      key={schedule.id}
                      className={`w-full rounded border p-2 text-left text-xs ${getScheduleColor()}`}
                    >
                      <div className="font-medium leading-relaxed">
                        {schedule.service}
                      </div>
                      <div className="mt-1 text-xs opacity-80">
                        {schedule.startTime} - {schedule.endTime || "N/A"}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
    );
  }

  if (viewMode === "month") {
    return (
      <div>
        <div className="grid grid-cols-7 gap-px border border-border bg-border mb-px">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => (
            <div
              key={day}
              className="bg-background p-3 text-center text-xs font-medium text-muted-foreground"
            >
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-px border border-border bg-border">
          {monthDays.map(({ date, isCurrentMonth }, index) => {
            const daySchedules = getSchedulesForDate(date);
            const isToday = date.toDateString() === new Date().toDateString();

            return (
              <div
                key={index}
                className={`min-h-[120px] bg-background p-2 ${
                  !isCurrentMonth ? "opacity-40" : ""
                } ${daySchedules.length > 0 ? "ring-2 ring-blue-200 dark:ring-blue-800 rounded-lg" : ""}`}
              >
                <div
                  className={`text-sm font-medium mb-2 ${
                    isToday
                      ? "bg-primary text-primary-foreground rounded-full w-6 h-6 flex items-center justify-center"
                      : "text-foreground"
                  }`}
                >
                  {date.getDate()}
                </div>

                {daySchedules.length > 0 ? (
                  <div className="space-y-1">
                    {daySchedules.map((schedule) => (
                      <div
                        key={schedule.id}
                        className="w-full rounded border border-blue-200 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-900/10 p-1 text-left text-xs hover:bg-blue-100 dark:hover:bg-blue-900/20 transition-colors cursor-pointer"
                      >
                        <div className="font-medium truncate text-[10px] text-blue-800 dark:text-blue-200">
                          {schedule.service}
                        </div>
                        <div className="text-[9px] text-blue-700 dark:text-blue-300 truncate">
                          {schedule.clientName}
                        </div>
                        <div className="text-[9px] text-blue-600 dark:text-blue-400">
                          {schedule.startTime}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
