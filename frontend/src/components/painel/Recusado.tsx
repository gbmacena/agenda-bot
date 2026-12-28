import { ErroLido } from "@/lib/erros";
import { hora, intervalo } from "@/lib/agenda";
import { Horario } from "@/types";

/** Estes avisam, mas o profissional pode marcar assim mesmo. */
const CONTORNAVEIS = [
  "FORA_DO_EXPEDIENTE",
  "BLOQUEADO",
  "FERIADO",
  "LUGAR_DE_FIXO",
];

interface RecusadoProps {
  erro: ErroLido;
  /** Repete o envio passando por cima do aviso. Sem ele, o aviso não tem saída. */
  onMesmoAssim?: () => void;
  acao: string;
}

/** Por que não deu para usar o lugar escolhido, e a saída quando existe uma. */
export function Recusado({ erro, onMesmoAssim, acao }: RecusadoProps) {
  const outro = erro.dados?.ocupadoPor as Horario | undefined;
  return (
    <div className="recusado" role="alert">
      <p>
        {outro
          ? `${outro.cliente.nome} já está nesse lugar, das ${outro.hora} às ${hora(intervalo(outro).fim)}.`
          : erro.mensagem}
      </p>
      {onMesmoAssim && CONTORNAVEIS.includes(erro.motivo ?? "") && (
        <button type="button" className="ligacao" onClick={onMesmoAssim}>
          {acao} mesmo assim
        </button>
      )}
    </div>
  );
}
