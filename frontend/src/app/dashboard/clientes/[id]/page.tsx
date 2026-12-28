import type { Metadata } from "next";
import { ClienteAberto } from "@/components/painel/ClienteAberto";

export const metadata: Metadata = { title: "Cliente" };

export default async function ClientePage({
  params,
}: PageProps<"/dashboard/clientes/[id]">) {
  const { id } = await params;
  return <ClienteAberto id={id} />;
}
