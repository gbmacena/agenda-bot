# Cabe Aí

Agenda para quem trabalha com hora marcada. Quando o profissional não pode atender um dia, o sistema encontra um novo horário para cada cliente e prepara a mensagem para enviar.

O projeto ainda não está publicado. Para testar, siga [Como rodar](#como-rodar).

![Agenda da semana com os horários marcados e os próximos atendimentos](./previews/dashboard.png)

## Telas

### Não vou atender

![Oito clientes de quinta-feira, com o novo horário sugerido para seis deles e o motivo de cada sugestão](./previews/reschedule.png)

### Link do cliente

![No celular, o cliente vê a vaga reservada, escolhe outra e confirma](./previews/client-link.png)

## O que faz

- Sugere até três horários ao marcar, com o motivo de cada um
- Fecha um dia e propõe um novo lugar para todos os clientes de uma vez
- Reserva a vaga e gera um link para o cliente confirmar ou escolher outra, sem login
- Mostra quem pode adiantar o horário quando alguém desmarca
- Repete o horário de clientes fixos, a cada uma até quatro semanas
- Mostra ocupação, perdas com faltas e desmarcações, melhores clientes e quem parou de vir

## Como funciona

1. O profissional abre "Não vou atender" e escolhe o dia. Nada é gravado ainda.
2. A API lê a agenda, e o motor escolhe um lugar para cada cliente olhando todos juntos.
3. O profissional confere, troca o que quiser e confirma. A API fecha o dia e reserva as vagas na mesma transação.
4. O site abre o WhatsApp do profissional com a mensagem e o link prontos. Quem envia é ele.
5. O cliente confirma ou escolhe outro horário, e o painel mostra a resposta.

[Desenho da arquitetura](./docs/arquitetura.svg)

## Decisões técnicas

- **Dois pedidos não ocupam o mesmo horário.** Conferir e gravar acontecem com a agenda da conta travada, e uma restrição no PostgreSQL recusa horários que se cruzam.
- **O dia fechado é resolvido em conjunto.** Encaixar um cliente por vez pode gastar com o primeiro a única vaga que servia ao segundo.
- **A reserva é uma linha na tabela de horários.** Assim a mesma restrição protege a vaga separada e a vaga marcada.
- **Não há tarefa agendada.** Reservas vencidas e datas de clientes fixos são acertadas na próxima gravação, porque a hospedagem gratuita dorme.
- **O banco guarda só o hash do link.** Quem copiar o banco não consegue abrir a página de um cliente.
- **Preço e expediente guardam o valor da época.** Mudar o preço hoje não altera os números do mês passado.

## Tecnologias

- **Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS, React Hook Form e Zod
- **Backend:** NestJS 11, Prisma, PostgreSQL 16, JWT e bcrypt
- **Testes:** Jest, Vitest e Playwright

## Como rodar

### Com Docker

```bash
docker compose up --build
```

O site abre em `http://localhost:3001` e a documentação da API em `http://localhost:3000/api`.

### Sem Docker

Você precisa do Node.js 20.19 ou mais novo e do PostgreSQL 16.

```bash
cd backend
npm install
cp .env.example .env
# Preencha o .env
npx prisma migrate deploy
npm run demo
npm run start:dev
```

Em outro terminal:

```bash
cd frontend
npm install
npm run dev -- -p 3001
```

O `npm run demo` cria uma agenda de exemplo. Entre com `marina@exemplo.com` e a senha `demonstracao`. Se a API estiver em outro endereço, informe em `NEXT_PUBLIC_API_URL`.

## Testes

```bash
cd backend
npm test
# Os dois abaixo usam um banco separado, com "test" no nome
export TEST_DATABASE_URL="postgresql://user:password@localhost:5432/cabeai_testes"
npm run test:banco
npm run test:e2e

cd ../frontend
npm test
npm run test:navegador
```

O GitHub Actions roda tudo a cada push.

## Licença

MIT. Veja o arquivo [LICENSE](./LICENSE).
