import type { Metadata } from "next";
import { Painel } from "@/components/dashboard/Painel";
import "./painel.css";

export const metadata: Metadata = { title: "Painel" };

export default function DashboardPage() {
  return <Painel />;
}
