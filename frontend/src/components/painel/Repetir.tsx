"use client";

import { useState } from "react";
import { toast } from "sonner";
import { apiClient, type DadosDaSerie } from "@/lib/api";
import { cada, contar, diaComSemana, diaEscrito } from "@/lib/texto";
import { SimulacaoDaSerie } from "@/types";
import { Acoes, Janela } from "./Janela";
import { useEnvio } from "./useEnvio";

export interface Repeticao extends SimulacaoDaSerie {
  pedido: DadosDaSerie;
}

const PROBLEMA = {
  FERIADO: "Feriado",
  BLOQUEIO: "Você não atende nesse dia",
  CONFLITO: "Já tem outro cliente nessa hora",
};

interface RepetirProps {
  nome: string;
  repeticao: Repeticao;
  onClose: () => void;
  onMarcado: (marcado: { dia: string }) => void;
}

/** Antes de repetir: quais datas dão certo e o que fazer com as outras. */
export function Repetir({ nome, repeticao, onClose, onMarcado }: RepetirProps) {
  const { pedido, datas, foraDoExpediente } = repeticao;
  const [trocadas, setTrocadas] = useState<string[]>([]);
  const { enviando, falha, enviar } = useEnvio();

  const certas = datas.filter((d) => d.situacao === "OK");
  const problemas = datas.filter((d) => d.situacao !== "OK");
  const quantas = certas.length + trocadas.length;

  const marcar = () =>
    enviar(async () => {
      const serie = await apiClient.criarSerie({
        ...pedido,
        mesmoAssim: foraDoExpediente,
        escolhas: problemas
          .filter((d) => trocadas.includes(d.dia))
          .map((d) => ({ dia: d.dia, hora: d.alternativa! })),
      });
      toast.success(`${nome}: ${contar(quantas, "data marcada", "datas marcadas")}.`);
      onMarcado({ dia: serie.proximo?.dia ?? pedido.primeiroDia });
    });

  return (
    <Janela
      titulo={`Repetir ${cada(pedido.intervaloSemanas)}`}
      apoio={`${nome}, às ${pedido.hora}, a partir de ${diaComSemana(pedido.primeiroDia)}.`}
      onClose={onClose}
    >
      <div className="formulario repetir">
        {foraDoExpediente && (
          <p className="recusado">Esse horário fica fora do seu expediente.</p>
        )}
        <section>
          <h3 className="janela-subtitulo">
            {contar(certas.length, "data livre", "datas livres")} até{" "}
            {diaEscrito(datas[datas.length - 1].dia)}
          </h3>
          <p>{certas.map((d) => diaEscrito(d.dia)).join(", ")}</p>
          <p className="campo-dica">As seguintes entram sozinhas, com o tempo.</p>
        </section>
        {problemas.length > 0 && (
          <section>
            <h3 className="janela-subtitulo">
              {contar(problemas.length, "data não dá", "datas não dão")}
            </h3>
            <ul className="lista">
              {problemas.map((d) => (
                <li key={d.dia}>
                  <div>
                    <div>
                      <strong>{diaEscrito(d.dia)}</strong>
                      {d.situacao !== "OK" && (
                        <span>{PROBLEMA[d.situacao]}</span>
                      )}
                    </div>
                    {d.alternativa && (
                      <label className="marcar">
                        <input
                          type="checkbox"
                          checked={trocadas.includes(d.dia)}
                          onChange={(e) =>
                            setTrocadas((t) =>
                              e.target.checked
                                ? [...t, d.dia]
                                : t.filter((x) => x !== d.dia),
                            )
                          }
                        />
                        Marcar às {d.alternativa}
                      </label>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <Acoes
          enviando={enviando}
          parado={`Marcar ${contar(quantas, "data", "datas")}`}
          andando="Marcando"
          onClose={onClose}
          onClick={marcar}
          desligado={!quantas}
        />
      </div>
    </Janela>
  );
}
