import type { Metadata } from "next";
import { NaoVouAtender } from "@/components/painel/NaoVouAtender";

export const metadata: Metadata = { title: "Não vou atender" };

export default async function NaoVouAtenderPage({
  searchParams,
}: PageProps<"/dashboard/nao-vou-atender">) {
  const { dia } = await searchParams;
  return <NaoVouAtender dia={typeof dia === "string" ? dia : undefined} />;
}
