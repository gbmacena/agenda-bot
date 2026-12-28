"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useDados } from "@/hooks";
import { duracaoPorExtenso } from "@/lib/agenda";
import { hojeEmSaoPaulo } from "@/lib/agora";
import { apiClient } from "@/lib/api";
import { ErroLido } from "@/lib/erros";
import { cada, diaComSemana, reais } from "@/lib/texto";
import { Horario, Opcao } from "@/types";
import { Campo } from "./Campo";
import { EscolherCliente } from "./EscolherCliente";
import { FormServico } from "./FormServico";
import { Acoes, Janela } from "./Janela";
import { Opcoes } from "./Opcoes";
import { conferirQuando, Quando, type DiaEHora } from "./Quando";
import { Recusado } from "./Recusado";
import { Repetir, type Repeticao } from "./Repetir";
import { useEnvio } from "./useEnvio";

interface MarcarProps {
  /** Vindo de um toque na grade. */
  quando?: DiaEHora;
  cliente?: { id: string; nome: string };
  /** O serviço que já vem escolhido, se ainda existir. */
  servico?: string;
  onClose: () => void;
  onMarcado: (marcado: { dia: string }) => void;
}

const buscarCadastros = async () => {
  const [clientes, servicos] = await Promise.all([
    apiClient.getClientes(),
    apiClient.getServicos(),
  ]);
  return { clientes, servicos: servicos.filter((s) => !s.arquivado) };
};

export function Marcar({
  quando,
  cliente,
  servico,
  onClose,
  onMarcado,
}: MarcarProps) {
  const { dados, erro, recarregar } = useDados(buscarCadastros);
  const [quem, setQuem] = useState(cliente ?? null);
  const [escolhido, setEscolhido] = useState(servico ?? "");
  const [aPartirDe, setAPartirDe] = useState(hojeEmSaoPaulo);
  const [aMao, setAMao] = useState(!!quando);
  const [digitado, setDigitado] = useState(quando ?? { dia: "", hora: "" });
  const [tocada, setTocada] = useState<Opcao | null>(null);
  const [novoServico, setNovoServico] = useState(false);
  /** 0 é uma vez só. */
  const [semanas, setSemanas] = useState(0);
  const [datas, setDatas] = useState<Repeticao | null>(null);
  const [recusa, setRecusa] = useState<ErroLido | null>(null);
  const { enviando, falha, campos, setCampos, enviar } = useEnvio();

  const servicos = dados?.servicos ?? [];
  // Só um serviço: já vem escolhido
  const servicoId =
    servicos.find((s) => s.id === escolhido)?.id ??
    (servicos.length === 1 ? servicos[0].id : "");

  const chave =
    quem && servicoId && aPartirDe
      ? `${quem.id} ${servicoId} ${aPartirDe}`
      : null;
  const {
    dados: sugestoes,
    erro: semSugestoes,
    recarregar: buscarDeNovo,
    setDados: setSugestoes,
  } = useDados(
    useCallback(async () => {
      if (!chave) return null;
      const [clienteId, servicoId, aPartirDe] = chave.split(" ");
      const achadas = await apiClient.getSugestoes({
        clienteId,
        servicoId,
        aPartirDe,
      });
      return { chave, ...achadas };
    }, [chave]),
  );
  // Resposta de outro cliente ou serviço não serve
  const atuais = chave && sugestoes?.chave === chave ? sugestoes : null;
  const opcoes = atuais?.opcoes ?? [];
  const escolhida = aMao
    ? null
    : (opcoes.find((o) => o === tocada) ?? opcoes[0] ?? null);
  const lugar = escolhida
    ? { dia: escolhida.dia, hora: escolhida.hora }
    : digitado;

  const aviso = !chave
    ? "Escolha o cliente e o serviço para ver os melhores horários."
    : semSugestoes
      ? "Não deu para buscar os melhores horários. Dá para escolher o dia e a hora."
      : !atuais
        ? "Buscando os melhores horários"
        : !opcoes.length &&
          `Nenhum espaço livre até ${diaComSemana(atuais.ate)}.`;

  const marcar = async (mesmoAssim = false) => {
    const erros: Record<string, string> = conferirQuando(lugar);
    if (!quem) erros.clienteId = "Escolha o cliente na lista.";
    if (!servicoId) erros.servicoId = "Escolha o serviço.";
    setCampos(erros);
    if (!quem || Object.keys(erros).length) return;

    setRecusa(null);
    if (semanas) {
      await enviar(async () => {
        const pedido = {
          clienteId: quem.id,
          servicoId,
          primeiroDia: lugar.dia,
          hora: lugar.hora,
          intervaloSemanas: semanas,
        };
        setDatas({ pedido, ...(await apiClient.simularSerie(pedido)) });
      });
      return;
    }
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
    // Ocuparam no meio do caminho: as opções velhas dão lugar às novas
    if (outro && chave && sugestoes)
      setSugestoes({
        ...sugestoes,
        chave,
        opcoes: (erro.dados?.opcoes as Opcao[]) ?? [],
      });
  };

  if (datas)
    return (
      <Repetir
        nome={quem!.nome}
        repeticao={datas}
        onClose={() => setDatas(null)}
        onMarcado={onMarcado}
      />
    );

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
        <Campo rotulo="A partir de">
          {(l) => (
            <input
              {...l}
              type="date"
              min={hojeEmSaoPaulo()}
              value={aPartirDe}
              onChange={(e) => setAPartirDe(e.target.value)}
            />
          )}
        </Campo>
        <Opcoes
          titulo="Melhores horários"
          opcoes={opcoes}
          escolhida={escolhida}
          onEscolher={(o) => {
            setTocada(o);
            setAMao(!o);
          }}
          aMao="Outro dia e hora"
          aviso={
            aviso && (
              <>
                {aviso}{" "}
                {semSugestoes && (
                  <button
                    type="button"
                    className="ligacao"
                    onClick={buscarDeNovo}
                  >
                    Tentar de novo
                  </button>
                )}
              </>
            )
          }
        />
        {!escolhida && (
          <Quando
            valor={digitado}
            erros={campos}
            onChange={(valor) => {
              setAMao(true);
              setDigitado(valor);
            }}
          />
        )}
        <Campo rotulo="Repetir">
          {(l) => (
            <select
              {...l}
              value={semanas}
              onChange={(e) => setSemanas(Number(e.target.value))}
            >
              <option value={0}>Não repetir</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {cada(n)[0].toUpperCase() + cada(n).slice(1)}
                </option>
              ))}
            </select>
          )}
        </Campo>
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
          parado={semanas ? "Ver as datas" : "Marcar"}
          andando={semanas ? "Conferindo" : "Marcando"}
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
