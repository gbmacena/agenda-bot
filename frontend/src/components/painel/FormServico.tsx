"use client";

import { useState } from "react";
import { apiClient } from "@/lib/api";
import { emCentavos } from "@/lib/texto";
import { Servico } from "@/types";
import { Campo } from "./Campo";
import { Acoes, Janela } from "./Janela";
import { useEnvio } from "./useEnvio";

interface FormServicoProps {
  servico?: Servico;
  onClose: () => void;
  onSalvo: (servico: Servico) => void;
}

const paraCampo = (centavos: number | null | undefined) =>
  centavos == null ? "" : (centavos / 100).toFixed(2).replace(".", ",");

export function FormServico({ servico, onClose, onSalvo }: FormServicoProps) {
  const [nome, setNome] = useState(servico?.nome ?? "");
  const [duracao, setDuracao] = useState(String(servico?.duracaoMin ?? 60));
  const [preco, setPreco] = useState(paraCampo(servico?.precoCentavos));
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const precoCentavos = emCentavos(preco);
    const erros: Record<string, string> = {};
    if (nome.trim().length < 2) erros.nome = "Escreva o nome do serviço.";
    const minutos = Number(duracao);
    if (!Number.isInteger(minutos) || minutos < 5 || minutos > 600 || minutos % 5)
      erros.duracaoMin = "De 5 a 600 minutos, de 5 em 5.";
    if (precoCentavos === undefined)
      erros.precoCentavos = "Escreva como 90 ou 90,50.";
    if (Object.keys(erros).length || precoCentavos === undefined)
      return setCampos(erros);

    const dados = { nome, duracaoMin: minutos, precoCentavos };
    enviar(async () =>
      onSalvo(
        servico
          ? await apiClient.mudarServico(servico.id, dados)
          : await apiClient.criarServico(dados),
      ),
    );
  };

  return (
    <Janela
      titulo={servico ? "Editar serviço" : "Novo serviço"}
      apoio={
        servico &&
        "O que já está marcado continua com a duração e o preço de antes."
      }
      onClose={onClose}
    >
      <form className="formulario" onSubmit={salvar} noValidate>
        <Campo rotulo="Nome" erro={campos.nome}>
          {(l) => (
            <input
              {...l}
              autoComplete="off"
              maxLength={100}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          )}
        </Campo>
        <div className="formulario-dupla">
          <Campo rotulo="Duração (min)" erro={campos.duracaoMin}>
            {(l) => (
              <input
                {...l}
                type="number"
                inputMode="numeric"
                min={5}
                max={600}
                step={5}
                value={duracao}
                onChange={(e) => setDuracao(e.target.value)}
              />
            )}
          </Campo>
          <Campo
            rotulo="Preço (R$)"
            erro={campos.precoCentavos}
            dica="Vazio é sem preço."
          >
            {(l) => (
              <input
                {...l}
                inputMode="decimal"
                autoComplete="off"
                value={preco}
                onChange={(e) => setPreco(e.target.value)}
              />
            )}
          </Campo>
        </div>
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <Acoes
          enviando={enviando}
          parado={servico ? "Salvar" : "Cadastrar"}
          andando="Salvando"
          onClose={onClose}
        />
      </form>
    </Janela>
  );
}
