import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Horario } from "@/types";
import {
  cancelado,
  comoData,
  diaPorExtenso,
  duracaoPorExtenso,
  hora,
  intervalo,
} from "@/lib/agenda";

interface ScheduleDetailsProps {
  schedule: Horario | null;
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
        <p className="ficha-hora">{s.hora}</p>
        <DialogTitle className="ficha-nome">{s.cliente.nome}</DialogTitle>
        <DialogDescription className="ficha-servico">
          {s.servico.nome}
        </DialogDescription>
        <p>
          {s.dia && (
            <span className="ficha-dia">
              {diaPorExtenso(comoData(s.dia))}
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
