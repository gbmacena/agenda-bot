import type { Metadata } from "next";
import { CriarConta } from "@/components/auth/criar-conta";

export const metadata: Metadata = {
  title: "Criar conta",
  description:
    "Cadastre o número do seu WhatsApp e marque horários conversando com o bot.",
};

export default function RegisterPage() {
  return <CriarConta />;
}
