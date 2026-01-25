# 📅 AgendaBot - Sistema de Agendamento WhatsApp

Um sistema completo de agendamento automatizado via WhatsApp, desenvolvido com tecnologias modernas para facilitar o gerenciamento de horários e clientes.

## � Previews

### Tela Principal

![Landing Page Preview](./previews/landing-page.png)

### Dashboard Administrativo

![Dashboard Preview](./previews/dashboard.png)

## �🚀 Tecnologias Utilizadas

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

### Para Clientes

- ✅ Agendamento via WhatsApp
- ✅ Consulta de agendamentos
- ✅ Cancelamento de agendamentos
- ✅ Interface conversacional intuitiva

### Para Administradores

- ✅ Dashboard completo
- ✅ Visualização de agendamentos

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
2. Envie "Oi" para qualquer número não cadastrado
3. Receba instruções para criar conta
4. Após cadastro, use comandos como:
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
