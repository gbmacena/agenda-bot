import React from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ViewMode } from "@/types";

interface DateNavigatorProps {
  viewMode: ViewMode;
  currentDate: Date;
  onNavigate: (direction: "prev" | "next") => void;
  onGoToToday: () => void;
  onViewModeChange: (mode: ViewMode) => void;
}

export function DateNavigator({
  viewMode,
  currentDate,
  onNavigate,
  onGoToToday,
  onViewModeChange,
}: DateNavigatorProps) {
  const getTitle = () => {
    if (viewMode === "day") {
      return currentDate.toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
    return currentDate.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  };

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {getTitle()}
        </h2>
        <div className="flex rounded-lg border border-border bg-background">
          {(["day", "week", "month"] as ViewMode[]).map((mode) => (
            <Button
              key={mode}
              variant={viewMode === mode ? "default" : "ghost"}
              size="sm"
              onClick={() => onViewModeChange(mode)}
              className="rounded-none first:rounded-l-lg last:rounded-r-lg"
            >
              {mode === "day" ? "Dia" : mode === "week" ? "Semana" : "Mês"}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onNavigate("prev")}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={onGoToToday}>
          Hoje
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={() => onNavigate("next")}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
