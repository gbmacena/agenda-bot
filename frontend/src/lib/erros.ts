import type { ApiResponse } from "@/types";

const SEM_RESPOSTA =
  "O servidor não respondeu. Confira sua internet e tente de novo.";
const FALHA_DO_SERVIDOR =
  "O servidor teve um problema. Espere um pouco e tente de novo.";

/** Lê o erro da API: a frase para mostrar e, quando houver, a de cada campo. */
export function lerErro(error: unknown) {
  const resposta = (
    error as { response?: { status: number; data?: Partial<ApiResponse> } }
  ).response;
  const status = resposta?.status;
  const erro = resposta?.data?.error;
  const campos: Record<string, string> = {};
  for (const d of erro?.details ?? []) {
    if (d.field && d.errors?.[0]) campos[d.field] = d.errors[0];
  }
  const mensagem = !status
    ? SEM_RESPOSTA
    : status >= 500 || !erro?.message
      ? FALHA_DO_SERVIDOR
      : erro.message;
  return {
    status,
    mensagem,
    campos,
    motivo: erro?.motivo,
    dados: erro?.dados,
  };
}

export type ErroLido = ReturnType<typeof lerErro>;
