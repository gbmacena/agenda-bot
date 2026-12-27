import { BALAO, REGUA } from "@/components/logo";
import { paleta } from "@/lib/paleta";

export const size = { width: 40, height: 40 };
export const contentType = "image/svg+xml";

export default function Icon() {
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="${paleta.conversa}"/><g transform="translate(3.5 3.5) scale(.82)"><path d="${BALAO}" fill="${paleta.enviado}"/><path d="${REGUA}" stroke="${paleta["sobre-conversa"]}" stroke-width="4" stroke-linecap="round"/></g></svg>`,
    { headers: { "Content-Type": contentType } },
  );
}
