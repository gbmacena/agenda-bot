"use client";

import { useState } from "react";
import { Opcao } from "@/types";
import { Acoes, Janela } from "./Janela";
import { Opcoes } from "./Opcoes";

interface TrocarProps {
  nome: string;
  apoio: string;
  opcoes: Opcao[];
  onClose: () => void;
  /** null é "resolver com a pessoa". */
  onEscolher: (lugar: Opcao | null) => void;
}

/** Antes de reservar: outro lugar para uma pessoa. Os demais se arrumam em volta. */
export function Trocar({
  nome,
  apoio,
  opcoes,
  onClose,
  onEscolher,
}: TrocarProps) {
  const [escolhida, setEscolhida] = useState<Opcao | null>(opcoes[0] ?? null);
  return (
    <Janela titulo={nome} apoio={apoio} onClose={onClose}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          onEscolher(escolhida);
        }}
      >
        <Opcoes
          titulo="Outros horários"
          opcoes={opcoes}
          escolhida={escolhida}
          onEscolher={setEscolhida}
          aMao="Resolver direto com a pessoa"
          aviso={!opcoes.length && "Nenhum outro espaço livre."}
        />
        <Acoes
          enviando={false}
          parado="Usar este"
          andando=""
          onClose={onClose}
        />
      </form>
    </Janela>
  );
}
