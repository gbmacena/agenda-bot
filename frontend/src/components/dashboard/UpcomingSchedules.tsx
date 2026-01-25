import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, MapPin, User } from "lucide-react";
import { Schedule } from "@/types";

interface UpcomingSchedulesProps {
  schedules: Schedule[];
}

export function UpcomingSchedules({ schedules }: UpcomingSchedulesProps) {
  if (schedules.length === 0) {
    return null;
  }

  return (
    <div className="lg:col-span-1">
      <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">
        Próximos Agendamentos
      </h2>
      <div className="space-y-3">
        {schedules.map((schedule) => (
          <Card
            key={schedule.id}
            className="cursor-pointer transition-colors hover:bg-accent/50"
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-sm font-semibold">
                  {schedule.service}
                </CardTitle>
                <Badge className="text-xs bg-green-600 hover:bg-green-700 text-white border-transparent">
                  Confirmado
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <User className="h-3 w-3" />
                <span>{schedule.clientName}</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <MapPin className="h-3 w-3" />
                <span>
                  {new Date(schedule.date).toLocaleDateString("pt-BR", {
                    weekday: "short",
                    day: "2-digit",
                    month: "short",
                  })}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Clock className="h-3 w-3" />
                <span>
                  {schedule.startTime} - {schedule.endTime || "N/A"}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
