# 📅 AgendaBot - Sistema de Agendamento WhatsApp

Um sistema completo de agendamento automatizado via WhatsApp, desenvolvido com tecnologias modernas para facilitar o gerenciamento de horários e clientes.

## 🖼️ Telas

### Página inicial

![Página inicial: a conversa com o bot vira horário na agenda](./previews/landing-page.png)

### Painel da semana

![Painel com os horários da semana e os próximos atendimentos](./previews/dashboard.png)

## 🚀 Tecnologias utilizadas

### Frontend

- **Next.js 16** - Framework React com App Router
- **TypeScript** - Tipagem estática
- **Tailwind CSS** - Framework CSS utilitário
- **shadcn/ui** - Componentes UI acessíveis
- **React Hook Form** - Gerenciamento de formulários
- **Zod** - Validação de dados

### Backend

- **NestJS** - Framework Node.js para APIs
- **Prisma** - ORM para banco de dados
- **PostgreSQL** - Banco de dados relacional
- **JWT** - Autenticação segura
- **bcrypt** - Hashing de senhas

### Bot WhatsApp

- **whatsapp-web.js** - Cliente WhatsApp Web
- **Puppeteer** - Navegador que o whatsapp-web.js controla
- **TypeScript** - Tipagem

### Infraestrutura

- **Jest** - Testes unitários
- **GitHub Actions** - Testes, lint e build a cada push
- **ESLint** - Linting de código

## 📋 Funcionalidades

### No WhatsApp

Quem conversa com o bot é o dono da agenda, pelo número cadastrado na conta.

- ✅ Marcar horário respondendo cliente, serviço, data, hora e duração
- ✅ Recusar horário que cruza com outro já marcado
- ✅ Consultar os próximos agendamentos
- ✅ Cancelar agendamento

### No painel

- ✅ Agenda por dia, semana e mês
- ✅ Próximos horários e detalhes de cada atendimento

## 🏗️ Arquitetura

O bot não toca no banco. Ele recebe a mensagem do WhatsApp e repassa para a API, que guarda em que etapa a conversa está e devolve a resposta. O painel lê a mesma API.

- A API só aceita mensagens do bot com a chave `BOT_API_KEY`, igual nos dois lados.
- Conferir se o horário está livre e gravar acontecem na mesma transação, com a agenda do dono travada. Dois pedidos juntos não marcam o mesmo horário.
- Cancelar muda o status para `CANCELADO` e libera o horário, sem apagar o registro.
- Login e cadastro aceitam até 10 tentativas por minuto de cada IP.

### Estrutura do Projeto

```
agenda-bot/
├── frontend/          # Aplicação Next.js
├── backend/           # API NestJS + Prisma
├── bot/              # Bot WhatsApp
└── README.md         # Este arquivo
```

## 🚀 Como Executar

### Pré-requisitos

- Node.js 20.9 ou mais novo
- PostgreSQL
- Um número de WhatsApp para o bot e outro para você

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

O site abre em `http://localhost:3001`.

### 3. Bot

```bash
cd bot
npm install
cp .env.example .env
# Preencha a BOT_API_KEY com o mesmo valor do backend
npm run dev
# Escaneie o QR Code no terminal
```

## 🔧 Configuração

### Variáveis de Ambiente

#### Backend (.env)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/calendar"
JWT_SECRET="um-texto-longo-e-aleatorio"
BOT_API_KEY="outro-texto-longo-e-aleatorio"
PORT=3000
```

#### Bot (.env)

```env
API_URL="http://localhost:3000"
BOT_API_KEY="o-mesmo-valor-do-backend"
```

#### Frontend (.env.local, opcional)

```env
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

## 🧪 Testes

```bash
cd backend
npm test
```

O GitHub Actions roda os testes e o build do backend, e o lint e o build do frontend, a cada push.

## 📱 Uso do Bot

1. Inicie o bot e escaneie o QR Code
2. Crie sua conta no site com o número do seu WhatsApp
3. Desse número, envie "Oi" para o número conectado ao bot
4. Responda com o número da opção:
   - "1" - Agendar horário
   - "2" - Ver agendamentos
   - "3" - Cancelar agendamento
5. Digite "CANCELAR" em qualquer etapa para voltar ao menu

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.
