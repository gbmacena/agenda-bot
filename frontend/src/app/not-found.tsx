import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import "./404.css";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return (
    <main className="perdida">
      <header>
        <Link href="/" aria-label="AgendaBot, página inicial">
          <Logo />
        </Link>
      </header>
      <div className="perdida-folha">
        <ol aria-hidden>
          {["4:02", "4:03", "4:04", "4:05", "4:06"].map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ol>
        <div className="perdida-balao">
          <b aria-hidden>4:04</b>
          <h1>Nada marcado neste endereço</h1>
          <p>A página mudou de lugar ou o link veio errado.</p>
        </div>
      </div>
      <div className="acoes">
        <Link href="/" className="botao">
          Ir para o início
        </Link>
        <Link href="/dashboard" className="ligacao">
          Abrir minha agenda
        </Link>
      </div>
    </main>
  );
}
