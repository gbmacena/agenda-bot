import type { Metadata } from "next";
import { CriarConta } from "@/components/auth/criar-conta";

export const metadata: Metadata = {
  title: "Criar conta",
  description:
    "Crie a conta, cadastre seus serviços e marque o primeiro horário.",
};

export default function RegisterPage() {
  return <CriarConta />;
}
