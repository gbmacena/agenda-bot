import type { Metadata } from "next";
import { Plano } from "@/components/painel/Plano";

export const metadata: Metadata = { title: "Respostas" };

export default async function PlanoPage({
  params,
}: PageProps<"/dashboard/planos/[id]">) {
  const { id } = await params;
  return <Plano id={id} />;
}
