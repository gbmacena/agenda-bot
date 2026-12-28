"use client";

import { useState } from "react";
import { toast } from "sonner";
import { fimDoCampo, fimNoCampo } from "@/lib/agenda";
import { hojeEmSaoPaulo } from "@/lib/agora";
import { apiClient } from "@/lib/api";
import { diaEscrito } from "@/lib/texto";
import { Expediente, Faixa, Horario } from "@/types";
import { Campo } from "./Campo";
import { useEnvio } from "./useEnvio";

const DIAS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
/** Segunda primeiro, como na grade da semana. */
const ORDEM = [1, 2, 3, 4, 5, 6, 0];

interface FormExpedienteProps {
  expediente: Expediente;
  onMudou: () => void;
}

export function FormExpediente({
  expediente: { atual, futura },
  onMudou,
}: FormExpedienteProps) {
  const hoje = hojeEmSaoPaulo();
  const [valeDesde, setValeDesde] = useState(hoje);
  const [semana, setSemana] = useState<Faixa[][]>(() =>
    DIAS.map((_, d) => atual.dias.find((x) => x.diaSemana === d)?.faixas ?? []),
  );
  const [ficaramFora, setFicaramFora] = useState<Horario[]>([]);
  const { enviando, falha, setFalha, enviar } = useEnvio();

  const trocar = (dia: number, faixas: Faixa[]) =>
    setSemana(semana.map((antes, d) => (d === dia ? faixas : antes)));

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (semana.flat().some((f) => !f.de || !f.ate || f.ate <= f.de))
      return setFalha("O fim de cada período vem depois do começo.");
    enviar(async () => {
      const { ficaramFora } = await apiClient.mudarExpediente(
        valeDesde,
        semana.flatMap((faixas, diaSemana) =>
          faixas.length ? [{ diaSemana, faixas }] : [],
        ),
      );
      toast.success("Expediente salvo.");
      setFicaramFora(ficaramFora);
      // Com aviso para ler, a tela não se refaz
      if (!ficaramFora.length) onMudou();
    });
  };

  return (
    <section>
      <h2>Expediente</h2>
      {futura && (
        <p>
          Já há uma mudança marcada para {diaEscrito(futura.valeDesde)}. Salvar
          de novo com uma data anterior troca essa mudança.
        </p>
      )}
      <form className="formulario" onSubmit={salvar} noValidate>
        <ul className="expediente">
          {ORDEM.map((d) => (
            <li key={d}>
              <label className="marcar">
                <input
                  type="checkbox"
                  checked={semana[d].length > 0}
                  onChange={(e) =>
                    trocar(
                      d,
                      e.target.checked ? [{ de: "08:00", ate: "18:00" }] : [],
                    )
                  }
                />
                <span>{DIAS[d]}</span>
              </label>
              <div className="expediente-faixas">
                {semana[d].length === 0 && <p>Folga</p>}
                {semana[d].map((f, i) => (
                  <div key={i}>
                    <input
                      type="time"
                      step={300}
                      aria-label={`${DIAS[d]}, começo do período ${i + 1}`}
                      value={f.de}
                      onChange={(e) =>
                        trocar(
                          d,
                          semana[d].map((x, j) =>
                            j === i ? { ...x, de: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <span>às</span>
                    <input
                      type="time"
                      step={300}
                      aria-label={`${DIAS[d]}, fim do período ${i + 1}`}
                      value={fimNoCampo(f.ate)}
                      onChange={(e) =>
                        trocar(
                          d,
                          semana[d].map((x, j) =>
                            j === i ? { ...x, ate: fimDoCampo(e.target.value) } : x,
                          ),
                        )
                      }
                    />
                    {i > 0 && (
                      <button
                        type="button"
                        className="ligacao"
                        aria-label={`Tirar o período ${i + 1} de ${DIAS[d]}`}
                        onClick={() =>
                          trocar(
                            d,
                            semana[d].filter((_, j) => j !== i),
                          )
                        }
                      >
                        Tirar
                      </button>
                    )}
                  </div>
                ))}
                {semana[d].length === 1 && (
                  <button
                    type="button"
                    className="ligacao"
                    aria-label={`Pausa no meio de ${DIAS[d]}`}
                    onClick={() => trocar(d, comPausa(semana[d][0]))}
                  >
                    Fazer uma pausa
                  </button>
                )}
              </div>
              {d === 1 && semana[1].length > 0 && (
                <button
                  type="button"
                  className="ligacao"
                  onClick={() =>
                    setSemana(
                      semana.map((faixas, outro) =>
                        outro >= 2 && outro <= 5 ? semana[1] : faixas,
                      ),
                    )
                  }
                >
                  Copiar até sexta
                </button>
              )}
            </li>
          ))}
        </ul>
        <Campo
          rotulo="Vale a partir de"
          dica="Os dias antes dessa data continuam como estavam."
        >
          {(l) => (
            <input
              {...l}
              type="date"
              min={hoje}
              value={valeDesde}
              onChange={(e) => setValeDesde(e.target.value)}
            />
          )}
        </Campo>
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        {ficaramFora.length > 0 && (
          <div className="aviso" role="status">
            <p>
              <strong>
                {ficaramFora.length === 1
                  ? "1 horário marcado ficou fora do expediente."
                  : `${ficaramFora.length} horários marcados ficaram fora do expediente.`}
              </strong>{" "}
              Continuam marcados. Mude na agenda se precisar.
            </p>
            <ul>
              {ficaramFora.slice(0, 5).map((h) => (
                <li key={h.id}>
                  {diaEscrito(h.dia)}, {h.hora}, {h.cliente.nome}
                </li>
              ))}
              {ficaramFora.length > 5 && <li>mais {ficaramFora.length - 5}</li>}
            </ul>
          </div>
        )}
        <button type="submit" className="botao" aria-disabled={enviando}>
          {enviando ? "Salvando" : "Salvar expediente"}
        </button>
      </form>
    </section>
  );
}

/** Uma hora de pausa ao meio-dia; se não couber, no meio do período. */
function comPausa({ de, ate }: Faixa): Faixa[] {
  if (de < "12:00" && ate > "13:00")
    return [
      { de, ate: "12:00" },
      { de: "13:00", ate },
    ];
  return [
    { de, ate },
    { de: "", ate: "" },
  ];
}
