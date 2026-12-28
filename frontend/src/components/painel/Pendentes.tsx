import { Fragment } from "react";
import Link from "next/link";
import { contar, diaComSemana } from "@/lib/texto";
import { PlanoAberto, Serie } from "@/types";

interface PendentesProps {
  planos: PlanoAberto[];
  /** Clientes fixos com data que não coube. */
  fixos: Serie[];
}

/** O que ainda pede uma decisão, e apenas quando há algo. */
export function Pendentes({ planos, fixos }: PendentesProps) {
  const faltam = planos
    .flatMap((p) => p.propostas)
    .filter((p) => p.status !== "ACEITA" && p.status !== "RESOLVIDA").length;
  const datas = fixos
    .flatMap((s) => s.pulos)
    .filter((p) => p.motivo !== "FERIADO").length;
  const clientes = [...new Map(fixos.map((s) => [s.cliente.id, s.cliente])).values()];
  if (!faltam && !datas) return null;
  return (
    <div className="pendentes">
      {faltam > 0 && (
        <p>
          {contar(faltam, "cliente", "clientes")} ainda sem novo horário
          confirmado:{" "}
          {planos.map((p, i) => (
            <Fragment key={p.id}>
              {i > 0 && " e "}
              <Link href={`/dashboard/planos/${p.id}`}>
                {diaComSemana(p.dia)}
              </Link>
            </Fragment>
          ))}
        </p>
      )}
      {datas > 0 && (
        <p>
          {contar(datas, "data", "datas")} de cliente fixo sem horário:{" "}
          {clientes.map((c, i) => (
            <Fragment key={c.id}>
              {i > 0 && ", "}
              <Link href={`/dashboard/clientes/${c.id}`}>{c.nome}</Link>
            </Fragment>
          ))}
        </p>
      )}
    </div>
  );
}
