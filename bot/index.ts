import "dotenv/config";
import { Client, LocalAuth, Message } from "whatsapp-web.js";
import axios, { AxiosResponse } from "axios";
import * as qrcode from "qrcode-terminal";

interface IApiService {
  sendMessage(
    phoneNumber: string,
    message: string,
  ): Promise<{ success: boolean; response?: string }>;
}

class ApiService implements IApiService {
  private apiUrl: string;
  private apiKey: string;

  constructor(apiUrl: string, apiKey: string) {
    this.apiUrl = apiUrl;
    this.apiKey = apiKey;
  }

  async sendMessage(
    phoneNumber: string,
    message: string,
  ): Promise<{ success: boolean; response?: string }> {
    try {
      const payload = { phoneNumber, message };
      console.log("Enviando payload:", JSON.stringify(payload));
      const response: AxiosResponse = await axios.post(
        `${this.apiUrl}/bot/message`,
        payload,
        {
          timeout: 15000,
          headers: {
            "Content-Type": "application/json",
            "x-bot-key": this.apiKey,
          },
        },
      );

      if (response.data.success && response.data.data?.success) {
        return { success: true, response: response.data.data.response };
      }
      return { success: false };
    } catch (error: any) {
      console.error("Erro na API:", error.message);
      return { success: false };
    }
  }
}

class MessageHandler {
  private client: Client;
  private apiService: IApiService;

  constructor(client: Client, apiService: IApiService) {
    this.client = client;
    this.apiService = apiService;
  }

  async handle(message: Message): Promise<void> {
    if (!this.isValidMessage(message)) return;

    const phoneNumber = this.extractPhoneNumber(message.from);
    if (!phoneNumber) {
      console.error("Failed to extract phone number from:", message.from);
      return;
    }

    const text = message.body.trim();

    console.log(`Recebido de ${phoneNumber}: ${text}`);

    try {
      console.log(
        `Enviando para API: phoneNumber=${phoneNumber}, message=${text}`,
      );
      const apiResponse = await this.apiService.sendMessage(phoneNumber, text);
      const reply =
        apiResponse.success && apiResponse.response
          ? apiResponse.response
          : "Erro ao processar sua mensagem.";

      await this.client.sendMessage(message.from, reply, { sendSeen: false });
    } catch (error) {
      console.error("Erro ao processar mensagem:", error);
      await this.sendErrorMessage(message.from);
    }
  }

  private isValidMessage(message: Message): boolean {
    const valid = !!(
      message.from &&
      !message.fromMe &&
      !message.from.includes("@g.us") &&
      message.body?.trim()
    );
    if (!valid) {
      console.log(
        `Mensagem inválida: from=${message.from}, body=${message.body}, fromMe=${message.fromMe}`,
      );
    }
    return valid;
  }

  private extractPhoneNumber(from: string): string {
    if (!from || typeof from !== "string") {
      console.error("Inválido from:", from);
      return "";
    }

    let phoneNumber = from.replace("@c.us", "").replace("@s.whatsapp.net", "");

    phoneNumber = phoneNumber.replace(/\D/g, "");

    if (!phoneNumber.startsWith("55") && phoneNumber.length >= 10) {
      phoneNumber = "55" + phoneNumber;
    }

    console.log(`Original: ${from} -> Extraído: ${phoneNumber}`);
    return phoneNumber;
  }

  private async sendErrorMessage(to: string): Promise<void> {
    try {
      await this.client.sendMessage(to, "Erro interno. Tente novamente.", {
        sendSeen: false,
      });
    } catch {}
  }
}

class WhatsAppBot {
  private client: Client;
  private messageHandler: MessageHandler;

  constructor(apiUrl: string, apiKey: string) {
    this.client = new Client({
      authStrategy: new LocalAuth(),
      puppeteer: {
        headless: false,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--disable-gpu",
        ],
      },
    });

    const apiService = new ApiService(apiUrl, apiKey);
    this.messageHandler = new MessageHandler(this.client, apiService);

    this.registerEvents();
  }

  private registerEvents(): void {
    this.client.on("qr", (qr) => {
      console.log("Escaneie o Código QR");
      qrcode.generate(qr, { small: true });
    });

    this.client.on("ready", () => {
      console.log("Bot conectado e pronto");
    });

    this.client.on("message", async (message) => {
      await this.messageHandler.handle(message);
    });

    this.client.on("disconnected", (reason) => {
      console.error("Desconectado:", reason);
    });
  }

  async start(): Promise<void> {
    console.log("Iniciando bot");
    await this.client.initialize();
  }

  async stop(): Promise<void> {
    console.log("Parando bot");
    await this.client.destroy();
  }
}

async function main() {
  const apiUrl = process.env.API_URL || "http://localhost:3000";
  const apiKey = process.env.BOT_API_KEY;
  if (!apiKey) {
    throw new Error("Configure BOT_API_KEY no .env, com o mesmo valor da API.");
  }
  const bot = new WhatsAppBot(apiUrl, apiKey);

  process.on("SIGINT", async () => {
    await bot.stop();
    process.exit(0);
  });

  await bot.start();
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Erro fatal:", err);
    process.exit(1);
  });
}

export default WhatsAppBot;
