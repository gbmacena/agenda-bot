import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

interface JanelaProps {
  titulo: string;
  /** Uma frase embaixo do título. */
  apoio?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}

/** Folha branca por cima da tela. No celular ocupa tudo. */
export function Janela({ titulo, apoio, onClose, children }: JanelaProps) {
  return (
    <Dialog open onOpenChange={(aberta) => !aberta && onClose()}>
      <DialogContent
        className="janela"
        showCloseButton={false}
        {...(!apoio && { "aria-describedby": undefined })}
      >
        <DialogTitle className="janela-titulo">{titulo}</DialogTitle>
        {apoio && (
          <DialogDescription className="janela-apoio">{apoio}</DialogDescription>
        )}
        {children}
      </DialogContent>
    </Dialog>
  );
}

interface AcoesProps {
  enviando: boolean;
  parado: string;
  andando: string;
  onClose: () => void;
  /** Sem ele, o botão envia o formulário. */
  onClick?: () => void;
  perigo?: boolean;
  desligado?: boolean;
}

/** O par de botões do fim da janela. Presos embaixo no celular. */
export function Acoes({
  enviando,
  parado,
  andando,
  onClose,
  onClick,
  perigo,
  desligado,
}: AcoesProps) {
  return (
    <div className="janela-acoes">
      <button type="button" className="ligacao" onClick={onClose}>
        Voltar
      </button>
      <button
        type={onClick ? "button" : "submit"}
        className="botao"
        data-perigo={perigo}
        disabled={desligado}
        aria-disabled={enviando}
        onClick={enviando ? (e) => e.preventDefault() : onClick}
      >
        <span aria-live="polite">{enviando ? andando : parado}</span>
      </button>
    </div>
  );
}
