import { Suspense } from "react";
import type { Metadata } from "next";
import { Chegada, Entrar } from "@/components/auth/entrar";
import { Moldura } from "@/components/auth/moldura";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre para ver no painel os horários marcados pelo WhatsApp.",
};

export default function LoginPage() {
  return (
    <Moldura
      conversa={[
        { de: "bot", fala: "Digite 1 para confirmar ou 2 para cancelar:" },
        { de: "voce", fala: "1" },
        { de: "bot", fala: "Agendamento criado com sucesso!", resumo: true },
      ]}
      titulo="Entrar"
      apoio="Seus horários estão no painel."
      recado={<p>Marcou na conversa, apareceu na agenda.</p>}
    >
      <Suspense>
        <Chegada />
      </Suspense>
      <Entrar />
    </Moldura>
  );
}
