"use client";

import { useState } from "react";
import { toast } from "sonner";
import { duracaoPorExtenso } from "@/lib/agenda";
import { hojeEmSaoPaulo } from "@/lib/agora";
import { apiClient } from "@/lib/api";
import { diaComSemana, repeticao } from "@/lib/texto";
import { Pulo, Serie } from "@/types";
import { Janela } from "./Janela";
import { useEnvio } from "./useEnvio";

const MOTIVO = {
  FERIADO: "feriado",
  BLOQUEIO: "você não atende",
  CONFLITO: "já tem outro cliente",
};

interface FixosProps {
  series: Serie[];
  onMudou: () => void;
  /** Abre a janela de marcar para repor a data. */
  onMarcar: () => void;
}

/** O que se repete para este cliente, e as datas que ficaram sem horário. */
export function Fixos({ series, onMudou, onMarcar }: FixosProps) {
  const [encerrando, setEncerrando] = useState<Serie | null>(null);
  const { enviando, enviar } = useEnvio();

  const resolver = (p: Pulo) =>
    enviar(async () => {
      await apiClient.resolverPulo(p.id);
      onMudou();
    }).then((e) => e && toast.error(e.mensagem));

  return (
    <>
      <h2>Cliente fixo</h2>
      {series.map((s) => (
        <div key={s.id} className="fixo">
          <strong>{repeticao(s)}</strong>
          <p>
            {s.servico.nome}, {duracaoPorExtenso(s.duracaoMin)}
          </p>
          {s.pulos.length > 0 && (
            <ul>
              {s.pulos.map((p) => (
                <li key={p.id}>
                  {diaComSemana(p.dia)}: {MOTIVO[p.motivo]}
                  {p.motivo !== "FERIADO" && (
                    <span className="acoes">
                      <button
                        type="button"
                        className="ligacao"
                        aria-label={`Marcar outro lugar para ${diaComSemana(p.dia)}`}
                        onClick={onMarcar}
                      >
                        Marcar outro
                      </button>
                      <button
                        type="button"
                        className="ligacao"
                        aria-label={`Tirar o aviso de ${diaComSemana(p.dia)}`}
                        aria-disabled={enviando}
                        onClick={() => resolver(p)}
                      >
                        Tirar aviso
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            className="ligacao"
            onClick={() => setEncerrando(s)}
          >
            Parar de repetir
          </button>
        </div>
      ))}
      {encerrando && (
        <Encerrar
          serie={encerrando}
          onClose={() => setEncerrando(null)}
          onEncerrada={() => {
            setEncerrando(null);
            onMudou();
          }}
        />
      )}
    </>
  );
}

interface EncerrarProps {
  serie: Serie;
  onClose: () => void;
  onEncerrada: () => void;
}

function Encerrar({ serie: s, onClose, onEncerrada }: EncerrarProps) {
  const { enviando, falha, enviar } = useEnvio();
  const encerrar = (quem: "CLIENTE" | "PROFISSIONAL") =>
    enviar(async () => {
      await apiClient.encerrarSerie(
        s.id,
        s.proximo?.serieDia ?? hojeEmSaoPaulo(),
        quem,
      );
      toast.success(`${s.cliente.nome} não repete mais.`);
      onEncerrada();
    });
  return (
    <Janela
      titulo="Parar de repetir"
      apoio={
        s.proximo
          ? `Desmarca ${diaComSemana(s.proximo.dia)}, ${s.proximo.hora}, e todas as próximas. O que você já mudou à mão continua marcado.`
          : "Nenhuma data nova será marcada."
      }
      onClose={onClose}
    >
      <div className="formulario">
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <strong id="quem-desmarcou">Quem desmarcou?</strong>
        <div
          className="janela-acoes"
          role="group"
          aria-labelledby="quem-desmarcou"
        >
          <button type="button" className="ligacao" onClick={onClose}>
            Voltar
          </button>
          <button
            type="button"
            className="botao"
            aria-disabled={enviando}
            onClick={() => encerrar("CLIENTE")}
          >
            O cliente
          </button>
          <button
            type="button"
            className="botao"
            aria-disabled={enviando}
            onClick={() => encerrar("PROFISSIONAL")}
          >
            Eu
          </button>
        </div>
      </div>
    </Janela>
  );
}
