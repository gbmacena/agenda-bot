import { useState } from "react";
import Link from "next/link";
import { useDados } from "@/hooks";
import { apiClient } from "@/lib/api";
import { contar } from "@/lib/texto";
import type { Sumidos as Dados } from "@/types";
import { Buscando, Falhou } from "./Estado";
import { Enviar } from "./Enviar";
import { Marcar } from "./Marcar";

/** É sobre hoje, e não sobre o mês escolhido: por isso busca sozinha. */
export function Sumidos() {
  const { dados, erro, recarregar } = useDados(apiClient.getSumidos);
  const [marcando, setMarcando] = useState<Dados["lista"][number] | null>(
    null,
  );

  return (
    <section>
      <h2>Quem sumiu</h2>
      {erro ? (
        <Falhou
          titulo="A lista não carregou"
          mensagem={erro.mensagem}
          onRetry={recarregar}
        />
      ) : !dados ? (
        <Buscando oque="quem parou de vir" />
      ) : !dados.total ? (
        <p>
          Ninguém passou muito do próprio costume. Entra aqui quem já veio em 3
          dias ou mais, parou e não tem nada marcado.
        </p>
      ) : (
        <>
          <p>
            Pessoas que passaram do próprio costume e não têm nada marcado
            {dados.total > dados.lista.length &&
              `. As ${dados.lista.length} mais atrasadas de ${dados.total}`}
            .
          </p>
          <ul className="pessoas">
            {dados.lista.map((c) => (
              <li key={c.id}>
                <div>
                  <Link href={`/dashboard/clientes/${c.id}`}>
                    <strong>{c.nome}</strong>
                  </Link>
                  <p>
                    Vinha a cada {contar(c.aCada, "dia", "dias")} e não aparece
                    há {c.semVir}.
                  </p>
                </div>
                <div className="pessoa-acoes">
                  <Enviar
                    telefone={c.telefone}
                    mensagem={c.mensagem}
                    nome={c.nome}
                  />
                  <button
                    type="button"
                    className="ligacao"
                    aria-label={`Ver horários para ${c.nome}`}
                    onClick={() => setMarcando(c)}
                  >
                    Ver horários
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      {marcando && (
        <Marcar
          cliente={marcando}
          servico={marcando.servicoId}
          onClose={() => setMarcando(null)}
          onMarcado={() => {
            setMarcando(null);
            recarregar();
          }}
        />
      )}
    </section>
  );
}
