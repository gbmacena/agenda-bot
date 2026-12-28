# AgendaBot

Agenda para quem trabalha com hora marcada. O dono marca, consulta e cancela horários conversando com um bot no WhatsApp e vê a semana em um painel no navegador.

O projeto ainda não está publicado. Para testar, siga [Como rodar](#como-rodar).

## Telas

### Página inicial

![Página inicial: a conversa com o bot vira horário na agenda](./previews/landing-page.png)

### Painel da semana

![Painel com os horários da semana e os próximos atendimentos](./previews/dashboard.png)

## O que faz

**No WhatsApp**

- Marca horário perguntando cliente, serviço, data, hora e duração
- Recusa horário que cruza com outro já marcado ou que já passou
- Lista os próximos agendamentos e cancela o escolhido

**No painel**

- Mostra a agenda por dia, semana e mês
- Mostra os próximos horários e os detalhes de cada atendimento

## Como funciona

1. O dono manda uma mensagem para o número do bot, usando o WhatsApp cadastrado na conta.
2. O bot repassa a mensagem para a API. Ele não acessa o banco.
3. A API guarda em que etapa a conversa está, grava o horário e devolve a resposta.
4. O painel lê a mesma API e mostra o horário na agenda.

## Decisões técnicas

- **Dois pedidos juntos não marcam o mesmo horário.** Conferir se está livre e gravar acontecem na mesma transação, com a agenda do dono travada.
- **A API só aceita mensagens do bot.** Os dois lados usam a mesma chave, `BOT_API_KEY`.
- **Cancelar não apaga.** O status vira `CANCELADO`, o horário fica livre e o registro continua no banco.
- **Login e cadastro têm limite.** São até 10 tentativas por minuto de cada IP.

## Tecnologias

- **Frontend:** Next.js 16, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form e Zod
- **Backend:** NestJS, Prisma, PostgreSQL, JWT e bcrypt
- **Bot:** whatsapp-web.js e TypeScript
- **Qualidade:** Jest, ESLint e GitHub Actions

## Como rodar

Você precisa do Node.js 20.9 ou mais novo, do PostgreSQL e de dois números de WhatsApp: um para o bot e outro para você.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Preencha o .env
npx prisma migrate dev
npm run start:dev
```

A API abre em `http://localhost:3000` e a documentação das rotas em `http://localhost:3000/api`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev -- -p 3001
```

O site abre em `http://localhost:3001`. Se a API estiver em outro endereço, informe em `NEXT_PUBLIC_API_URL`.

### 3. Bot

```bash
cd bot
npm install
cp .env.example .env
# Preencha a BOT_API_KEY com o mesmo valor do backend
npm run dev
```

### 4. Primeira conversa

1. Escaneie, com o WhatsApp do bot, o QR Code que aparece no terminal.
2. Crie sua conta no site com o número do seu WhatsApp.
3. Desse número, envie "Oi" para o bot e responda com o número da opção.

Digite "CANCELAR" em qualquer etapa para voltar ao menu.

## Demonstração

```bash
cd backend
npm run demo
```

Cria a conta fictícia `marina@exemplo.com`, senha `demonstracao`, com 8 clientes na próxima quinta. No painel, abra "Não vou atender" e escolha essa quinta. Rodar de novo apaga a conta e cria outra. Não roda com `NODE_ENV=production`.

## Testes

Os testes com banco gravam e apagam. Crie um banco só para eles, com "test" no nome:

```bash
export TEST_DATABASE_URL=postgresql://usuario:senha@localhost:5432/agendabot_testes

cd backend
npm test                 # regras, sem banco
npm run test:banco       # trava, restrição e migração
npm run test:e2e         # a API inteira
npm run medir            # tempo e qualidade do motor de horários

cd ../frontend
npm test
npm run test:navegador   # os dois lados no Chrome
```

O GitHub Actions roda lint, tipos, testes e build a cada push.

## Licença

MIT. Veja o arquivo [LICENSE](./LICENSE).
