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
- **Puppeteer** - Automação de navegador
- **TypeScript** - Tipagem

### Infraestrutura

- **Jest** - Testes unitários e de integração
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

O projeto segue os princípios **SOLID** e **Clean Code**:

- **Single Responsibility**: Cada módulo tem uma responsabilidade única
- **Open/Closed**: Código extensível sem modificações
- **Liskov Substitution**: Subtipos substituíveis
- **Interface Segregation**: Interfaces específicas
- **Dependency Inversion**: Dependências abstratas

### Estrutura do Projeto

```
calendar/
├── frontend/          # Aplicação Next.js
├── backend/           # API NestJS + Prisma
├── bot/              # Bot WhatsApp
└── README.md         # Este arquivo
```

## 🚀 Como Executar

### Pré-requisitos

- Node.js 18+
- PostgreSQL
- WhatsApp Web (para o bot)

### 1. Backend

```bash
cd backend
npm install
# Configure o .env com DATABASE_URL
npx prisma migrate dev
npm run start:dev
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

### 3. Bot

```bash
cd bot
npm install
npm run dev
# Escaneie o QR Code no terminal
```

## 🔧 Configuração

### Variáveis de Ambiente

#### Backend (.env)

```env
DATABASE_URL="postgresql://user:password@localhost:5432/calendar"
JWT_SECRET="your-super-secret-jwt-key"
PORT=3000
```

#### Bot (.env)

```env
API_URL="http://localhost:3000"
```

## 🧪 Testes

### Backend

```bash
cd backend
npm test
```

### Frontend

```bash
cd frontend
npm run test
```

## 📱 Uso do Bot

1. Inicie o bot e escaneie o QR Code
2. Crie sua conta no site com o número do seu WhatsApp
3. Desse número, envie "Oi" para o número conectado ao bot
4. Responda com o número da opção:
   - "1" - Agendar horário
   - "2" - Ver agendamentos
   - "3" - Cancelar agendamento

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch (`git checkout -b feature/nova-feature`)
3. Commit suas mudanças (`git commit -m 'Adiciona nova feature'`)
4. Push para a branch (`git push origin feature/nova-feature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto está sob a licença MIT. Veja o arquivo `LICENSE` para mais detalhes.
