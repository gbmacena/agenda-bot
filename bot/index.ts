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

    const text = message.body.trim();

    try {
      const phoneNumber = this.extractPhoneNumber(
        await this.findPhoneId(message.from),
      );
      if (!phoneNumber) {
        if (message.from.endsWith("@lid")) {
          await this.sendErrorMessage(message.from);
        }
        return;
      }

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
    return !!(
      message.from &&
      !message.fromMe &&
      !/@(g\.us|broadcast)$/.test(message.from) &&
      message.body?.trim()
    );
  }

  /** O WhatsApp pode mandar um código interno (@lid) no lugar do telefone. */
  private async findPhoneId(from: string): Promise<string> {
    if (/@(c\.us|s\.whatsapp\.net)$/.test(from)) return from;

    const [contact] = from.endsWith("@lid")
      ? await this.client.getContactLidAndPhone([from])
      : [];
    if (!contact?.pn) {
      console.warn(
        `Mensagem não atendida: remetente sem telefone (@${from.split("@")[1]})`,
      );
      return "";
    }
    return contact.pn;
  }

  private extractPhoneNumber(from: string): string {
    const phoneNumber = from.split("@")[0].replace(/\D/g, "");

    if (!phoneNumber.startsWith("55") && phoneNumber.length >= 10) {
      return "55" + phoneNumber;
    }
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
