import React from "react";
import { contar } from "@/lib/agenda";

interface StatisticsCardsProps {
  totalSchedules: number;
  todaysSchedules: number;
}

export function StatisticsCards({
  totalSchedules,
  todaysSchedules,
}: StatisticsCardsProps) {
  return (
    <p className="resumo">
      <strong>{contar(todaysSchedules)} hoje</strong>
      <span>{totalSchedules} na agenda toda</span>
    </p>
  );
}
