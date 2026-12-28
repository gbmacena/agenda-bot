import { useId } from "react";

interface CampoProps {
  rotulo: string;
  erro?: string;
  dica?: React.ReactNode;
  /** Recebe o que liga o controle ao rótulo, à dica e ao erro. */
  children: (ligacoes: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => React.ReactNode;
}

/** Rótulo em cima, controle no meio, dica ou erro embaixo. */
export function Campo({ rotulo, erro, dica, children }: CampoProps) {
  const id = useId();
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      {children({
        id,
        "aria-invalid": !!erro,
        "aria-describedby": erro || dica ? `${id}-nota` : undefined,
      })}
      {(erro || dica) && (
        <p id={`${id}-nota`} className={erro ? "falha" : "campo-dica"}>
          {erro || dica}
        </p>
      )}
    </div>
  );
}
