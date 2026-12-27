import { Digitando } from "@/components/digitando";

interface EnviarProps {
  enviando: boolean;
  parado: string;
  andando: string;
}

/** Continua com o foco durante o envio; quem barra o segundo clique é o formulário. */
export function Enviar({ enviando, parado, andando }: EnviarProps) {
  return (
    <button type="submit" className="botao" aria-disabled={enviando}>
      <span aria-live="polite">
        {enviando ? andando : parado}
        {enviando && <Digitando />}
      </span>
    </button>
  );
}
