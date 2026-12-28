import Link from "next/link";
import { Logo } from "@/components/logo";

export interface Fala {
  de: "cliente" | "voce";
  fala: string;
  /** A única que aparece no celular. */
  resumo?: boolean;
}

interface MolduraProps {
  /** Trecho de conversa entre o profissional e um cliente. */
  conversa: Fala[];
  titulo: string;
  apoio: string;
  recado: React.ReactNode;
  children: React.ReactNode;
}

/** A conversa à esquerda termina no balão que dá título ao formulário. */
export function Moldura({
  conversa,
  titulo,
  apoio,
  recado,
  children,
}: MolduraProps) {
  return (
    <main className="acesso">
      <header className="acesso-topo">
        <Link href="/" aria-label="AgendaBot, página inicial">
          <Logo />
        </Link>
      </header>
      <ul className="acesso-conversa" aria-label="Conversa de exemplo com um cliente">
        {conversa.map(({ de, fala, resumo }) => (
          <li key={fala} data-de={de} data-resumo={resumo}>
            {fala}
          </li>
        ))}
      </ul>
      <div className="acesso-titulo">
        <h1>{titulo}</h1>
        <p>{apoio}</p>
      </div>
      <div className="acesso-recado">{recado}</div>
      <div className="acesso-papel">{children}</div>
    </main>
  );
}
