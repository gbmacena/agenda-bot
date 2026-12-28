import { toast } from "sonner";
import { noWhatsapp } from "@/lib/texto";

interface EnviarProps {
  telefone: string | null;
  mensagem: string;
  nome: string;
  onAberta?: () => void;
}

/** Abre a conversa com a mensagem escrita. Sem telefone, copia. Quem envia é a pessoa. */
export function Enviar({ telefone, mensagem, nome, onAberta }: EnviarProps) {
  if (telefone)
    return (
      <a
        className="botao"
        href={noWhatsapp(telefone, mensagem)}
        target="_blank"
        rel="noreferrer"
        aria-label={`Abrir a conversa com ${nome} no WhatsApp`}
        onClick={onAberta}
      >
        Abrir no WhatsApp
      </a>
    );
  return (
    <button
      type="button"
      className="botao"
      aria-label={`Copiar a mensagem para ${nome}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(mensagem);
          toast.success("Mensagem copiada.");
          onAberta?.();
        } catch {
          toast.error("Não consegui copiar. Tente de novo.");
        }
      }}
    >
      Copiar mensagem
    </button>
  );
}
