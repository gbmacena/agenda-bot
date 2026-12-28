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

const titulo = "AgendaBot: a agenda que acha outro horário para cada cliente";
const descricao =
  "Agenda para quem trabalha com hora marcada. Ela sugere o melhor horário, remarca o dia em que você não atende e deixa a mensagem pronta.";

const endereco = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
  // Base do link da imagem de compartilhamento. Na Vercel, o Next já descobre sozinho.
  metadataBase: endereco ? new URL(endereco) : undefined,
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
