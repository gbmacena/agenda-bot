import { useCallback } from "react";
import { useDados } from "@/hooks";
import { apiClient } from "@/lib/api";
import { diaEscrito } from "@/lib/texto";
import { Mudanca } from "@/types";

const onde = (r: Mudanca["de"]) => (r ? `${diaEscrito(r.dia)}, ${r.hora}` : "");

function frase({ acao, autor, de, para }: Mudanca) {
  const cliente = autor === "CLIENTE";
  switch (acao) {
    case "CRIADO":
      return para ? `Marcado para ${onde(para)}` : "Marcado";
    case "MOVIDO":
      if (de?.dia === para?.dia && de?.hora === para?.hora)
        return `Mudou para ${para?.servico ?? "outro serviço"}`;
      return `${cliente ? "O cliente escolheu" : "Mudou"} de ${onde(de)} para ${onde(para)}`;
    case "CANCELADO":
      return cliente ? "O cliente desmarcou" : "Você desmarcou";
    case "FALTOU":
      return "Faltou";
    case "FALTA_DESFEITA":
      return "Falta desfeita";
    case "SUSPENSO":
      return "Você bloqueou o período";
    default:
      return "Veio da agenda antiga";
  }
}

/** O que mudou neste horário, do mais novo ao mais antigo. */
export function Historico({ id }: { id: string }) {
  const buscar = useCallback(() => apiClient.getHorario(id), [id]);
  const { dados, erro } = useDados(buscar);
  if (erro) return <p role="alert">{erro.mensagem}</p>;
  if (!dados) return <p role="status">Buscando</p>;
  return (
    <ol className="ficha-historico">
      {dados.historico.map((m, i) => (
        <li key={i}>
          {frase(m)}
          <time dateTime={m.em}>
            {new Date(m.em).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </time>
        </li>
      ))}
    </ol>
  );
}
