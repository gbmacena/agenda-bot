"use client";

import { useCallback, useState } from "react";
import { Digitando } from "@/components/digitando";
import { Logo } from "@/components/logo";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { lerErro } from "@/lib/erros";
import { diaComSemana, horaEmSaoPaulo, noWhatsapp } from "@/lib/texto";
import { ConviteAberto, LugarDoConvite } from "@/types";

const igual = (a: LugarDoConvite, b: LugarDoConvite) =>
  a.dia === b.dia && a.hora === b.hora;

const semana = (dia: string) => diaComSemana(dia).split(",")[0];

/** O que dizer quando não há mais nada para escolher. */
const FIM = {
  RECUSADA: {
    titulo: "Tudo bem, nenhum serviu",
    texto: (quem: string) => `${quem} já sabe e vai procurar outro horário.`,
  },
  VENCIDA: {
    titulo: "O prazo passou",
    texto: (quem: string) =>
      `A vaga voltou para a agenda. Combine outro horário com ${quem}.`,
  },
  SEM_VAGA: {
    titulo: "Essa vaga não está mais disponível",
    texto: (quem: string) => `Combine outro horário com ${quem}.`,
  },
  RESOLVIDA: {
    titulo: "Este horário já foi resolvido",
    texto: (quem: string) => `Se ficou alguma dúvida, fale com ${quem}.`,
  },
};

/** A página do cliente. Ninguém entra na conta: quem tem o link responde. */
export function Convite({ token }: { token: string }) {
  const {
    dados: convite,
    erro,
    recarregar,
    setDados,
  } = useDados(useCallback(() => apiClient.getConvite(token), [token]));

  const [respondeu, setRespondeu] = useState(false);

  return (
    <div className="convite">
      <header>
        <Logo />
      </header>
      <main>
        {convite ? (
          <Resposta
            // Mudou de estado: a escolha de antes não vale mais
            key={convite.estado}
            token={token}
            convite={convite}
            respondeu={respondeu}
            onConvite={(novo) => {
              setRespondeu(true);
              setDados(novo);
            }}
            onReler={recarregar}
          />
        ) : !erro ? (
          <p className="aviso" role="status">
            Buscando sua reserva <Digitando />
          </p>
        ) : erro.status === 404 ? (
          <div className="aviso">
            <h1>Este link não abre mais</h1>
            <p>
              Confira se ele veio inteiro. Se você recebeu outro depois, use o
              mais novo.
            </p>
          </div>
        ) : (
          <div className="aviso" role="alert">
            <h1>Não deu para abrir</h1>
            <p>{erro.mensagem}</p>
            <button type="button" className="botao" onClick={recarregar}>
              Tentar de novo
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

interface RespostaProps {
  token: string;
  convite: ConviteAberto;
  /** Já tocou em alguma resposta nesta visita. */
  respondeu: boolean;
  onConvite: (convite: ConviteAberto) => void;
  onReler: () => void;
}

function Resposta({
  token,
  convite: c,
  respondeu,
  onConvite,
  onReler,
}: RespostaProps) {
  const [tocada, setTocada] = useState<LugarDoConvite | null>(null);
  const [enviando, setEnviando] = useState<"aceite" | "recusa" | null>(null);
  const [falha, setFalha] = useState("");

  const conversar = c.whatsapp && (
    <a
      className="ligacao"
      href={noWhatsapp(c.whatsapp)}
      target="_blank"
      rel="noreferrer"
    >
      Falar com {c.quem} no WhatsApp
    </a>
  );

  if (c.estado === "ACEITA")
    return (
      <>
        <Titulo focar={respondeu}>Confirmado</Titulo>
        <Vaga lugar={c.lugar!} convite={c} />
        <p>
          {c.whatsapp
            ? `Para mudar, fale com ${c.quem}.`
            : `Para mudar, procure ${c.quem}.`}
        </p>
        {conversar}
      </>
    );
  if (c.estado !== "AGUARDANDO")
    return (
      <>
        <Titulo focar={respondeu}>{FIM[c.estado].titulo}</Titulo>
        <p>{FIM[c.estado].texto(c.quem)}</p>
        {conversar}
      </>
    );

  const reservada = c.lugar!;
  const escolhida = tocada ?? reservada;

  const responder = async (qual: "aceite" | "recusa") => {
    if (enviando) return;
    setEnviando(qual);
    setFalha("");
    try {
      onConvite(
        qual === "aceite"
          ? await apiClient.aceitarConvite(token, {
              dia: escolhida.dia,
              hora: escolhida.hora,
            })
          : await apiClient.recusarConvite(token),
      );
    } catch (e) {
      const { status, motivo, mensagem, dados } = lerErro(e);
      if (motivo === "VAGA_OCUPADA") {
        // A reserva continua de pé: volta para ela, com opções novas
        setTocada(null);
        onConvite({ ...c, opcoes: dados!.opcoes as LugarDoConvite[] });
        setFalha(`${mensagem} A vaga reservada continua sua.`);
      } else if (status === 409 || status === 404) {
        onReler();
      } else {
        setFalha(`Não consegui enviar sua resposta. ${mensagem}`);
      }
    } finally {
      setEnviando(null);
    }
  };

  return (
    <>
      <h1>
        {c.quem} não vai atender {diaComSemana(c.antes.dia)}, às {c.antes.hora}.
      </h1>
      <Vaga lugar={escolhida} convite={c} />
      <p>
        {igual(escolhida, reservada)
          ? `Reservado para você até ${horaEmSaoPaulo(c.venceEm!)}.`
          : "Esta vaga só fica sua depois de confirmar."}
      </p>
      {falha && (
        <p className="convite-falha" role="alert">
          {falha}
        </p>
      )}
      <button
        type="button"
        className="botao"
        aria-disabled={!!enviando}
        onClick={() => responder("aceite")}
      >
        <span aria-live="polite">
          {enviando === "aceite"
            ? "Confirmando"
            : `Confirmar ${semana(escolhida.dia)}, ${escolhida.hora}`}
        </span>
      </button>
      {c.opcoes.length > 0 && (
        <fieldset className="convite-outras">
          <legend>Prefere outro?</legend>
          {[reservada, ...c.opcoes].map((o) => (
            <label key={`${o.dia} ${o.hora}`}>
              <input
                type="radio"
                name="vaga"
                className="sr-only"
                checked={igual(o, escolhida)}
                onChange={() => setTocada(o)}
              />
              <span>{diaComSemana(o.dia)}</span>
              <b>{o.hora}</b>
            </label>
          ))}
        </fieldset>
      )}
      <div className="convite-fim">
        <button
          type="button"
          className="ligacao"
          aria-disabled={!!enviando}
          onClick={() => responder("recusa")}
        >
          {enviando === "recusa" ? "Enviando" : "Nenhum serve"}
        </button>
        {conversar}
      </div>
    </>
  );
}

/** O botão tocado some com a resposta: o foco vai para o resultado. */
function Titulo({ focar, children }: { focar: boolean; children: string }) {
  return (
    <h1 tabIndex={-1} ref={(h1) => (focar ? h1?.focus() : undefined)}>
      {children}
    </h1>
  );
}

interface VagaProps {
  lugar: LugarDoConvite;
  convite: ConviteAberto;
}

function Vaga({ lugar, convite: c }: VagaProps) {
  return (
    <div className="convite-vaga" aria-live="polite">
      <p>{diaComSemana(lugar.dia)}</p>
      <strong>{lugar.hora}</strong>
      <p>
        {c.servico}, {duracaoPorExtenso(c.duracaoMin)}
      </p>
    </div>
  );
}
