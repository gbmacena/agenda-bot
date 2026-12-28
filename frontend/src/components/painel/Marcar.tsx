"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { apiClient } from "@/lib/api";
import { ErroLido } from "@/lib/erros";
import { diaComSemana, reais } from "@/lib/texto";
import { Horario } from "@/types";
import { Campo } from "./Campo";
import { EscolherCliente } from "./EscolherCliente";
import { FormServico } from "./FormServico";
import { Acoes, Janela } from "./Janela";
import { conferirQuando, Quando, type DiaEHora } from "./Quando";
import { Recusado } from "./Recusado";
import { useEnvio } from "./useEnvio";

interface MarcarProps {
  /** Vindo de um toque na grade. */
  quando?: DiaEHora;
  cliente?: { id: string; nome: string };
  onClose: () => void;
  onMarcado: (horario: Horario) => void;
}

const buscarCadastros = async () => {
  const [clientes, servicos] = await Promise.all([
    apiClient.getClientes(),
    apiClient.getServicos(),
  ]);
  return { clientes, servicos: servicos.filter((s) => !s.arquivado) };
};

export function Marcar({ quando, cliente, onClose, onMarcado }: MarcarProps) {
  const { dados, erro, recarregar } = useDados(buscarCadastros);
  const [quem, setQuem] = useState(cliente ?? null);
  const [escolhido, setEscolhido] = useState("");
  const [lugar, setLugar] = useState(quando ?? { dia: "", hora: "" });
  const [novoServico, setNovoServico] = useState(false);
  const [recusa, setRecusa] = useState<ErroLido | null>(null);
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  const servicos = dados?.servicos ?? [];
  // Só um serviço: já vem escolhido
  const servicoId = escolhido || (servicos.length === 1 ? servicos[0].id : "");

  const marcar = async (mesmoAssim = false) => {
    const erros = conferirQuando(lugar);
    if (!quem) erros.clienteId = "Escolha o cliente na lista.";
    if (!servicoId) erros.servicoId = "Escolha o serviço.";
    setCampos(erros);
    if (!quem || Object.keys(erros).length) return;

    setRecusa(null);
    const pronto = (h: Horario) => {
      toast.success(`${h.cliente.nome}: ${diaComSemana(h.dia)}, ${h.hora}.`);
      onMarcado(h);
    };
    const pedido = { clienteId: quem.id, servicoId, ...lugar };
    const erro = await enviar(async () =>
      pronto(await apiClient.marcar({ ...pedido, mesmoAssim })),
    );
    if (erro?.status !== 409) return;
    const outro = erro.dados?.ocupadoPor as Horario | undefined;
    // A resposta anterior se perdeu e a pessoa tocou de novo: já está marcado
    if (
      outro?.cliente.id === pedido.clienteId &&
      outro.servico.id === servicoId &&
      outro.dia === lugar.dia &&
      outro.hora === lugar.hora
    )
      return pronto(outro);
    setRecusa(erro);
  };

  return (
    <Janela titulo="Marcar horário" onClose={onClose}>
      <form
        className="formulario"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          marcar();
        }}
      >
        {erro && (
          <p className="falha" role="alert">
            {erro.mensagem}{" "}
            <button type="button" className="ligacao" onClick={recarregar}>
              Tentar de novo
            </button>
          </p>
        )}
        <EscolherCliente
          clientes={dados?.clientes ?? null}
          valor={quem}
          erro={campos.clienteId}
          onChange={setQuem}
          onNovo={recarregar}
        />
        {dados && servicos.length === 0 ? (
          <div className="aviso">
            <p>
              Falta cadastrar o primeiro serviço. É a duração dele que diz onde o
              cliente cabe.
            </p>
            <button
              type="button"
              className="ligacao"
              onClick={() => setNovoServico(true)}
            >
              Cadastrar serviço
            </button>
          </div>
        ) : (
          <Campo rotulo="Serviço" erro={campos.servicoId}>
            {(l) => (
              <select
                {...l}
                value={servicoId}
                onChange={(e) => setEscolhido(e.target.value)}
              >
                <option value="">{dados ? "Escolha" : "Buscando"}</option>
                {servicos.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}, {duracaoPorExtenso(s.duracaoMin)}
                    {s.precoCentavos !== null && `, ${reais(s.precoCentavos)}`}
                  </option>
                ))}
              </select>
            )}
          </Campo>
        )}
        <Quando valor={lugar} erros={campos} onChange={setLugar} />
        {recusa ? (
          <Recusado
            erro={recusa}
            acao="Marcar"
            onMesmoAssim={() => marcar(true)}
          />
        ) : (
          falha && (
            <p className="falha" role="alert">
              {falha}
            </p>
          )
        )}
        <Acoes
          enviando={enviando}
          parado="Marcar"
          andando="Marcando"
          onClose={onClose}
        />
      </form>
      {novoServico && (
        <FormServico
          onClose={() => setNovoServico(false)}
          onSalvo={(s) => {
            setNovoServico(false);
            setEscolhido(s.id);
            recarregar();
          }}
        />
      )}
    </Janela>
  );
}
