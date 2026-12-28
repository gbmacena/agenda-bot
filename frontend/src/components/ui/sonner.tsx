"use client"

import { useSyncExternalStore } from "react"
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

/** Abaixo desta largura o menu fica no pé da tela, como em painel.css. */
const MENU_NO_PE = "(max-width: 900px)"

const ouvir = (mudou: () => void) => {
  const tela = window.matchMedia(MENU_NO_PE)
  tela.addEventListener("change", mudou)
  return () => tela.removeEventListener("change", mudou)
}

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()
  const menuNoPe = useSyncExternalStore(
    ouvir,
    () => window.matchMedia(MENU_NO_PE).matches,
    () => false
  )

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      // Em cima, para não cobrir o menu nem os botões do fim da janela
      position={menuNoPe ? "top-center" : "bottom-right"}
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
