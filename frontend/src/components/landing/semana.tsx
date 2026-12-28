"use client";

import { useState } from "react";
import { CalendarView } from "@/components/dashboard/CalendarView";
import {
  BLOQUEIO_EXEMPLO,
  HOJE_EXEMPLO,
  SEMANA_EXEMPLO,
  exemploDoDia,
} from "@/lib/exemplo";

const BLOQUEIOS = [BLOQUEIO_EXEMPLO];

/** A mesma grade do painel, com uma semana de exemplo. */
export function SemanaDeExemplo() {
  const [dia, setDia] = useState(HOJE_EXEMPLO);
  return (
    <CalendarView
      viewMode="week"
      currentDate={dia}
      today={HOJE_EXEMPLO}
      weekDays={SEMANA_EXEMPLO}
      monthDays={[]}
      onPickDate={setDia}
      getSchedulesForDate={exemploDoDia}
      bloqueios={BLOQUEIOS}
    />
  );
}
