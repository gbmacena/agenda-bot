export const MESSAGES = {
  WELCOME: `Olá! 👋 Sou o agenda bot seu assistente de agendamento automático.

Escolha uma opção:
1️⃣ 📅 Agendar horário
2️⃣ 📋 Ver meus agendamentos
3️⃣ ❌ Cancelar agendamento
0️⃣ 🚪 Sair

Digite o número da opção:`,

  MAIN_MENU: `Olá! 👋 Sou o agenda bot seu assistente de agendamento automático.

Escolha uma opção:
1️⃣ 📅 Agendar horário
2️⃣ 📋 Ver meus agendamentos
3️⃣ ❌ Cancelar agendamento

Digite o número da opção:`,

  INVALID_OPTION: `❌ Opção inválida. Por favor, digite um número válido.`,

  REQUEST_CLIENT_NAME: `Perfeito! Vamos agendar um horário. 📅

Qual é o nome do cliente?

💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.`,

  REQUEST_SERVICE: `Cliente anotado! 📱

Agora me diga qual serviço será realizado:

💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.`,

  REQUEST_DATE: `Serviço anotado! 📅

Agora me diga a data desejada (formato: DD/MM/AAAA).
Exemplo: 25/01/2026

💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.`,

  INVALID_DATE: `❌ Formato de data inválido. Use o formato DD/MM/AAAA (exemplo: 25/01/2026).`,

  REQUEST_TIME: `Data confirmada! 🕐

Agora me diga o horário desejado (formato: HH:MM).
Exemplo: 14:30

Horário comercial: 08:00 às 18:00

💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.`,

  INVALID_TIME: `❌ Formato de horário inválido. Use o formato HH:MM (exemplo: 14:30).`,

  REQUEST_DURATION: `Horário confirmado! ⏱️

Quanto tempo vai durar o atendimento?
• Digite em minutos (ex: 30, 30m) ou horas (ex: 1h, 1h30)
• Exemplo: 45 ou 1h

💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.`,

  INVALID_DURATION: `❌ Duração inválida. Digite em minutos (ex: 30, 30m) ou horas (ex: 1h, 1h30), até 10h.`,

  DURATION_TOO_LONG: `❌ O atendimento precisa terminar no mesmo dia. Digite uma duração menor.`,

  CONFIRMATION: (data: {
    clientName: string;
    phoneNumber: string;
    service: string;
    date: string;
    time: string;
    duration: number;
  }) => `🎉 CONFIRMAÇÃO DO AGENDAMENTO

📅 Data: ${data.date}
🕐 Horário: ${data.time}
👤 Cliente: ${data.clientName}
✂️ Serviço: ${data.service}
⏱️ Duração: ${data.duration} minutos

1️⃣ ✅ Confirmar agendamento
2️⃣ ❌ Cancelar e voltar ao menu

Digite 1 para confirmar ou 2 para cancelar:`,

  SCHEDULE_CREATED: `✅ Agendamento criado com sucesso!`,

  SCHEDULE_FAILED: `❌ Erro ao criar agendamento. Tente novamente.`,

  VIEW_SCHEDULES_MENU: `📋 Ver agendamentos

1️⃣ 📅 Ver todos os meus agendamentos
0️⃣ 🔙 Voltar ao menu principal

Digite o número da opção:`,

  NO_SCHEDULES_FOUND: `Você não tem agendamentos futuros.`,

  SCHEDULES_LIST: (
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ) => {
    if (schedules.length === 0) {
      return MESSAGES.NO_SCHEDULES_FOUND;
    }

    const list = schedules
      .map(
        (schedule, index) =>
          `${index + 1}. 📅 ${schedule.date} ${schedule.time}\n👤 ${schedule.clientName}\n✂️ ${schedule.service}`,
      )
      .join('\n\n');

    return `📋 Seus próximos agendamentos:\n\n${list}`;
  },

  SCHEDULES_LIST_WITH_ID: (
    schedules: Array<{
      id: string;
      clientName: string;
      service: string;
      date: string;
      time: string;
      duration: number;
    }>,
  ) => {
    if (schedules.length === 0) {
      return MESSAGES.NO_SCHEDULES_FOUND;
    }

    const list = schedules
      .map(
        (schedule) =>
          `🆔 ${schedule.id}\n📅 ${schedule.date} ${schedule.time}\n👤 ${schedule.clientName}\n✂️ ${schedule.service}`,
      )
      .join('\n\n');

    return `📋 Seus próximos agendamentos:\n\n${list}`;
  },

  REQUEST_SCHEDULE_ID: `❌ Cancelar agendamento

Digite o ID do agendamento que deseja cancelar:

💡 Digite "CANCELAR" para voltar ao menu.`,

  INVALID_SCHEDULE_ID: `❌ ID inválido. Digite apenas números ou "CANCELAR" para voltar.`,

  SCHEDULE_CANCELLED: `✅ Agendamento cancelado com sucesso!`,

  SCHEDULE_NOT_FOUND: `❌ Agendamento não encontrado ou você não tem permissão para cancelá-lo.`,

  CANCEL_FAILED: `❌ Erro ao cancelar agendamento. Tente novamente.`,

  BACK_TO_MAIN_MENU: `\n\nDigite qualquer mensagem para voltar ao menu principal.`,

  GOODBYE: `👋 Até logo! Obrigado por usar nosso sistema.`,

  ERROR: '❌ Desculpe, ocorreu um erro. Tente novamente mais tarde.',

  INVALID_NAME: `❌ Nome muito curto. Digite o nome completo do cliente.`,

  INVALID_SERVICE: `❌ Serviço muito curto. Digite uma descrição do serviço.`,

  DATE_NOT_FUTURE: `❌ A data deve ser futura. Escolha uma data a partir de hoje.`,

  TIME_NOT_BUSINESS_HOURS: `❌ Horário fora do expediente. Use entre 08:00 e 18:00.`,

  TIME_ALREADY_PASSED: `❌ Este horário já passou. Escolha um horário mais tarde ou digite "CANCELAR" para voltar ao menu.`,

  SCHEDULE_CONFLICT: `❌ Este horário já está ocupado. Por favor, escolha outro horário ou data.`,
} as const;
