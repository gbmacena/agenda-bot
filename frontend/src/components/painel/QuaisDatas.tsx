import { useId } from "react";

interface QuaisDatasProps {
  todas: boolean;
  onChange: (todas: boolean) => void;
}

/** A pergunta de quem mexe em um horário que se repete. */
export function QuaisDatas({ todas, onChange }: QuaisDatasProps) {
  const grupo = useId();
  return (
    <fieldset className="opcoes">
      <legend>Quais datas?</legend>
      {[false, true].map((valor) => (
        <label key={String(valor)} className="opcao">
          <input
            type="radio"
            name={grupo}
            checked={todas === valor}
            onChange={() => onChange(valor)}
          />
          <strong>{valor ? "Esta e todas as próximas" : "Só esta"}</strong>
        </label>
      ))}
    </fieldset>
  );
}
