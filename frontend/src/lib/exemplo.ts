import { chaveDoDia } from "@/lib/agenda";
import { Horario } from "@/types";

/** Semana de exemplo mostrada na página inicial. */
export const HOJE_EXEMPLO = new Date(2026, 11, 9);
export const SEMANA_EXEMPLO = Array.from(
  { length: 7 },
  (_, i) => new Date(2026, 11, 7 + i),
);

const linhas: [number, string, number, string, string][] = [
  [0, "08:30", 60, "Renato Queiroz", "Primeiro atendimento"],
  [0, "15:00", 90, "Marcos Araújo", "Visita técnica"],
  [1, "10:00", 120, "Oficina Dois Irmãos", "Reunião"],
  [1, "16:30", 60, "Helena Moura", "Retorno"],
  [2, "09:30", 60, "Débora Lins", "Primeiro atendimento"],
  [2, "11:00", 45, "Paula Andrade", "Retorno"],
  [2, "14:30", 60, "João Silva", "Visita técnica"],
  [3, "10:00", 60, "Tainá Ribeiro", "Orçamento"],
  [3, "13:30", 120, "Condomínio Vila Aurora", "Visita técnica"],
  [4, "09:15", 75, "Igor Fontes", "Primeiro atendimento"],
  [4, "14:00", 60, "Lívia Sampaio", "Entrega"],
  [5, "09:00", 120, "Joana Prado", "Visita técnica"],
];

export function exemploDoDia(dia: Date): Horario[] {
  const i = SEMANA_EXEMPLO.findIndex(
    (d) => d.toDateString() === dia.toDateString(),
  );
  return linhas
    .filter(([d]) => d === i)
    .map(([d, hora, duracaoMin, nome, servico]) => ({
      id: `${d}-${hora}`,
      dia: chaveDoDia(dia),
      hora,
      duracaoMin,
      status: "AGENDADO",
      precoCentavos: null,
      conflitoAntigo: false,
      planoId: null,
      serie: null,
      cliente: { id: nome, nome, telefone: null },
      servico: { id: servico, nome: servico },
    }));
}
