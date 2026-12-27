import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Schedule } from "@/types";
import {
  cancelado,
  dataDoAtendimento,
  diaPorExtenso,
  duracaoPorExtenso,
  hora,
  intervalo,
} from "@/lib/agenda";

interface ScheduleDetailsProps {
  schedule: Schedule | null;
  hoje: boolean;
  /** Balão que abriu os detalhes: recebe o foco de volta ao fechar. */
  voltarPara?: HTMLElement;
  onClose: () => void;
}

/** O balão da grade em tamanho grande, com nome e serviço inteiros. */
export function ScheduleDetails({
  schedule: s,
  hoje,
  voltarPara,
  onClose,
}: ScheduleDetailsProps) {
  if (!s) return null;
  const { duracao, fim } = intervalo(s);
  return (
    <Dialog open onOpenChange={(aberto) => !aberto && onClose()}>
      <DialogContent
        className="ficha"
        data-hoje={hoje}
        data-cancelado={cancelado(s)}
        showCloseButton={false}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          voltarPara?.focus();
        }}
      >
        <p className="ficha-hora">{s.startTime}</p>
        <DialogTitle className="ficha-nome">{s.clientName}</DialogTitle>
        <DialogDescription className="ficha-servico">
          {s.service || "Serviço não informado"}
        </DialogDescription>
        <p>
          {s.date && (
            <span className="ficha-dia">
              {diaPorExtenso(dataDoAtendimento(s))}
            </span>
          )}
          Até {hora(fim)}, {duracaoPorExtenso(duracao)}
          {cancelado(s) && <strong>Cancelado</strong>}
        </p>
        <DialogClose className="ficha-fechar">Fechar</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
