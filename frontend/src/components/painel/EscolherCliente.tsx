"use client";

import { useId, useState } from "react";
import { ClienteDaLista } from "@/types";
import { semAcento } from "@/lib/texto";
import { Campo } from "./Campo";
import { FormCliente } from "./FormCliente";

interface EscolherClienteProps {
  clientes: ClienteDaLista[] | null;
  valor: { id: string; nome: string } | null;
  erro?: string;
  onChange: (cliente: { id: string; nome: string } | null) => void;
  /** Cadastrou um novo por aqui. */
  onNovo: () => void;
}

/** Escreve parte do nome e escolhe na lista. Sem ninguém parecido, cadastra na hora. */
export function EscolherCliente({
  clientes,
  valor,
  erro,
  onChange,
  onNovo,
}: EscolherClienteProps) {
  const lista = useId();
  const [texto, setTexto] = useState(valor?.nome ?? "");
  const [aberta, setAberta] = useState(false);
  const [marcada, setMarcada] = useState(0);
  const [novo, setNovo] = useState(false);

  const achados = (clientes ?? [])
    .filter((c) => semAcento(c.nome).includes(semAcento(texto)))
    .slice(0, 6);
  // A última opção é sempre cadastrar
  const total = achados.length + 1;

  const escolher = (i: number) => {
    setAberta(false);
    const cliente = achados[i];
    if (!cliente) return setNovo(true);
    setTexto(cliente.nome);
    onChange(cliente);
  };

  const teclar = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!aberta) return setAberta(true);
      setMarcada((marcada + (e.key === "ArrowDown" ? 1 : total - 1)) % total);
    } else if (e.key === "Enter" && aberta) {
      e.preventDefault();
      escolher(marcada);
    } else if (e.key === "Escape" && aberta) {
      // Fecha a lista, não a janela
      e.stopPropagation();
      e.preventDefault();
      setAberta(false);
    }
  };

  return (
    <>
      <Campo rotulo="Cliente" erro={erro}>
        {(l) => (
          <div className="combo">
            <input
              {...l}
              role="combobox"
              aria-expanded={aberta}
              aria-controls={lista}
              aria-autocomplete="list"
              aria-activedescendant={aberta ? `${lista}-${marcada}` : undefined}
              autoComplete="off"
              placeholder="Escreva o nome"
              value={texto}
              onChange={(e) => {
                setTexto(e.target.value);
                setMarcada(0);
                setAberta(true);
                if (valor) onChange(null);
              }}
              onClick={() => setAberta(!valor)}
              onKeyDown={teclar}
              onBlur={() => setAberta(false)}
            />
            <ul id={lista} role="listbox" aria-label="Clientes" hidden={!aberta}>
              {[...achados.map((c) => c.nome), null].map((nome, i) => (
                <li
                  key={achados[i]?.id ?? "novo"}
                  id={`${lista}-${i}`}
                  role="option"
                  aria-selected={i === marcada}
                  // Antes do blur, que fecharia a lista
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => escolher(i)}
                  onMouseEnter={() => setMarcada(i)}
                >
                  {nome ??
                    (clientes
                      ? texto.trim() && !valor
                        ? `Cadastrar "${texto.trim()}"`
                        : "Cadastrar novo cliente"
                      : "Buscando")}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Campo>
      {novo && (
        <FormCliente
          nomeInicial={valor ? "" : texto.trim()}
          onClose={() => setNovo(false)}
          onSalvo={(c) => {
            setNovo(false);
            setTexto(c.nome);
            onChange(c);
            onNovo();
          }}
        />
      )}
    </>
  );
}
