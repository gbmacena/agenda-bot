"use client";

import Link from "next/link";
import { toast } from "sonner";
import { apiClient } from "@/lib/api";
import { diaComSemana } from "@/lib/texto";
import { Bloqueio } from "@/types";
import { Acoes, Janela } from "./Janela";
import { useEnvio } from "./useEnvio";

interface BloqueioAbertoProps {
  bloqueio: Bloqueio;
  onClose: () => void;
  onDesfeito: () => void;
}

export function BloqueioAberto({
  bloqueio: b,
  onClose,
  onDesfeito,
}: BloqueioAbertoProps) {
  const { enviando, falha, enviar } = useEnvio();
  const inteiro = b.de === "00:00" && b.ate === "24:00";
  return (
    <Janela
      titulo="Você não atende"
      apoio={`${diaComSemana(b.dia)}${inteiro ? ", o dia todo" : `, das ${b.de} às ${b.ate}`}.`}
      onClose={onClose}
    >
      <div className="formulario">
        {b.planoId && (
          <p>
            <Link href={`/dashboard/planos/${b.planoId}`} className="ligacao">
              Ver as respostas dos clientes
            </Link>
          </p>
        )}
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <Acoes
          enviando={enviando}
          parado="Voltar a atender"
          andando="Abrindo o período"
          onClose={onClose}
          onClick={() =>
            enviar(async () => {
              await apiClient.desbloquear(b.id);
              toast.success("Período liberado.");
              onDesfeito();
            })
          }
        />
      </div>
    </Janela>
  );
}
