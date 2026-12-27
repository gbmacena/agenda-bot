import React from "react";
import { Schedule } from "@/types";

interface UpcomingSchedulesProps {
  schedules: Schedule[];
}

export function UpcomingSchedules({ schedules }: UpcomingSchedulesProps) {
  if (schedules.length === 0) {
    return null;
  }

  return (
    <div className="proximos">
      <h2>A partir de hoje</h2>
      <ul>
        {schedules.map((s) => (
          <li key={s.id}>
            <time>{s.startTime}</time>
            <div>
              <strong>{s.clientName}</strong>
              <span>{s.service}</span>
              <span>
                {new Date(s.date).toLocaleDateString("pt-BR", {
                  weekday: "long",
                  day: "numeric",
                  month: "short",
                })}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
