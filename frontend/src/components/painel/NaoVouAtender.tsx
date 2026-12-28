"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { hojeEmSaoPaulo } from "@/lib/agora";
import { apiClient, type Periodo } from "@/lib/api";
import { diaComSemana } from "@/lib/texto";
import { ItemDoPlano, Opcao, Simulacao } from "@/types";
import { Campo } from "./Campo";
import { Buscando, Falhou } from "./Estado";
import { Motivos } from "./Opcoes";
import { Trocar } from "./Trocar";
import { useEnvio } from "./useEnvio";

type Escolhas = Record<string, Opcao | null>;

const lugar = (o: Opcao | null) => o && { dia: o.dia, hora: o.hora };

const pessoas = (n: number) => (n === 1 ? "1 cliente" : `${n} clientes`);

function resumo(itens: ItemDoPlano[]) {
  const faltam = itens.filter((i) => !i.para).length;
  const prontos = itens.length - faltam;
  if (!faltam)
    return itens.length === 1
      ? "1 cliente nesse período, já com novo horário."
      : `${itens.length} clientes nesse período, todos com novo horário.`;
  return `${pessoas(itens.length)} nesse período. ${prontos} com novo horário, ${faltam} ${faltam === 1 ? "precisa" : "precisam"} de você.`;
}

export function NaoVouAtender({ dia: pedido }: { dia?: string }) {
  const hoje = hojeEmSaoPaulo();
  const [dia, setDia] = useState(pedido && pedido >= hoje ? pedido : hoje);
  const [inteiro, setInteiro] = useState(true);
  const [horas, setHoras] = useState({ de: "13:00", ate: "18:00" });

  const errado = !inteiro && (!horas.de || !horas.ate || horas.ate <= horas.de);
  const periodo: Periodo | null =
    !dia || errado ? null : inteiro ? { dia } : { dia, ...horas };

  return (
    <>
      <div className="tela-topo">
        <div>
          <Link href="/dashboard" className="ligacao">
            Agenda
          </Link>
          <h1>Não vou atender</h1>
        </div>
      </div>
      <div className="tela-folha">
        <div className="fechar-quando">
          <Campo rotulo="Dia">
            {(l) => (
              <input
                {...l}
                type="date"
                min={hoje}
                value={dia}
                onChange={(e) => setDia(e.target.value)}
              />
            )}
          </Campo>
          <fieldset className="fechar-parte">
            <legend className="sr-only">Quanto do dia</legend>
            <label className="marcar">
              <input
                type="radio"
                name="parte"
                checked={inteiro}
                onChange={() => setInteiro(true)}
              />
              O dia todo
            </label>
            <label className="marcar">
              <input
                type="radio"
                name="parte"
                checked={!inteiro}
                onChange={() => setInteiro(false)}
              />
              Só uma parte
            </label>
          </fieldset>
          {!inteiro && (
            <div className="formulario-dupla">
              <Campo
                rotulo="Das"
                erro={errado ? "O fim precisa ser depois do começo." : ""}
              >
                {(l) => (
                  <input
                    {...l}
                    type="time"
                    value={horas.de}
                    onChange={(e) => setHoras({ ...horas, de: e.target.value })}
                  />
                )}
              </Campo>
              <Campo rotulo="Às">
                {(l) => (
                  <input
                    {...l}
                    type="time"
                    value={horas.ate}
                    onChange={(e) =>
                      setHoras({ ...horas, ate: e.target.value })
                    }
                  />
                )}
              </Campo>
            </div>
          )}
        </div>
        {periodo && (
          // Outro período é outra conferência: as escolhas de antes não valem
          <Conferir key={JSON.stringify(periodo)} periodo={periodo} />
        )}
      </div>
    </>
  );
}

function Conferir({ periodo }: { periodo: Periodo }) {
  const router = useRouter();
  const [escolhas, setEscolhas] = useState<Escolhas>({});
  const [trocando, setTrocando] = useState<ItemDoPlano | null>(null);
  const [mudou, setMudou] = useState("");
  const { enviando, falha, enviar } = useEnvio();
  const { dados, erro, recarregar, setDados } = useDados(
    useCallback(
      async () => ({
        escolhas,
        ...(await apiClient.simularPlano({
          ...periodo,
          fixados: Object.entries(escolhas).map(([horarioId, o]) => ({
            horarioId,
            para: lugar(o),
          })),
        })),
      }),
      // O período não muda: outro período monta outro Conferir
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [escolhas],
    ),
  );

  if (erro)
    return (
      <Falhou
        titulo="Não deu para montar o plano"
        mensagem={erro.mensagem}
        onRetry={recarregar}
      />
    );
  if (!dados) return <Buscando oque="um novo horário para cada pessoa" />;

  const { itens, reservasPerdidas } = dados;
  const refazendo = dados.escolhas !== escolhas;
  const quando = `${diaComSemana(dados.dia)}${periodo.de ? `, das ${dados.de} às ${dados.ate}` : ""}`;

  const reservar = () =>
    enviar(async () => {
      const plano = await apiClient.criarPlano({
        ...periodo,
        itens: itens.map(({ horario, para }) => ({
          horarioId: horario.id,
          para: lugar(para),
        })),
      });
      router.replace(`/dashboard/planos/${plano.id}`);
    }).then((e) => {
      if (e?.motivo !== "PLANO_MUDOU") return;
      setMudou(e.mensagem);
      setDados({ escolhas, ...(e.dados!.simulacao as Simulacao) });
    });

  const bloquear = () =>
    enviar(async () => {
      await apiClient.bloquear(periodo);
      toast.success(`Bloqueado: ${quando}.`);
      router.push("/dashboard");
    });

  return (
    <>
      <div aria-live="polite" className="fechar-resumo">
        {itens.length ? (
          <h2>{resumo(itens)}</h2>
        ) : (
          <h2>Ninguém marcado. Bloquear {quando}?</h2>
        )}
        {mudou && <p className="falha">{mudou}</p>}
        {reservasPerdidas.length > 0 && (
          <p>
            {reservasPerdidas.length === 1
              ? `${reservasPerdidas[0]} tem uma vaga reservada nesse período e vai precisar de outra.`
              : `${reservasPerdidas.join(", ")} têm vaga reservada nesse período e vão precisar de outra.`}
          </p>
        )}
      </div>
      {itens.length > 0 && (
        <ul className="pessoas plano" aria-busy={refazendo}>
          {itens.map((item) => {
            const { horario: h, para, semVaga } = item;
            return (
              <li key={h.id}>
                <time>{h.hora}</time>
                <div>
                  <strong>{h.cliente.nome}</strong>
                  <span>
                    {h.servico.nome}, {duracaoPorExtenso(h.duracaoMin)}
                  </span>
                </div>
                <div className="plano-para" data-falta={!para}>
                  <strong>
                    {para
                      ? `${diaComSemana(para.dia)}, ${para.hora}`
                      : "Sem novo horário"}
                  </strong>
                  <Motivos motivos={para?.motivos ?? (semVaga ? [semVaga] : [])} />
                </div>
                <button
                  type="button"
                  className="ligacao"
                  aria-label={`Trocar o horário de ${h.cliente.nome}`}
                  aria-disabled={refazendo || enviando}
                  onClick={() => !refazendo && setTrocando(item)}
                >
                  Trocar
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {falha && !mudou && (
        <p className="falha" role="alert">
          {falha}
        </p>
      )}
      <div className="fechar-fim">
        {itens.length > 0 && (
          <p>
            As vagas ficam reservadas por até 24 horas. Ninguém é avisado
            sozinho: você envia cada mensagem.
          </p>
        )}
        <button
          type="button"
          className="botao"
          aria-disabled={enviando || refazendo}
          onClick={refazendo ? undefined : itens.length ? reservar : bloquear}
        >
          <span aria-live="polite">
            {itens.length
              ? enviando
                ? "Reservando"
                : refazendo
                  ? "Arrumando os outros"
                  : "Reservar e preparar mensagens"
              : enviando
                ? "Bloqueando"
                : "Bloquear"}
          </span>
        </button>
      </div>
      {trocando && (
        <Trocar
          nome={trocando.horario.cliente.nome}
          apoio={
            trocando.para
              ? `A sugestão é ${diaComSemana(trocando.para.dia)}, ${trocando.para.hora}.`
              : trocando.semVaga!.texto
          }
          opcoes={trocando.outras}
          onClose={() => setTrocando(null)}
          onEscolher={(o) => {
            setMudou("");
            setEscolhas({ ...escolhas, [trocando.horario.id]: o });
            setTrocando(null);
          }}
        />
      )}
    </>
  );
}
