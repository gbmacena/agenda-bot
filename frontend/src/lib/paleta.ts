import type { CSSProperties } from "react";

/**
 * Todas as cores da marca. Trocar aqui muda telas, logo e favicon.
 * A conversa é o fundo, a agenda é o papel, e o que foi enviado vira horário.
 */
export const paleta = {
  conversa: "#ffc2cf",
  "sobre-conversa": "#4a0a22",
  "conversa-realce": "#ffe3e9",

  papel: "#ffffff",
  tinta: "#4a0a22",
  "tinta-suave": "#84405a",
  linha: "#f3ccd5",
  hoje: "#0b6b47",

  enviado: "#0b6b47",
  "sobre-enviado": "#ffffff",
  "enviado-forte": "#07553a",

  recebido: "#ffc2cf",
  "recebido-claro": "#ffe3e9",

  marcado: "#4a0a22",
  "sobre-marcado": "#ffffff",

  contraste: "#4a0a22",
  "sobre-contraste": "#ffffff",
  recusado: "#ffc2cf",

  campo: "#b06a80",
  erro: "#b3152b",
};

/** As mesmas cores como variáveis de CSS: `--conversa`, `--papel` e assim por diante. */
export const variaveis = Object.fromEntries(
  Object.entries(paleta).map(([nome, cor]) => [`--${nome}`, cor]),
) as CSSProperties;
