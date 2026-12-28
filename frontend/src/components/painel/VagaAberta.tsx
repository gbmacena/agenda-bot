"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useDados } from "@/hooks";
import { hora as emHora, intervalo } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { diaComSemana } from "@/lib/texto";
import { Candidato, Horario } from "@/types";
import { Enviar } from "./Enviar";
import { Buscando, Falhou } from "./Estado";
import { Janela } from "./Janela";
import { Motivos } from "./Opcoes";
import { useEnvio } from "./useEnvio";

interface VagaAbertaProps {
  /** O horário que acabou de ser desmarcado. */
  horario: Horario;
  onClose: () => void;
  onMovido: () => void;
}

/** Depois de desmarcar: quem poderia adiantar. Nada é enviado nem reservado. */
export function VagaAberta({ horario: h, onClose, onMovido }: VagaAbertaProps) {
  const [movendo, setMovendo] = useState("");
  const { falha, enviar } = useEnvio();
  const { dados, erro, recarregar } = useDados(
    useCallback(
      () =>
        apiClient.getAdiantamentos({
          dia: h.dia,
          de: h.hora,
          ate: emHora(intervalo(h).fim),
          menosCliente: h.cliente.id,
        }),
      [h],
    ),
  );

  const mover = (c: Candidato) => {
    setMovendo(c.horarioId);
    return enviar(async () => {
      await apiClient.mudarHorario(c.horarioId, c.para);
      toast.success(
        `${c.cliente.nome}: ${diaComSemana(c.para.dia)}, ${c.para.hora}.`,
      );
      onMovido();
    }).finally(() => setMovendo(""));
  };

  const vaga = dados?.vaga;
  return (
    <Janela
      titulo="Vaga aberta"
      apoio={
        vaga
          ? `${diaComSemana(vaga.dia)}, das ${vaga.de} às ${vaga.ate}.`
          : `${diaComSemana(h.dia)}, ${h.hora}.`
      }
      onClose={onClose}
    >
      {erro ? (
        <Falhou
          titulo="Não deu para ver quem caberia"
          mensagem={erro.mensagem}
          onRetry={recarregar}
        />
      ) : !dados ? (
        <Buscando oque="quem poderia adiantar" />
      ) : !vaga ? (
        <p className="janela-texto">Essa vaga já foi ocupada.</p>
      ) : dados.candidatos.length === 0 ? (
        <p className="janela-texto">
          Ninguém dos próximos 30 dias cabe nela. A vaga fica livre.
        </p>
      ) : (
        <>
          <h3 className="janela-subtitulo">Quem poderia adiantar</h3>
          <ul className="pessoas">
            {dados.candidatos.map((c) => (
              <li key={c.horarioId}>
                <div>
                  <strong>{c.cliente.nome}</strong>
                  <span className="pessoa-troca">
                    De {diaComSemana(c.de.dia)}, {c.de.hora}, para as{" "}
                    {c.para.hora}
                  </span>
                  <Motivos motivos={c.motivos} />
                </div>
                <div className="pessoa-acoes">
                  <Enviar
                    telefone={c.cliente.telefone}
                    mensagem={c.mensagem}
                    nome={c.cliente.nome}
                  />
                  <button
                    type="button"
                    className="ligacao"
                    aria-label={`Mover ${c.cliente.nome} para cá`}
                    aria-disabled={!!movendo}
                    onClick={() => mover(c)}
                  >
                    {movendo === c.horarioId ? "Movendo" : "Mover para cá"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {falha && (
        <p className="falha" role="alert">
          {falha}
        </p>
      )}
      <div className="janela-acoes">
        <button type="button" className="ligacao" onClick={onClose}>
          {dados?.candidatos.length ? "Deixar livre" : "Fechar"}
        </button>
      </div>
    </Janela>
  );
}
