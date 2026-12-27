import Link from "next/link";
import { Logo } from "@/components/logo";
import { SemanaDeExemplo } from "@/components/landing/semana";
import "./dashboard/painel.css";
import "./inicial.css";

const BOT = "https://wa.me/5583991647073";

const CONVERSA = [
  ["Qual é o nome do cliente?", "João Silva"],
  ["Agora me diga qual serviço será realizado:", "Visita técnica"],
  ["Agora me diga a data desejada", "09/12/2026"],
  ["Agora me diga o horário desejado", "14:30"],
  ["Quanto tempo vai durar o atendimento?", "1h"],
];

const MENU = [
  ["1", "Agendar horário", "Ele faz as cinco perguntas e pede sua confirmação antes de marcar."],
  ["2", "Ver meus agendamentos", "Ele manda os próximos horários, com data, cliente e serviço."],
  ["3", "Cancelar agendamento", "Ele lista os próximos e você responde com o número do que saiu."],
];

export default function Home() {
  return (
    <div className="inicial">
      <section className="abertura">
        <header className="abertura-topo">
          <Link href="/" aria-label="AgendaBot, página inicial">
            <Logo />
          </Link>
          <Link href="/auth/login" className="ligacao">
            Entrar
          </Link>
        </header>

        <div className="abertura-fala">
          <h1>Você responde no WhatsApp. O horário entra na agenda.</h1>
          <p>
            O AgendaBot pergunta cliente, serviço, data, hora e duração. Você
            confirma e o atendimento aparece no seu painel.
          </p>
          <div className="acoes">
            <Link href="/auth/register" className="botao">
              Criar conta
            </Link>
            <a
              href={BOT}
              target="_blank"
              rel="noopener noreferrer"
              className="ligacao"
            >
              Conversar com o bot
            </a>
          </div>
        </div>

        <dl className="conversa" aria-label="Conversa de exemplo com o bot">
          {CONVERSA.map(([pergunta, resposta]) => (
            <div key={pergunta}>
              <dt>{pergunta}</dt>
              <dd>{resposta}</dd>
            </div>
          ))}
        </dl>

        <div className="tarde" aria-label="Agenda de exemplo, quarta, 9 de dezembro">
          <p className="tarde-dia">Quarta, 9 de dezembro</p>
          <ol aria-hidden>
            {["12:00", "13:00", "14:00", "15:00", "16:00"].map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          <div className="tarde-balao outro" style={{ "--de": 1, "--dura": 0.75 } as React.CSSProperties}>
            <b>13:00</b> Paula Andrade
          </div>
          <div className="tarde-balao novo" style={{ "--de": 2.5, "--dura": 1 } as React.CSSProperties}>
            <b>14:30</b>
            <strong>João Silva</strong>
            <span>Visita técnica, 1h</span>
          </div>
          <div className="tarde-balao outro" style={{ "--de": 3.75, "--dura": 1 } as React.CSSProperties}>
            <b>15:45</b> Helena Moura
          </div>
        </div>
      </section>

      <section className="ocupado">
        <div>
          <h2>Dois clientes não cabem no mesmo horário</h2>
          <p>
            Antes de marcar, o bot compara o começo e a duração com o que já
            está na agenda. Se um pedaço cair em cima de outro atendimento,
            ele pede outra hora.
          </p>
        </div>
        <div className="choque" role="img" aria-label="João Silva das 14:30 às 15:30. Um pedido para as 15:00 não entra, porque o horário está ocupado.">
          <div className="choque-marcado">
            <b>14:30</b>
            <strong>João Silva</strong>
          </div>
          <div className="choque-pedido">
            <b>15:00</b>
            <strong>Renato Queiroz</strong>
          </div>
          <p className="choque-aviso">
            Este horário já está ocupado. Por favor, escolha outro horário ou
            data.
          </p>
        </div>
      </section>

      <section className="menu">
        <h2>Um número por mensagem</h2>
        <ul>
          {MENU.map(([n, nome, texto]) => (
            <li key={n}>
              <span className="menu-numero">{n}</span>
              <div className="menu-resposta">
                <h3>{nome}</h3>
                <p>{texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="semana">
        <h2>No painel, quanto mais longo o atendimento, maior o balão</h2>
        <p>Veja por dia, semana ou mês. O balão mais forte é o de hoje.</p>
        <SemanaDeExemplo />
      </section>

      <section className="comecar">
        <h2>Cadastre o número que você já usa</h2>
        <p>
          O bot reconhece a sua conta pelo número do WhatsApp. Depois do
          cadastro, mande um oi para ele e responda 1.
        </p>
        <div className="acoes">
          <Link href="/auth/register" className="botao">
            Criar conta
          </Link>
          <a
            href={BOT}
            target="_blank"
            rel="noopener noreferrer"
            className="ligacao"
          >
            Conversar com o bot
          </a>
        </div>
        <footer>
          <Logo />
          <span>2026</span>
        </footer>
      </section>
    </div>
  );
}
