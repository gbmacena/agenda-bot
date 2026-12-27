import type { CSSProperties } from "react";

/**
 * Todas as cores da marca. Trocar aqui muda telas, logo e favicon.
 * A conversa é o fundo, a agenda é o papel, e o que foi enviado vira horário.
 */
export const paleta = {
  conversa: "#ff9f45",
  "sobre-conversa": "#06302a",
  "conversa-realce": "#ffbd7d",

  papel: "#ffffff",
  tinta: "#06302a",
  "tinta-suave": "#48645f",
  linha: "#f3d9bf",
  hoje: "#0b6b47",

  enviado: "#0b6b47",
  "sobre-enviado": "#ffffff",
  "enviado-forte": "#07553a",

  recebido: "#ffd9b0",
  "recebido-claro": "#ffe8d1",

  marcado: "#06302a",
  "sobre-marcado": "#ffffff",

  contraste: "#06302a",
  "sobre-contraste": "#ffffff",
  recusado: "#ff9f45",

  campo: "#a06a35",
  erro: "#a81c1c",
};

/** As mesmas cores como variáveis de CSS: `--conversa`, `--papel` e assim por diante. */
export const variaveis = Object.fromEntries(
  Object.entries(paleta).map(([nome, cor]) => [`--${nome}`, cor]),
) as CSSProperties;
