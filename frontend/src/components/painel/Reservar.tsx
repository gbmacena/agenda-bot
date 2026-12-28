"use client";

import { useCallback, useState } from "react";
import { useDados } from "@/hooks";
import { apiClient } from "@/lib/api";
import { ErroLido } from "@/lib/erros";
import { diaComSemana } from "@/lib/texto";
import { Opcao, PlanoAberto, Proposta } from "@/types";
import { Acoes, Janela } from "./Janela";
import { Opcoes } from "./Opcoes";
import { conferirQuando, Quando } from "./Quando";
import { Recusado } from "./Recusado";
import { useEnvio } from "./useEnvio";

interface ReservarProps {
  proposta: Proposta;
  onClose: () => void;
  onReservado: (plano: PlanoAberto) => void;
}

/** Depois da resposta: reserva outra vaga para a pessoa, com um link novo. */
export function Reservar({ proposta: p, onClose, onReservado }: ReservarProps) {
  const {
    dados: opcoes,
    erro,
    recarregar,
  } = useDados(useCallback(() => apiClient.getOpcoes(p.id), [p.id]));
  const [tocada, setTocada] = useState<Opcao | null>(null);
  const [aMao, setAMao] = useState(false);
  const [digitado, setDigitado] = useState({ dia: "", hora: "" });
  const [recusa, setRecusa] = useState<ErroLido | null>(null);
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();
  const escolhida = aMao ? null : (tocada ?? opcoes?.[0] ?? null);

  const reservar = async () => {
    const lugar = escolhida
      ? { dia: escolhida.dia, hora: escolhida.hora }
      : digitado;
    const erros = conferirQuando(lugar);
    setCampos(erros);
    if (Object.keys(erros).length) return;
    setRecusa(null);
    const erro = await enviar(async () =>
      onReservado(await apiClient.reservar(p.id, lugar)),
    );
    if (erro?.status !== 409) return;
    setRecusa(erro);
    setTocada(null);
    recarregar();
  };

  return (
    <Janela
      titulo={p.cliente.nome}
      apoio={`Estava em ${diaComSemana(p.de.dia)}, ${p.de.hora}.`}
      onClose={onClose}
    >
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          reservar();
        }}
      >
        <Opcoes
          titulo="Horários livres"
          opcoes={opcoes ?? []}
          escolhida={escolhida}
          onEscolher={(o) => {
            setTocada(o);
            setAMao(!o);
          }}
          aMao="Outro dia e hora"
          aviso={
            erro
              ? "Não deu para buscar os horários livres. Dá para escolher o dia e a hora."
              : !opcoes
                ? "Buscando"
                : !opcoes.length && "Nenhum espaço em que caiba."
          }
        />
        {!escolhida && (
          <Quando
            valor={digitado}
            erros={campos}
            onChange={(valor) => {
              setAMao(true);
              setDigitado(valor);
            }}
          />
        )}
        {recusa ? (
          <Recusado erro={recusa} acao="Reservar" />
        ) : (
          falha && (
            <p className="falha" role="alert">
              {falha}
            </p>
          )
        )}
        <Acoes
          enviando={enviando}
          parado="Reservar"
          andando="Reservando"
          onClose={onClose}
        />
      </form>
    </Janela>
  );
}
