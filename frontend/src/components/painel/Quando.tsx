import { hojeEmSaoPaulo } from "@/lib/agora";
import { Campo } from "./Campo";

export interface DiaEHora {
  dia: string;
  hora: string;
}

interface QuandoProps {
  valor: DiaEHora;
  erros: Record<string, string>;
  onChange: (valor: DiaEHora) => void;
}

/** Dia e hora escolhidos à mão. */
export function Quando({ valor, erros, onChange }: QuandoProps) {
  return (
    <div className="formulario-dupla">
      <Campo rotulo="Dia" erro={erros.dia}>
        {(l) => (
          <input
            {...l}
            type="date"
            min={hojeEmSaoPaulo()}
            value={valor.dia}
            onChange={(e) => onChange({ ...valor, dia: e.target.value })}
          />
        )}
      </Campo>
      <Campo rotulo="Hora" erro={erros.hora}>
        {(l) => (
          <input
            {...l}
            type="time"
            step={300}
            value={valor.hora}
            onChange={(e) => onChange({ ...valor, hora: e.target.value })}
          />
        )}
      </Campo>
    </div>
  );
}

export function conferirQuando({ dia, hora }: DiaEHora) {
  const erros: Record<string, string> = {};
  if (!dia) erros.dia = "Escolha o dia.";
  if (!hora) erros.hora = "Escolha a hora.";
  return erros;
}
