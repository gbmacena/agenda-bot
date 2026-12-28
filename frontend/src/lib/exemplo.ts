import { chaveDoDia } from "@/lib/agenda";
import { Bloqueio, Horario } from "@/types";

/** Semana de exemplo da página inicial: a quinta fechou, e as pessoas dela mudaram. */
export const HOJE_EXEMPLO = new Date(2027, 0, 13);
export const SEMANA_EXEMPLO = Array.from(
  { length: 7 },
  (_, i) => new Date(2027, 0, 11 + i),
);

export const BLOQUEIO_EXEMPLO: Bloqueio = {
  id: "quinta",
  dia: "2027-01-14",
  de: "00:00",
  ate: "24:00",
  motivo: null,
  planoId: null,
};

const linhas: [number, string, number, string, string][] = [
  [0, "08:30", 60, "Helena Moura", "Primeiro atendimento"],
  [0, "15:00", 90, "Marcos Araújo", "Visita técnica"],
  [1, "10:00", 120, "Oficina Dois Irmãos", "Reunião"],
  [1, "16:30", 60, "Rosa Nunes", "Retorno"],
  [2, "09:30", 60, "Otávio Reis", "Primeiro atendimento"],
  [2, "11:00", 45, "Renato Queiroz", "Retorno"],
  [2, "14:00", 60, "João Silva", "Visita técnica"],
  [2, "15:30", 90, "Condomínio Vila Aurora", "Visita técnica"],
  [4, "09:15", 75, "Igor Fontes", "Primeiro atendimento"],
  [4, "13:00", 45, "Débora Lins", "Retorno"],
  [4, "14:30", 60, "Paula Andrade", "Visita técnica"],
  [4, "15:45", 60, "Tainá Ribeiro", "Entrega"],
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
