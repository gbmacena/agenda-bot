"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { ErroLido } from "@/lib/erros";
import { cada, contar, diaComSemana } from "@/lib/texto";
import { Horario } from "@/types";
import { Campo } from "./Campo";
import { Acoes, Janela } from "./Janela";
import { conferirQuando, Quando } from "./Quando";
import { QuaisDatas } from "./QuaisDatas";
import { Recusado } from "./Recusado";
import { useEnvio } from "./useEnvio";

interface MudarHorarioProps {
  horario: Horario;
  onClose: () => void;
  onMudado: () => void;
}

export function MudarHorario({
  horario: h,
  onClose,
  onMudado,
}: MudarHorarioProps) {
  const { dados: servicos } = useDados(apiClient.getServicos);
  const [servicoId, setServicoId] = useState(h.servico.id);
  const [duracao, setDuracao] = useState(String(h.duracaoMin));
  const [lugar, setLugar] = useState({ dia: h.dia, hora: h.hora });
  // Suspenso é assunto só daquele dia
  const serie = h.status === "AGENDADO" ? h.serie : null;
  const [todas, setTodas] = useState(false);
  const [semanas, setSemanas] = useState(serie?.intervaloSemanas ?? 1);
  const [recusa, setRecusa] = useState<ErroLido | null>(null);
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  const mudar = async (mesmoAssim = false) => {
    const erros = conferirQuando(lugar);
    const duracaoMin = Number(duracao);
    if (!duracaoMin || duracaoMin % 5 || duracaoMin > 600)
      erros.duracaoMin = "De 5 a 600 minutos, de 5 em 5.";
    setCampos(erros);
    if (Object.keys(erros).length) return;

    setRecusa(null);
    const erro = await enviar(async () => {
      const dados = { ...lugar, servicoId, duracaoMin, mesmoAssim };
      if (serie && todas) {
        const nova = await apiClient.mudarSerie(serie.id, {
          ...dados,
          aPartirDe: serie.dia,
          intervaloSemanas: semanas,
        });
        const fora = nova.pulos.filter((p) => p.motivo !== "FERIADO").length;
        toast.success(
          fora
            ? `Mudado. ${contar(fora, "data ficou", "datas ficaram")} sem lugar.`
            : `${h.cliente.nome}: próximas datas mudadas.`,
        );
        return onMudado();
      }
      const mudado = await apiClient.mudarHorario(h.id, dados);
      toast.success(
        `${mudado.cliente.nome}: ${diaComSemana(mudado.dia)}, ${mudado.hora}.`,
      );
      onMudado();
    });
    if (erro?.status === 409) setRecusa(erro);
  };

  return (
    <Janela
      titulo={`Mudar ${h.cliente.nome}`}
      apoio={`Está em ${diaComSemana(h.dia)}, ${h.hora}.`}
      onClose={onClose}
    >
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          mudar();
        }}
      >
        {serie && <QuaisDatas todas={todas} onChange={setTodas} />}
        <Quando valor={lugar} erros={campos} onChange={setLugar} />
        <div className="formulario-dupla">
          <Campo rotulo="Serviço" erro={campos.servicoId}>
            {(l) => (
              <select
                {...l}
                value={servicoId}
                onChange={(e) => {
                  setServicoId(e.target.value);
                  const novo = servicos?.find((s) => s.id === e.target.value);
                  if (novo) setDuracao(String(novo.duracaoMin));
                }}
              >
                {!servicos && (
                  <option value={h.servico.id}>{h.servico.nome}</option>
                )}
                {servicos
                  ?.filter((s) => !s.arquivado || s.id === h.servico.id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nome}, {duracaoPorExtenso(s.duracaoMin)}
                    </option>
                  ))}
              </select>
            )}
          </Campo>
          <Campo rotulo="Duração (min)" erro={campos.duracaoMin}>
            {(l) => (
              <input
                {...l}
                type="number"
                inputMode="numeric"
                min={5}
                max={600}
                step={5}
                value={duracao}
                onChange={(e) => setDuracao(e.target.value)}
              />
            )}
          </Campo>
        </div>
        {serie && todas && (
          <Campo rotulo="Repetir">
            {(l) => (
              <select
                {...l}
                value={semanas}
                onChange={(e) => setSemanas(Number(e.target.value))}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {cada(n)[0].toUpperCase() + cada(n).slice(1)}
                  </option>
                ))}
              </select>
            )}
          </Campo>
        )}
        {recusa ? (
          <Recusado
            erro={recusa}
            acao="Mudar"
            onMesmoAssim={() => mudar(true)}
          />
        ) : (
          falha && (
            <p className="falha" role="alert">
              {falha}
            </p>
          )
        )}
        <Acoes
          enviando={enviando}
          parado="Mudar"
          andando="Mudando"
          onClose={onClose}
        />
      </form>
    </Janela>
  );
}
