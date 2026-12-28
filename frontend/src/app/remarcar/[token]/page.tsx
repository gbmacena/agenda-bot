import type { Metadata } from "next";
import { Convite } from "@/components/convite/Convite";
import "../remarcar.css";

const title = "Seu novo horário";
const description = "Confirme a vaga reservada para você ou escolha outra.";

// A prévia no WhatsApp mostra isto: nada de nome, dia ou hora
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: { title, description, locale: "pt_BR", type: "website" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function RemarcarPage({
  params,
}: PageProps<"/remarcar/[token]">) {
  const { token } = await params;
  return <Convite token={token} />;
}
