import type { Metadata } from "next";
import { Entrar } from "@/components/auth/entrar";
import { Moldura } from "@/components/auth/moldura";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre para ver e marcar os seus horários.",
};

export default function LoginPage() {
  return (
    <Moldura
      conversa={[
        {
          de: "voce",
          fala: "Oi, Paula! Separei sexta, 15/01, às 14:30 para você.",
          resumo: true,
        },
        { de: "cliente", fala: "Confirmei pelo link. Até sexta!" },
      ]}
      titulo="Entrar"
      apoio="Sua agenda está no painel."
      recado={<p>O cliente confirmou, a agenda já sabe.</p>}
    >
      <Entrar />
    </Moldura>
  );
}
