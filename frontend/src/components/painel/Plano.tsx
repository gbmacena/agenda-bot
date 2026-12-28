"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ScheduleDetails } from "@/components/dashboard/ScheduleDetails";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { diaComSemana, horaEmSaoPaulo } from "@/lib/texto";
import { Horario, PlanoAberto, Proposta, StatusProposta } from "@/types";
import { Enviar } from "./Enviar";
import { Buscando, Falhou } from "./Estado";
import { Reservar } from "./Reservar";

/** De quanto em quanto tempo a tela busca as respostas. */
const ATUALIZAR = 15_000;

/** Quem precisa do profissional vem primeiro. */
const ORDEM: StatusProposta[] = [
  "RECUSADA",
  "VENCIDA",
  "SEM_VAGA",
  "AGUARDANDO",
  "ACEITA",
  "RESOLVIDA",
];

const resolvida = (p: Proposta) =>
  p.status === "ACEITA" || p.status === "RESOLVIDA";

function situacao(p: Proposta) {
  const para = p.para && `${diaComSemana(p.para.dia)}, ${p.para.hora}`;
  switch (p.status) {
    case "ACEITA":
      return p.escolheuOutro ? `Escolheu outro: ${para}` : `Confirmou ${para}`;
    case "RECUSADA":
      return "Nenhum horário serviu";
    case "VENCIDA":
      return "O prazo passou sem resposta";
    case "SEM_VAGA":
      return "Sem novo horário";
    case "RESOLVIDA":
      return "Resolvido por você";
    default:
      return p.abertaEm
        ? `Mensagem aberta ${horaEmSaoPaulo(p.abertaEm)}`
        : "Mensagem ainda não aberta";
  }
}

export function Plano({ id }: { id: string }) {
  const buscar = useCallback(() => apiClient.getPlano(id), [id]);
  const { dados: plano, erro, recarregar, setDados } = useDados(buscar);
  const [reservando, setReservando] = useState<Proposta | null>(null);
  const [aberto, setAberto] = useState<Horario | null>(null);

  // As respostas chegam pelo link do cliente, sem ninguém tocar nesta tela
  useEffect(() => {
    const vez = () => document.visibilityState === "visible" && recarregar();
    const relogio = setInterval(vez, ATUALIZAR);
    document.addEventListener("visibilitychange", vez);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", vez);
    };
  }, [recarregar]);

  // Falha em uma atualização de fundo não tira da tela o que já se sabe
  if (!plano)
    return (
      <div className="tela-folha">
        {!erro ? (
          <Buscando oque="as respostas" />
        ) : erro.status === 404 ? (
          <div className="aviso">
            <h2>Esta página não existe</h2>
            <Link href="/dashboard" className="ligacao">
              Ver a agenda
            </Link>
          </div>
        ) : (
          <Falhou
            titulo="As respostas não carregaram"
            mensagem={erro.mensagem}
            onRetry={recarregar}
          />
        )}
      </div>
    );

  const inteiro = plano.de === "00:00" && plano.ate === "24:00";
  const prontas = plano.propostas.filter(resolvida).length;
  const total = plano.propostas.length;
  const lista = [...plano.propostas].sort(
    (a, b) => ORDEM.indexOf(a.status) - ORDEM.indexOf(b.status),
  );

  return (
    <>
      <div className="tela-topo">
        <div>
          <Link href="/dashboard" className="ligacao">
            Agenda
          </Link>
          <h1>
            Sem atender {diaComSemana(plano.dia)}
            {!inteiro && `, das ${plano.de} às ${plano.ate}`}
          </h1>
        </div>
      </div>
      <div className="tela-folha">
        <h2 aria-live="polite">
          {prontas === total
            ? total === 1
              ? "Resolvido"
              : `Os ${total} estão resolvidos`
            : `${prontas} de ${total} ${total === 1 ? "resolvido" : "resolvidos"}`}
        </h2>
        <ul className="pessoas plano">
          {lista.map((p) => (
            <li key={p.id} data-pronta={resolvida(p)}>
              <time>{p.de.hora}</time>
              <div>
                <strong>{p.cliente.nome}</strong>
                <span>
                  {p.servico.nome}, {duracaoPorExtenso(p.duracaoMin)}
                </span>
              </div>
              <div
                className="plano-para"
                data-falta={!resolvida(p) && p.status !== "AGUARDANDO"}
              >
                <strong>
                  {p.status === "AGUARDANDO"
                    ? `${diaComSemana(p.para!.dia)}, ${p.para!.hora}`
                    : situacao(p)}
                </strong>
                {p.status === "AGUARDANDO" && (
                  <>
                    <span>{situacao(p)}</span>
                    <span>Vale até {horaEmSaoPaulo(p.venceEm!)}</span>
                  </>
                )}
              </div>
              <Fazer
                p={p}
                onPlano={setDados}
                onReservar={() => setReservando(p)}
                onAbrir={async () => {
                  try {
                    setAberto(await apiClient.getHorario(p.horarioId));
                  } catch {
                    toast.error("Não consegui abrir. Tente de novo.");
                  }
                }}
              />
            </li>
          ))}
        </ul>
      </div>
      {reservando && (
        <Reservar
          proposta={reservando}
          onClose={() => setReservando(null)}
          onReservado={(novo) => {
            setDados(novo);
            setReservando(null);
            toast.success("Reservado. Falta enviar a mensagem.");
          }}
        />
      )}
      <ScheduleDetails
        schedule={aberto}
        hoje={false}
        onClose={() => setAberto(null)}
        onMudou={recarregar}
      />
    </>
  );
}

interface FazerProps {
  p: Proposta;
  onPlano: (plano: PlanoAberto) => void;
  onReservar: () => void;
  onAbrir: () => void;
}

/** Um botão por vez: o próximo passo daquela pessoa. */
function Fazer({ p, onPlano, onReservar, onAbrir }: FazerProps) {
  if (resolvida(p)) return null;
  if (!p.mensagem)
    return (
      <div className="pessoa-acoes">
        <button
          type="button"
          className="botao"
          aria-label={`Reservar outro horário para ${p.cliente.nome}`}
          onClick={onReservar}
        >
          Reservar outro
        </button>
        <button
          type="button"
          className="ligacao"
          aria-label={`Resolver à mão o horário de ${p.cliente.nome}`}
          onClick={onAbrir}
        >
          Mudar ou desmarcar
        </button>
      </div>
    );

  const link = `${window.location.origin}/remarcar/${p.mensagem.token}`;
  const abriu = () =>
    // A conversa já abriu. Se o registro falhar, só não aparece a hora
    apiClient.abriuMensagem(p.id).then(onPlano, () => {});
  return (
    <div className="pessoa-acoes">
      <Enviar
        telefone={p.cliente.telefone}
        nome={p.cliente.nome}
        mensagem={p.mensagem.texto.replace("{link}", link)}
        onAberta={abriu}
      />
      <button
        type="button"
        className="ligacao"
        aria-label={`Copiar o link de ${p.cliente.nome}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            toast.success("Link copiado.");
          } catch {
            toast.error("Não consegui copiar. Tente de novo.");
          }
        }}
      >
        Copiar link
      </button>
    </div>
  );
}
