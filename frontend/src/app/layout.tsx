import type { Metadata, Viewport } from "next";
import { M_PLUS_Rounded_1c } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { paleta, variaveis } from "@/lib/paleta";
import { Toaster } from "@/components/ui/sonner";

const redonda = M_PLUS_Rounded_1c({
  variable: "--fonte",
  subsets: ["latin"],
  weight: ["500", "700", "800", "900"],
});

const titulo = "AgendaBot: marque seus horários pelo WhatsApp";
const descricao =
  "Mande uma mensagem no WhatsApp, responda cinco perguntas e o horário entra na sua agenda.";

export const metadata: Metadata = {
  title: { default: titulo, template: "%s | AgendaBot" },
  description: descricao,
  openGraph: {
    title: titulo,
    description: descricao,
    siteName: "AgendaBot",
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: paleta.conversa };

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
