import { useId } from "react";
import { diaComSemana } from "@/lib/texto";
import { Motivo, Opcao } from "@/types";

/** Por que este lugar. O ponto fraco vem com outra cor e no fim. */
export function Motivos({ motivos }: { motivos: Motivo[] }) {
  return motivos.map((m) => (
    <span key={m.codigo} className="motivo" data-contra={m.contra}>
      {m.texto}
    </span>
  ));
}

interface OpcoesProps {
  titulo: string;
  opcoes: Opcao[];
  /** null é o lugar escolhido à mão. */
  escolhida: Opcao | null;
  onEscolher: (opcao: Opcao | null) => void;
  aMao: string;
  /** O que dizer no lugar das opções: buscando, nenhuma, falta escolher. */
  aviso?: React.ReactNode;
}

export function Opcoes({
  titulo,
  opcoes,
  escolhida,
  onEscolher,
  aMao,
  aviso,
}: OpcoesProps) {
  const grupo = useId();
  return (
    <fieldset className="opcoes">
      <legend>{titulo}</legend>
      <div role="status">{aviso && <p className="campo-dica">{aviso}</p>}</div>
      {opcoes.map((o) => (
        <label key={`${o.dia} ${o.hora}`} className="opcao">
          <input
            type="radio"
            name={grupo}
            checked={escolhida === o}
            onChange={() => onEscolher(o)}
          />
          <span>
            <strong>
              {diaComSemana(o.dia)}, {o.hora}
            </strong>
            <Motivos motivos={o.motivos} />
          </span>
        </label>
      ))}
      <label className="opcao">
        <input
          type="radio"
          name={grupo}
          checked={!escolhida}
          onChange={() => onEscolher(null)}
          // Já vem marcado enquanto as opções não chegam, e aí o clique não dispara onChange
          onClick={() => onEscolher(null)}
        />
        <span>
          <strong>{aMao}</strong>
        </span>
      </label>
    </fieldset>
  );
}
