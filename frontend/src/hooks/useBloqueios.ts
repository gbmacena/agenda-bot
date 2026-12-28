import { useCallback } from "react";
import { apiClient } from "@/lib/api";
import { useDados } from "./useDados";

/** Os períodos em que não se atende, entre dois dias. */
export const useBloqueios = (de: string, ate: string) =>
  useDados(useCallback(() => apiClient.getBloqueios(de, ate), [de, ate]));
