"use client";

import { Card } from "@/components/ui/card";
import { MessageCircle, CheckCircle } from "lucide-react";

interface Message {
  id: string;
  text: string;
  sender: "user" | "bot";
  timestamp: string;
}

const demoMessages: Message[] = [
  {
    id: "1",
    text: "Olá! 👋 Sou o assistente de agendamento automático.",
    sender: "bot",
    timestamp: "10:00",
  },
  {
    id: "2",
    text: "Escolha uma opção:\n\n1️⃣ 📅 Agendar horário\n2️⃣ 📋 Ver meus agendamentos\n3️⃣ ❌ Cancelar agendamento\n4️⃣ 📅 Ver horários disponíveis\n\nDigite o número da opção:",
    sender: "bot",
    timestamp: "10:00",
  },
  {
    id: "3",
    text: "1",
    sender: "user",
    timestamp: "10:01",
  },
  {
    id: "4",
    text: 'Perfeito! Vamos agendar um horário. 📅\n\nQual é o nome do cliente?\n\n💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.',
    sender: "bot",
    timestamp: "10:01",
  },
  {
    id: "5",
    text: "João Silva",
    sender: "user",
    timestamp: "10:02",
  },
  {
    id: "6",
    text: 'Cliente anotado! ✂️\n\nAgora me diga qual serviço será realizado:\n\n💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.',
    sender: "bot",
    timestamp: "10:02",
  },
  {
    id: "7",
    text: "Corte de cabelo",
    sender: "user",
    timestamp: "10:03",
  },
  {
    id: "8",
    text: 'Serviço anotado! 📅\n\nAgora me diga a data desejada (formato: DD/MM/AAAA).\nExemplo: 25/01/2026\n\n💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.',
    sender: "bot",
    timestamp: "10:03",
  },
  {
    id: "9",
    text: "25/01/2026",
    sender: "user",
    timestamp: "10:04",
  },
  {
    id: "10",
    text: 'Data anotada! 🕐\n\nAgora me diga o horário desejado (formato: HH:MM).\nExemplo: 14:30\n\n💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.',
    sender: "bot",
    timestamp: "10:04",
  },
  {
    id: "11",
    text: "14:30",
    sender: "user",
    timestamp: "10:05",
  },
  {
    id: "12",
    text: 'Horário anotado! ⏱️\n\nAgora me diga a duração estimada do serviço (em minutos):\n\n💡 Digite "CANCELAR" a qualquer momento para voltar ao menu.',
    sender: "bot",
    timestamp: "10:05",
  },
  {
    id: "13",
    text: "60",
    sender: "user",
    timestamp: "10:06",
  },
];

export function WhatsAppDemo() {
  return (
    <Card className="w-full max-w-md mx-auto bg-gradient-to-b from-green-50 to-green-100 dark:from-green-950 dark:to-green-900 border-green-200 dark:border-green-800 shadow-xl">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 rounded-t-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <MessageCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold">AgendaBot</h3>
            <p className="text-sm opacity-90">Online</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="p-4 space-y-3 max-h-[500px] overflow-y-auto bg-gradient-to-b from-white to-green-50 dark:from-gray-900 dark:to-green-950">
        {demoMessages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] p-3 rounded-2xl text-sm ${
                message.sender === "user"
                  ? "bg-blue-500 text-white rounded-br-md"
                  : "bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-md shadow-sm"
              }`}
            >
              <p className="whitespace-pre-line">{message.text}</p>
              <p
                className={`text-xs mt-1 ${
                  message.sender === "user"
                    ? "text-blue-100"
                    : "text-gray-500 dark:text-gray-400"
                }`}
              >
                {message.timestamp}
              </p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
