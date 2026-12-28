import type { Metadata } from "next";
import { Clientes } from "@/components/painel/Clientes";

export const metadata: Metadata = { title: "Clientes" };

export default function ClientesPage() {
  return <Clientes />;
}
