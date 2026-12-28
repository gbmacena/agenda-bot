import { Fragment } from "react";
import Link from "next/link";
import { diaComSemana } from "@/lib/texto";
import { PlanoAberto } from "@/types";

/** Uma linha só, e apenas quando falta alguém responder. */
export function Pendentes({ planos }: { planos: PlanoAberto[] }) {
  const faltam = planos
    .flatMap((p) => p.propostas)
    .filter((p) => p.status !== "ACEITA" && p.status !== "RESOLVIDA").length;
  if (!faltam) return null;
  return (
    <p className="pendentes">
      {faltam === 1
        ? "1 cliente ainda sem novo horário confirmado:"
        : `${faltam} clientes ainda sem novo horário confirmado:`}{" "}
      {planos.map((p, i) => (
        <Fragment key={p.id}>
          {i > 0 && " e "}
          <Link href={`/dashboard/planos/${p.id}`}>{diaComSemana(p.dia)}</Link>
        </Fragment>
      ))}
    </p>
  );
}
