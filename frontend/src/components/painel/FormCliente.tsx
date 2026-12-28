"use client";

import { useState } from "react";
import { PhoneInput } from "@/components/ui/phone-input";
import { apiClient } from "@/lib/api";
import { Cliente } from "@/types";
import { Campo } from "./Campo";
import { Acoes, Janela } from "./Janela";
import { useEnvio } from "./useEnvio";

interface FormClienteProps {
  /** Sem cliente, cadastra um novo. */
  cliente?: Cliente;
  nomeInicial?: string;
  onClose: () => void;
  onSalvo: (cliente: Cliente) => void;
}

export function FormCliente({
  cliente,
  nomeInicial = "",
  onClose,
  onSalvo,
}: FormClienteProps) {
  const [nome, setNome] = useState(cliente?.nome ?? nomeInicial);
  const [telefone, setTelefone] = useState(cliente?.telefone ?? "");
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  const salvar = (e: React.FormEvent) => {
    e.preventDefault();
    // O formulário pode estar dentro de outro, na tela de marcar
    e.stopPropagation();
    if (nome.trim().length < 2)
      return setCampos({ nome: "Escreva o nome, com pelo menos 2 letras." });
    const dados = { nome, telefone: telefone || null };
    enviar(async () =>
      onSalvo(
        cliente
          ? await apiClient.mudarCliente(cliente.id, dados)
          : await apiClient.criarCliente(dados),
      ),
    );
  };

  return (
    <Janela
      titulo={cliente ? "Editar cliente" : "Novo cliente"}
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
        <Campo
          rotulo="WhatsApp"
          erro={campos.telefone}
          dica="Com 55 e DDD. Pode ficar vazio: a mensagem é copiada em vez de abrir a conversa."
        >
          {(l) => (
            <PhoneInput
              {...l}
              autoComplete="off"
              placeholder="+55 (11) 99999-9999"
              value={telefone}
              onChange={setTelefone}
            />
          )}
        </Campo>
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <Acoes
          enviando={enviando}
          parado={cliente ? "Salvar" : "Cadastrar"}
          andando="Salvando"
          onClose={onClose}
        />
      </form>
    </Janela>
  );
}
