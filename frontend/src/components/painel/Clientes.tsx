"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDados } from "@/hooks";
import { apiClient } from "@/lib/api";
import { diaEscrito, semAcento } from "@/lib/texto";
import { Buscando, Falhou } from "./Estado";
import { FormCliente } from "./FormCliente";

export function Clientes() {
  const router = useRouter();
  const [arquivados, setArquivados] = useState(false);
  const [busca, setBusca] = useState("");
  const [novo, setNovo] = useState(false);
  const buscar = useCallback(
    () => apiClient.getClientes(arquivados),
    [arquivados],
  );
  const { dados, erro, recarregar, setDados } = useDados(buscar);
  const achados = dados?.filter((c) =>
    semAcento(c.nome).includes(semAcento(busca)),
  );

  return (
    <>
      <div className="tela-topo">
        <h1>{arquivados ? "Clientes arquivados" : "Clientes"}</h1>
        <button type="button" className="botao" onClick={() => setNovo(true)}>
          Novo cliente
        </button>
      </div>
      <div className="tela-folha">
        {erro ? (
          <Falhou
            titulo="A lista não carregou"
            mensagem={erro.mensagem}
            onRetry={recarregar}
          />
        ) : !achados || !dados ? (
          <Buscando oque="seus clientes" />
        ) : (
          <>
            {dados.length > 0 && (
              <input
                type="search"
                className="procurar"
                aria-label="Procurar pelo nome"
                placeholder="Procurar pelo nome"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
            )}
            {achados.length > 0 ? (
              <ul className="lista">
                {achados.map((c) => (
                  <li key={c.id}>
                    <Link href={`/dashboard/clientes/${c.id}`}>
                      <strong>{c.nome}</strong>
                      <span>
                        {c.ultimaVisita
                          ? `Veio em ${diaEscrito(c.ultimaVisita)}`
                          : "Ainda não veio"}
                      </span>
                      <span data-forte={!!c.proximo}>
                        {c.proximo
                          ? `Volta em ${diaEscrito(c.proximo.slice(0, 10))}, ${c.proximo.slice(11)}`
                          : "Nada marcado"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="aviso">
                {busca
                  ? `Ninguém com "${busca.trim()}" no nome.`
                  : arquivados
                    ? "Nenhum cliente arquivado."
                    : "Nenhum cliente ainda. Cadastre aqui ou direto ao marcar um horário."}
              </p>
            )}
            <button
              type="button"
              className="ligacao"
              onClick={() => {
                setDados(null);
                setBusca("");
                setArquivados(!arquivados);
              }}
            >
              {arquivados ? "Voltar para os ativos" : "Ver arquivados"}
            </button>
          </>
        )}
      </div>
      {novo && (
        <FormCliente
          onClose={() => setNovo(false)}
          onSalvo={(c) => router.push(`/dashboard/clientes/${c.id}`)}
        />
      )}
    </>
  );
}
