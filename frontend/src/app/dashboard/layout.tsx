"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Topo } from "@/components/painel/Topo";
import { Digitando } from "@/components/digitando";
import "./painel.css";
import "./telas.css";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      const token = localStorage.getItem("token");
      const storedUser = localStorage.getItem("user");

      if (!token || !storedUser) {
        router.push("/auth/login");
      }
    }
  }, [isLoading, router]);

  // Vale também para quem está sem login, enquanto a página de entrada abre
  if (isLoading || !user) {
    return (
      <p className="painel-espera" role="status">
        <span className="sr-only">Carregando</span>
        <Digitando />
      </p>
    );
  }

  return (
    <div className="painel">
      <Topo />
      <main className="painel-corpo">{children}</main>
    </div>
  );
}
