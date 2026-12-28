import { Digitando } from "@/components/digitando";

export function Buscando({ oque }: { oque: string }) {
  return (
    <p className="aviso" role="status">
      Buscando {oque} <Digitando />
    </p>
  );
}

interface FalhouProps {
  titulo: string;
  mensagem: string;
  onRetry: () => void;
}

export function Falhou({ titulo, mensagem, onRetry }: FalhouProps) {
  return (
    <div className="aviso" role="alert">
      <h2>{titulo}</h2>
      <p>{mensagem}</p>
      <button type="button" className="botao" onClick={onRetry}>
        Tentar de novo
      </button>
    </div>
  );
}
