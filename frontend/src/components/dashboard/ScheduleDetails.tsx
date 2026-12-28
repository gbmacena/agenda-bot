import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Historico } from "@/components/painel/Historico";
import { MudarHorario } from "@/components/painel/MudarHorario";
import { QuaisDatas } from "@/components/painel/QuaisDatas";
import { VagaAberta } from "@/components/painel/VagaAberta";
import { useEnvio } from "@/components/painel/useEnvio";
import { Horario } from "@/types";
import { apiClient } from "@/lib/api";
import {
  comoData,
  diaPorExtenso,
  duracaoPorExtenso,
  hora,
  intervalo,
  minutos,
  SITUACAO,
} from "@/lib/agenda";
import { agoraEmSaoPaulo } from "@/lib/agora";
import { cada } from "@/lib/texto";

interface ScheduleDetailsProps {
  schedule: Horario | null;
  hoje: boolean;
  /** Balão que abriu os detalhes: recebe o foco de volta ao fechar. */
  voltarPara?: HTMLElement;
  onClose: () => void;
  /** Depois de mudar algo. Sem ele, como na página inicial, só mostra. */
  onMudou?: () => void;
}

/** O balão da grade em tamanho grande, com nome e serviço inteiros. */
export function ScheduleDetails({
  schedule: s,
  hoje,
  voltarPara,
  onClose,
  onMudou,
}: ScheduleDetailsProps) {
  const [passo, setPasso] = useState<"ver" | "desmarcar" | "mudar" | "vaga">("ver");
  const [todas, setTodas] = useState(false);
  const [historico, setHistorico] = useState(false);
  const { enviando, falha, enviar } = useEnvio();
  if (!s) return null;

  const fechar = () => {
    setPasso("ver");
    setHistorico(false);
    setTodas(false);
    onClose();
  };
  const terminar = () => {
    fechar();
    onMudou?.();
  };

  if (passo === "mudar")
    return (
      <MudarHorario
        horario={s}
        onClose={() => setPasso("ver")}
        onMudado={terminar}
      />
    );

  if (passo === "vaga")
    return <VagaAberta horario={s} onClose={fechar} onMovido={terminar} />;

  const { duracao, fim } = intervalo(s);
  const agora = agoraEmSaoPaulo();
  const comecou =
    comoData(s.dia).getTime() + minutos(s.hora) * 60_000 <= agora.getTime();
  const agendado = s.status === "AGENDADO";
  const mexe = !!onMudou && (s.status === "SUSPENSO" || (agendado && !comecou));

  const fazer = (
    acao: () => Promise<unknown>,
    feito: string,
    depois = terminar,
  ) =>
    enviar(async () => {
      await acao();
      toast.success(feito);
      depois();
    });
  const vagou = () => {
    onMudou?.();
    setPasso("vaga");
  };

  return (
    <Dialog open onOpenChange={(aberto) => !aberto && fechar()}>
      <DialogContent
        className="ficha"
        data-hoje={hoje && agendado}
        data-status={s.status}
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          voltarPara?.focus();
        }}
      >
        <p className="ficha-hora">{s.hora}</p>
        <DialogTitle className="ficha-nome">{s.cliente.nome}</DialogTitle>
        <DialogDescription className="ficha-servico">
          {s.servico.nome}
        </DialogDescription>
        <p>
          <span className="ficha-dia">{diaPorExtenso(comoData(s.dia))}</span>
          Até {hora(fim)}, {duracaoPorExtenso(duracao)}
          {!agendado && (
            <strong className="ficha-situacao">{SITUACAO[s.status]}</strong>
          )}
          {s.serie && (
            <span className="ficha-dia">
              Repete {cada(s.serie.intervaloSemanas)}
            </span>
          )}
        </p>
        {s.conflitoAntigo && mexe && (
          <p className="ficha-conflito">
            Cruza com outro horário. Mude um dos dois.
          </p>
        )}
        {falha && (
          <p className="ficha-conflito" role="alert">
            {falha}
          </p>
        )}

        {onMudou && s.planoId && (
          <p>
            <Link href={`/dashboard/planos/${s.planoId}`} className="ligacao">
              Ver as respostas dos clientes
            </Link>
          </p>
        )}

        {passo === "desmarcar" ? (
          <div className="ficha-pergunta">
            {s.serie && agendado && (
              <QuaisDatas todas={todas} onChange={setTodas} />
            )}
            <strong>Quem desmarcou?</strong>
            <div className="ficha-acoes">
              {(["CLIENTE", "PROFISSIONAL"] as const).map((quem) => (
                <button
                  key={quem}
                  type="button"
                  className="ficha-botao"
                  aria-disabled={enviando}
                  onClick={() =>
                    fazer(
                      () =>
                        s.serie && todas
                          ? apiClient.encerrarSerie(s.serie.id, s.serie.dia, quem)
                          : apiClient.desmarcar(s.id, quem),
                      s.serie && todas
                        ? `${s.cliente.nome} não repete mais.`
                        : `Horário de ${s.cliente.nome} desmarcado.`,
                      // Suspenso está em período bloqueado: não abre vaga
                      agendado ? vagou : terminar,
                    )
                  }
                >
                  {quem === "CLIENTE" ? "O cliente" : "Eu"}
                </button>
              ))}
              <button
                type="button"
                className="ligacao"
                onClick={() => setPasso("ver")}
              >
                Voltar
              </button>
            </div>
          </div>
        ) : (
          <div className="ficha-acoes">
            {mexe && (
              <>
                <button
                  type="button"
                  className="ficha-botao"
                  onClick={() => setPasso("mudar")}
                >
                  Mudar
                </button>
                <button
                  type="button"
                  className="ficha-botao"
                  onClick={() => setPasso("desmarcar")}
                >
                  Desmarcar
                </button>
              </>
            )}
            {onMudou && agendado && comecou && (
              <button
                type="button"
                className="ficha-botao"
                aria-disabled={enviando}
                onClick={() =>
                  fazer(() => apiClient.faltou(s.id), "Falta anotada.")
                }
              >
                Faltou
              </button>
            )}
            {onMudou && s.status === "FALTOU" && (
              <button
                type="button"
                className="ficha-botao"
                aria-disabled={enviando}
                onClick={() =>
                  fazer(() => apiClient.desfazerFalta(s.id), "Falta desfeita.")
                }
              >
                Desfazer falta
              </button>
            )}
            <DialogClose className={mexe ? "ligacao" : "ficha-botao"}>
              Fechar
            </DialogClose>
          </div>
        )}

        {onMudou &&
          passo === "ver" &&
          s.status !== "RESERVADO" &&
          (historico ? (
            <Historico id={s.id} />
          ) : (
            <button
              type="button"
              className="ligacao ficha-ver"
              onClick={() => setHistorico(true)}
            >
              Ver mudanças
            </button>
          ))}
      </DialogContent>
    </Dialog>
  );
}
