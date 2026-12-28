"use client";

import { useState } from "react";
import { toast } from "sonner";
import { PhoneInput } from "@/components/ui/phone-input";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { reais } from "@/lib/texto";
import { Servico, User } from "@/types";
import { Campo } from "./Campo";
import { Buscando, Falhou } from "./Estado";
import { FormExpediente } from "./FormExpediente";
import { FormServico } from "./FormServico";
import { useEnvio } from "./useEnvio";

const buscarTudo = async () => {
  const [servicos, expediente, perfil] = await Promise.all([
    apiClient.getServicos(),
    apiClient.getExpediente(),
    apiClient.getPerfil(),
  ]);
  return { servicos, expediente, perfil };
};

export function Ajustes() {
  const { dados, erro, recarregar } = useDados(buscarTudo);

  return (
    <>
      <div className="tela-topo">
        <h1>Ajustes</h1>
      </div>
      <div className="tela-folha">
        {erro && !dados ? (
          <Falhou
            titulo="Os ajustes não carregaram"
            mensagem={erro.mensagem}
            onRetry={recarregar}
          />
        ) : !dados ? (
          <Buscando oque="seus ajustes" />
        ) : (
          <div className="ajustes">
            <Servicos servicos={dados.servicos} onMudou={recarregar} />
            <FormExpediente
              key={JSON.stringify(dados.expediente)}
              expediente={dados.expediente}
              onMudou={recarregar}
            />
            <Conta perfil={dados.perfil} />
          </div>
        )}
      </div>
    </>
  );
}

interface ServicosProps {
  servicos: Servico[];
  onMudou: () => void;
}

function Servicos({ servicos, onMudou }: ServicosProps) {
  const [aberto, setAberto] = useState<Servico | "novo" | null>(null);
  const [verArquivados, setVerArquivados] = useState(false);
  const { enviar } = useEnvio();
  const arquivados = servicos.filter((s) => s.arquivado);
  const mostrados = servicos.filter((s) => verArquivados || !s.arquivado);

  const arquivar = async (s: Servico) => {
    const falhou = await enviar(async () => {
      await apiClient.mudarServico(s.id, { arquivado: !s.arquivado });
      onMudou();
    });
    if (falhou) toast.error(falhou.mensagem);
  };

  return (
    <section>
      <h2>Serviços</h2>
      {mostrados.length === 0 && (
        <p>
          Nenhum serviço ainda. A duração de cada um é o que permite achar o
          melhor horário.
        </p>
      )}
      <ul className="lista">
        {mostrados.map((s) => (
          <li key={s.id}>
            <div>
              <strong>{s.nome}</strong>
              <span>
                {duracaoPorExtenso(s.duracaoMin)},{" "}
                {s.precoCentavos === null
                  ? "sem preço"
                  : reais(s.precoCentavos)}
              </span>
              <span className="lista-acoes">
                {!s.arquivado && (
                  <button
                    type="button"
                    className="ligacao"
                    aria-label={`Editar ${s.nome}`}
                    onClick={() => setAberto(s)}
                  >
                    Editar
                  </button>
                )}
                <button
                  type="button"
                  className="ligacao"
                  aria-label={`${s.arquivado ? "Voltar a oferecer" : "Arquivar"} ${s.nome}`}
                  onClick={() => arquivar(s)}
                >
                  {s.arquivado ? "Voltar a oferecer" : "Arquivar"}
                </button>
              </span>
            </div>
          </li>
        ))}
      </ul>
      <div className="acoes">
        <button
          type="button"
          className="botao"
          onClick={() => setAberto("novo")}
        >
          Novo serviço
        </button>
        {arquivados.length > 0 && (
          <button
            type="button"
            className="ligacao"
            onClick={() => setVerArquivados(!verArquivados)}
          >
            {verArquivados ? "Esconder arquivados" : "Ver arquivados"}
          </button>
        )}
      </div>
      {aberto && (
        <FormServico
          servico={aberto === "novo" ? undefined : aberto}
          onClose={() => setAberto(null)}
          onSalvo={() => {
            setAberto(null);
            onMudou();
          }}
        />
      )}
    </section>
  );
}

function Conta({ perfil }: { perfil: User }) {
  const { atualizar } = useAuth();
  const [name, setName] = useState(perfil.name);
  const [numero, setNumero] = useState(perfil.whatsappNumber ?? "");
  const [atendeFeriado, setAtendeFeriado] = useState(!!perfil.atendeFeriado);
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  return (
    <section>
      <h2>Conta</h2>
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim().length < 2)
            return setCampos({
              name: "Escreva seu nome, com pelo menos 2 letras.",
            });
          enviar(async () => {
            atualizar(
              await apiClient.mudarPerfil({
                name,
                whatsappNumber: numero || null,
                atendeFeriado,
              }),
            );
            toast.success("Conta atualizada.");
          });
        }}
      >
        <Campo rotulo="Seu nome" erro={campos.name}>
          {(l) => (
            <input
              {...l}
              autoComplete="name"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Campo>
        <Campo
          rotulo="Seu WhatsApp"
          erro={campos.whatsappNumber}
          dica="Com 55 e DDD."
        >
          {(l) => (
            <PhoneInput
              {...l}
              autoComplete="tel"
              value={numero}
              onChange={setNumero}
            />
          )}
        </Campo>
        <label className="marcar">
          <input
            type="checkbox"
            checked={atendeFeriado}
            onChange={(e) => setAtendeFeriado(e.target.checked)}
          />
          <span>
            Atendo em feriado nacional
            <small>
              Desligado, o feriado não recebe sugestão. Feriado da sua cidade,
              bloqueie o dia.
            </small>
          </span>
        </label>
        {falha && (
          <p className="falha" role="alert">
            {falha}
          </p>
        )}
        <button type="submit" className="botao" aria-disabled={enviando}>
          {enviando ? "Salvando" : "Salvar conta"}
        </button>
      </form>
    </section>
  );
}
