import type { Metadata } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { variaveis } from "@/lib/paleta";
import { Toaster } from "@/components/ui/sonner";

const redonda = M_PLUS_Rounded_1c({
  variable: "--fonte",
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "AgendaBot: marque seus horários pelo WhatsApp",
  description:
    "Mande uma mensagem no WhatsApp, responda cinco perguntas e o horário entra na sua agenda.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className={redonda.variable} style={variaveis}>
      <body className="antialiased">
        <AuthProvider>
          {children}
          <Toaster theme="light" />
        </AuthProvider>
      </body>
    </html>
  );
}
