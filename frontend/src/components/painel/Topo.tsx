"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarDays,
  ChartNoAxesColumn,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/logo";
import { useAuth } from "@/lib/auth";

const TELAS = [
  { rota: "/dashboard", nome: "Agenda", Icone: CalendarDays },
  { rota: "/dashboard/clientes", nome: "Clientes", Icone: UsersRound },
  { rota: "/dashboard/numeros", nome: "Números", Icone: ChartNoAxesColumn },
  { rota: "/dashboard/ajustes", nome: "Ajustes", Icone: SlidersHorizontal },
];

export function Topo() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const caminho = usePathname();
  // Os planos fazem parte da agenda
  const atual =
    TELAS.slice(1).find((t) => caminho.startsWith(t.rota)) ?? TELAS[0];

  const sair = () => {
    logout();
    toast.success("Você saiu da sua conta.");
    router.push("/");
  };

  return (
    <header className="painel-topo">
      <Link href="/" aria-label="AgendaBot, página inicial">
        <Logo />
      </Link>
      <nav className="painel-menu" aria-label="Telas">
        {TELAS.map(({ rota, nome, Icone }) => (
          <Link
            key={rota}
            href={rota}
            aria-current={rota === atual.rota ? "page" : undefined}
          >
            <Icone aria-hidden size={22} />
            {nome}
          </Link>
        ))}
      </nav>
      <span className="painel-dono">{user?.name}</span>
      <button type="button" className="painel-sair" onClick={sair}>
        Sair
      </button>
    </header>
  );
}
