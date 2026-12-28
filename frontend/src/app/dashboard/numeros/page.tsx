import type { Metadata } from "next";
import { Numeros } from "@/components/painel/Numeros";

export const metadata: Metadata = { title: "Números" };

export default function NumerosPage() {
  return <Numeros />;
}
