"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { hojeEmSaoPaulo } from "@/lib/agora";
import { apiClient } from "@/lib/api";
import {
  contar,
  diaEscrito,
  diaETurno,
  mesEscrito,
  reais,
  somarMes,
} from "@/lib/texto";
import type { Grupo, Numeros as Dados, Perda } from "@/types";
import { Buscando, Falhou } from "./Estado";
import { Sumidos } from "./Sumidos";

const mesDe = (mes: string) => mesEscrito(mes).split(" ")[0];

export function Numeros() {
  const atual = hojeEmSaoPaulo().slice(0, 7);
  const [mes, setMes] = useState(atual);
  const { dados, erro, recarregar } = useDados(
    useCallback(() => apiClient.getNumeros(mes), [mes]),
  );
  // Durante a troca, o que está na tela ainda é do outro mês
  const deste = dados?.mes === mes ? dados : null;

  return (
    <>
      <div className="tela-topo">
        <h1>Números</h1>
        <div className="passos numeros-mes">
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={!dados || mes <= dados.desde}
            onClick={() => setMes(somarMes(mes, -1))}
          >
            <ChevronLeft aria-hidden size={22} />
          </button>
          <strong aria-live="polite">{mesEscrito(mes)}</strong>
          <button
            type="button"
            aria-label="Próximo mês"
            disabled={mes >= atual}
            onClick={() => setMes(somarMes(mes, 1))}
          >
            <ChevronRight aria-hidden size={22} />
          </button>
        </div>
      </div>
      <div className="tela-folha numeros">
        {erro ? (
          <Falhou
            titulo="Os números não carregaram"
            mensagem={erro.mensagem}
            onRetry={recarregar}
          />
        ) : !deste ? (
          <Buscando oque="os números" />
        ) : (
          <div className="numeros-frases">
            <Ocupacao dados={deste} corrente={mes === atual} />
            <Vazios vazios={deste.vazios} />
            <Perdas {...deste.perdas} />
          </div>
        )}
        <Sumidos />
        {deste && (
          <div className="numeros-listas">
            <Grupos
              titulo="Melhores clientes"
              grupos={deste.melhores}
              rota="/dashboard/clientes/"
            />
            <Grupos titulo="Serviços" grupos={deste.servicos} />
          </div>
        )}
      </div>
    </>
  );
}

function Ocupacao({ dados, corrente }: { dados: Dados; corrente: boolean }) {
  const { porcento, pontos, ocupadoMin, disponivelMin } = dados.ocupacao;
  if (porcento === null)
    return (
      <section>
        <h2>
          {corrente
            ? "Ainda sem horas de atendimento neste mês"
            : "Sem expediente neste mês"}
        </h2>
      </section>
    );
  const diferenca = Math.round(Math.abs(pontos ?? 0));
  const outro = mesDe(somarMes(dados.mes, -1));
  return (
    <section>
      <h2>{Math.round(porcento)}% da agenda ocupada</h2>
      <p>
        {duracaoPorExtenso(ocupadoMin)} de {duracaoPorExtenso(disponivelMin)}
        {corrente && ", até agora"}.
      </p>
      <p>
        {pontos === null
          ? "Ainda sem comparação com o mês anterior."
          : `${
              diferenca
                ? `${contar(diferenca, "ponto", "pontos")} a ${pontos > 0 ? "mais" : "menos"} que`
                : "Igual a"
            } ${corrente ? `${outro}, nos mesmos dias` : outro}.`}
      </p>
    </section>
  );
}

function Vazios({ vazios: { lista, aPartirDe } }: { vazios: Dados["vazios"] }) {
  const [maior] = lista;
  if (!maior)
    return (
      <section>
        <h2>Dias mais vazios</h2>
        <p>
          {aPartirDe
            ? `Aparecem em ${diaEscrito(aPartirDe)}, com 4 semanas completas de agenda.`
            : "Nenhum espaço livre nas últimas 8 semanas."}
        </p>
      </section>
    );
  return (
    <section>
      <h2>
        {diaETurno(maior.diaSemana, maior.turno)} fica{" "}
        {Math.round(maior.porcento)}%{" "}
        {maior.diaSemana % 6 ? "vazia" : "vazio"}
      </h2>
      <p>Tempo livre nas últimas 8 semanas completas:</p>
      <ul className="barras">
        {lista.map((v) => (
          <li key={`${v.diaSemana}${v.turno}`}>
            <span>{diaETurno(v.diaSemana, v.turno)}</span>
            <i aria-hidden>
              <b style={{ width: `${v.porcento}%` }} />
            </i>
            <span>{Math.round(v.porcento)}%</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Perdas({ faltas, desmarcados }: Dados["perdas"]) {
  const minutos = faltas.minutos + desmarcados.minutos;
  const centavos = faltas.centavos + desmarcados.centavos;
  const semPreco = faltas.semPreco + desmarcados.semPreco;
  if (!minutos)
    return (
      <section>
        <h2>Nada perdido com faltas e desmarcações</h2>
      </section>
    );
  const linha = (p: Perda, um: string, varios: string) =>
    p.quantos > 0 && (
      <p>
        {contar(p.quantos, um, varios)}: {duracaoPorExtenso(p.minutos)}
        {p.centavos > 0 && `, ${reais(p.centavos)}`}.
      </p>
    );
  return (
    <section>
      <h2>
        {duracaoPorExtenso(minutos)}
        {centavos > 0 && ` e ${reais(centavos)}`} perdidos com faltas e
        desmarcações
      </h2>
      {linha(faltas, "falta", "faltas")}
      {linha(desmarcados, "desmarcação", "desmarcações")}
      <p>
        Só a parte que ninguém ocupou.
        {semPreco > 0 && ` ${semPreco} sem preço, fora da soma em reais.`}
      </p>
    </section>
  );
}

interface GruposProps {
  titulo: string;
  grupos: Grupo[];
  /** Quando cada linha abre um cadastro. */
  rota?: string;
}

function Grupos({ titulo, grupos, rota }: GruposProps) {
  const semValor = grupos.every((g) => !g.centavos);
  return (
    <section>
      <h2>{titulo}</h2>
      {!grupos.length ? (
        <p>Ninguém atendido neste mês.</p>
      ) : (
        <>
          {rota && semValor && (
            <p>Sem preço nos serviços, a ordem é de quem mais veio.</p>
          )}
          <ul className="lista">
            {grupos.map((g) => {
              const linha = (
                <>
                  <strong>{g.nome}</strong>
                  <span>
                    {contar(g.vezes, "atendimento", "atendimentos")}
                    {!semValor && g.semPreco > 0 && `, ${g.semPreco} sem preço`}
                  </span>
                  {!semValor && (
                    <span>{g.centavos ? reais(g.centavos) : "Sem valor"}</span>
                  )}
                </>
              );
              return (
                <li key={g.id}>
                  {rota ? <Link href={rota + g.id}>{linha}</Link> : <div>{linha}</div>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
