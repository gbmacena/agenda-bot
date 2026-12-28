import Link from "next/link";
import { Logo } from "@/components/logo";
import { SemanaDeExemplo } from "@/components/landing/semana";
import "./dashboard/painel.css";
import "./inicial.css";

const OPCOES = [
  ["14:00", "Sexta, 15 de janeiro", "É quando Paula costuma vir."],
  ["13:15", "Quarta, 13 de janeiro", "Encosta no horário das 14:00, sem deixar buraco."],
  ["10:30", "Segunda, 18 de janeiro", "Preenche o espaço inteiro entre 10:30 e 11:15."],
];

/** Sextas de 2027. A de 26 de março é feriado de verdade. */
const DATAS: [dia: string, hora: string, nota?: string][] = [
  ["5 mar", "14:00"],
  ["12 mar", "14:00"],
  ["19 mar", "16:00", "Só nesta semana"],
  ["26 mar", "Feriado", "Fica de fora"],
  ["2 abr", "14:00"],
  ["9 abr", "14:00"],
];

const lugar = (de: number, dura: number) =>
  ({ "--de": de, "--dura": dura }) as React.CSSProperties;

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
          <h1>
            Não vai atender quinta? Cada cliente já tem outro horário separado.
          </h1>
          <p>
            A agenda acha o melhor lugar para cada um, guarda a vaga e escreve a
            mensagem. Você só envia.
          </p>
          <div className="acoes">
            <Link href="/auth/register" className="botao">
              Criar conta
            </Link>
          </div>
        </div>

        <ul className="conversa" aria-label="Mensagem de exemplo, escrita pela agenda e enviada por você">
          <li data-de="cliente">Até quinta, às 14:30!</li>
          <li data-de="voce">
            Oi, Paula! Não vou conseguir atender na quinta, 14/01, às 14:30.
            Separei sexta, 15/01, às 14:30 para você. Confirme ou escolha outro
            horário:
            <span>agenda.exemplo/remarcar</span>
          </li>
        </ul>

        <div className="tarde" role="group" aria-label="Agenda de exemplo, sexta, 15 de janeiro">
          <p className="tarde-dia">Sexta, 15 de janeiro</p>
          <ol aria-hidden>
            {["12:00", "13:00", "14:00", "15:00", "16:00"].map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ol>
          <div className="tarde-balao outro" style={lugar(1, 0.75)}>
            <b>13:00</b> Débora Lins, que era quinta
          </div>
          <div className="tarde-balao novo" style={lugar(2.5, 1)}>
            <b>14:30</b>
            <strong>Paula Andrade</strong>
            <span>Confirmou pelo link</span>
          </div>
          <div className="tarde-balao outro" style={lugar(3.75, 1)}>
            <b>15:45</b> Tainá Ribeiro, que era quinta
          </div>
        </div>
      </section>

      <section className="vaga">
        <div>
          <h2>Alguém desmarcou? Veja quem pode adiantar</h2>
          <p>
            A agenda procura quem está marcado para depois e cabe na vaga que
            abriu. A mensagem já vem pronta, e você move quem responder.
          </p>
        </div>
        <div className="troca">
          <div className="troca-vaga">
            <b>14:00</b>
            <strong>Vaga na quinta</strong>
          </div>
          <div className="troca-quem">
            <b>14:00</b>
            <strong>Caio Menezes, na sexta</strong>
          </div>
          <p className="troca-mensagem">
            Oi, Caio! Abriu um horário na quinta, 14/01, às 14:00. Quer adiantar
            o seu de sexta, 15/01, às 14:00?
          </p>
        </div>
      </section>

      <section className="melhores">
        <h2>Ao marcar, três horários com o motivo de cada um</h2>
        <ul>
          {OPCOES.map(([hora, dia, motivo]) => (
            <li key={dia}>
              <span className="melhores-hora">{hora}</span>
              <div className="melhores-motivo">
                <h3>{dia}</h3>
                <p>{motivo}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="semana">
        <h2>A quinta fechou, e a semana continua inteira</h2>
        <p>
          Quanto mais longo o atendimento, maior o balão. Veja por dia, semana
          ou mês.
        </p>
        <SemanaDeExemplo />
      </section>

      <section className="fixos">
        <div>
          <h2>Quem vem toda semana, você marca uma vez</h2>
          <p>
            Repita a cada 1, 2, 3 ou 4 semanas. Feriado e horário ocupado
            aparecem antes de marcar, e mudar uma data não mexe nas outras.
          </p>
        </div>
        <div>
          <p className="fixos-regra">Paula Andrade, toda sexta, 14:00</p>
          <ol className="fixos-datas">
            {DATAS.map(([dia, hora, nota]) => (
              <li key={dia} data-nota={!!nota}>
                <span>{dia}</span>
                <b>{hora}</b>
                {nota && <small>{nota}</small>}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="comecar">
        <h2>Comece pelos serviços que você oferece</h2>
        <p>
          A duração de cada um é o que diz onde o cliente cabe. Depois é só
          marcar o primeiro horário. Nada é enviado sem você.
        </p>
        <div className="acoes">
          <Link href="/auth/register" className="botao">
            Criar conta
          </Link>
          <Link href="/auth/login" className="ligacao">
            Já tenho conta
          </Link>
        </div>
        <footer>
          <Logo />
          <span>2026</span>
        </footer>
      </section>
    </div>
  );
}
