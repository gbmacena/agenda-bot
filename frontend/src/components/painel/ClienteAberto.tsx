"use client";

import { Fragment, useCallback, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { formatPhoneNumber } from "@/components/ui/phone-input";
import { useDados } from "@/hooks";
import { duracaoPorExtenso, porTempo, SITUACAO } from "@/lib/agenda";
import { agoraEmSaoPaulo } from "@/lib/agora";
import { apiClient } from "@/lib/api";
import { contar, diaEscrito, noWhatsapp, reais } from "@/lib/texto";
import { Cliente, Horario } from "@/types";
import { Campo } from "./Campo";
import { Buscando, Falhou } from "./Estado";
import { Fixos } from "./Fixos";
import { FormCliente } from "./FormCliente";
import { Acoes, Janela } from "./Janela";
import { Marcar } from "./Marcar";
import { useEnvio } from "./useEnvio";

/** Um fixo tem até 13 horários à frente: os primeiros bastam. */
const PROXIMOS = 5;

function Linha({ h }: { h: Horario }) {
  return (
    <li>
      <div>
        <strong>
          {diaEscrito(h.dia)}, {h.hora}
        </strong>
        <span>
          {h.servico.nome}, {duracaoPorExtenso(h.duracaoMin)}
          {h.precoCentavos !== null && `, ${reais(h.precoCentavos)}`}
        </span>
        <span>{SITUACAO[h.status]}</span>
      </div>
    </li>
  );
}

export function ClienteAberto({ id }: { id: string }) {
  const buscar = useCallback(async () => {
    const [cliente, series] = await Promise.all([
      apiClient.getCliente(id),
      apiClient.getSeries(id),
    ]);
    return { ...cliente, series };
  }, [id]);
  const { dados: cliente, erro, recarregar } = useDados(buscar);
  const [janela, setJanela] = useState<"editar" | "juntar" | "marcar" | null>(null);
  const { enviando, enviar } = useEnvio();

  if (erro)
    return (
      <div className="tela-folha">
        {erro.status === 404 ? (
          <div className="aviso">
            <h2>Este cadastro não existe</h2>
            <p>Ele pode ter sido juntado a outro.</p>
            <Link href="/dashboard/clientes" className="ligacao">
              Ver todos os clientes
            </Link>
          </div>
        ) : (
          <Falhou
            titulo="O cadastro não carregou"
            mensagem={erro.mensagem}
            onRetry={recarregar}
          />
        )}
      </div>
    );
  if (!cliente)
    return (
      <div className="tela-folha">
        <Buscando oque="o cadastro" />
      </div>
    );

  const { proximos, desmarcados, antes } = porTempo(
    cliente.horarios,
    agoraEmSaoPaulo(),
  );

  const arquivar = () =>
    enviar(async () => {
      await apiClient.mudarCliente(id, { arquivado: !cliente.arquivado });
      toast.success(
        cliente.arquivado
          ? `${cliente.nome} voltou para a lista.`
          : `${cliente.nome} foi para os arquivados.`,
      );
      await recarregar();
    }).then((e) => e && toast.error(e.mensagem));

  return (
    <>
      <div className="tela-topo">
        <div>
          <Link href="/dashboard/clientes" className="ligacao">
            Clientes
          </Link>
          <h1>{cliente.nome}</h1>
        </div>
        {!cliente.arquivado && (
          <button
            type="button"
            className="botao"
            onClick={() => setJanela("marcar")}
          >
            Marcar horário
          </button>
        )}
      </div>
      <div className="tela-folha tela-dupla">
        <section>
          <h2>Dados</h2>
          {cliente.telefone ? (
            <p>
              <a
                className="ligacao"
                href={noWhatsapp(cliente.telefone)}
                target="_blank"
                rel="noopener noreferrer"
              >
                {formatPhoneNumber(cliente.telefone)}
              </a>
            </p>
          ) : (
            <p>Sem WhatsApp cadastrado.</p>
          )}
          {cliente.arquivado && <p>Está nos arquivados.</p>}
          <div className="acoes">
            <button
              type="button"
              className="ligacao"
              onClick={() => setJanela("editar")}
            >
              Editar
            </button>
            <button
              type="button"
              className="ligacao"
              onClick={() => setJanela("juntar")}
            >
              Juntar com outro cadastro
            </button>
            <button
              type="button"
              className="ligacao"
              onClick={arquivar}
              aria-disabled={enviando}
            >
              {cliente.arquivado ? "Tirar dos arquivados" : "Arquivar"}
            </button>
          </div>
        </section>
        <section>
          {cliente.series.length > 0 && (
            <Fixos
              series={cliente.series}
              onMudou={recarregar}
              onMarcar={() => setJanela("marcar")}
            />
          )}
          <h2>Próximos horários</h2>
          {proximos.length ? (
            <ul className="lista">
              {proximos.slice(0, PROXIMOS).map((h) => (
                <Linha key={h.id} h={h} />
              ))}
            </ul>
          ) : (
            <p>Nada marcado daqui para a frente.</p>
          )}
          {proximos.length > PROXIMOS && (
            <p>
              E mais{" "}
              {contar(proximos.length - PROXIMOS, "horário", "horários")} até{" "}
              {diaEscrito(proximos[proximos.length - 1].dia)}.
            </p>
          )}
          {[
            { titulo: "Desmarcados", lista: desmarcados },
            { titulo: "Antes", lista: antes },
          ].map(
            ({ titulo, lista }) =>
              lista.length > 0 && (
                <Fragment key={titulo}>
                  <h2>{titulo}</h2>
                  <ul className="lista">
                    {lista.map((h) => (
                      <Linha key={h.id} h={h} />
                    ))}
                  </ul>
                </Fragment>
              ),
          )}
        </section>
      </div>
      {janela === "editar" && (
        <FormCliente
          cliente={cliente}
          onClose={() => setJanela(null)}
          onSalvo={() => {
            setJanela(null);
            recarregar();
          }}
        />
      )}
      {janela === "marcar" && (
        <Marcar
          cliente={cliente}
          onClose={() => setJanela(null)}
          onMarcado={() => {
            setJanela(null);
            recarregar();
          }}
        />
      )}
      {janela === "juntar" && (
        <Juntar
          cliente={cliente}
          onClose={() => setJanela(null)}
          onJunto={() => {
            setJanela(null);
            recarregar();
          }}
        />
      )}
    </>
  );
}

interface JuntarProps {
  cliente: Cliente;
  onClose: () => void;
  onJunto: () => void;
}

function Juntar({ cliente, onClose, onJunto }: JuntarProps) {
  const { dados, erro } = useDados(apiClient.getClientes);
  const [outroId, setOutroId] = useState("");
  const { enviando, falha, enviar } = useEnvio();
  const outros = dados?.filter((c) => c.id !== cliente.id);
  const outro = outros?.find((c) => c.id === outroId);

  return (
    <Janela
      titulo="Juntar cadastros"
      apoio={`Para quando a mesma pessoa foi cadastrada duas vezes. ${cliente.nome} é o cadastro que fica.`}
      onClose={onClose}
    >
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault();
          if (!outro) return;
          enviar(async () => {
            const { horariosMovidos: n } = await apiClient.juntarClientes(
              cliente.id,
              outro.id,
            );
            toast.success(
              n === 1 ? "1 horário passou para cá." : `${n} horários passaram para cá.`,
            );
            onJunto();
          });
        }}
      >
        <Campo rotulo="Qual cadastro deixa de existir?">
          {(l) => (
            <select
              {...l}
              value={outroId}
              onChange={(e) => setOutroId(e.target.value)}
            >
              <option value="">{outros ? "Escolha" : "Buscando"}</option>
              {outros?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          )}
        </Campo>
        {outro && (
          <p>
            Os horários de <strong>{outro.nome}</strong> passam para{" "}
            <strong>{cliente.nome}</strong>. Isso não pode ser desfeito.
          </p>
        )}
        {(falha || erro) && (
          <p className="falha" role="alert">
            {falha || erro?.mensagem}
          </p>
        )}
        <Acoes
          enviando={enviando}
          parado="Juntar"
          andando="Juntando"
          onClose={onClose}
          desligado={!outro}
        />
      </form>
    </Janela>
  );
}
