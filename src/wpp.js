import "dotenv/config";
import pkg from "whatsapp-web.js";
const { Client, LocalAuth } = pkg;
import qrcode from "qrcode-terminal";
import { dbSetup } from "./db.js";
import { chat } from "./assistant.js";

// Usando 'LocalAuth' para salvar a sessão e não precisar escanear o QR Code toda vez
const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true, args: ["--no-sandbox"] },
});

console.log("Iniciando o cliente...");

// Evento disparado quando o QR Code é gerado
client.on("qr", (qr) => {
  console.log("QR Code recebido, escaneie com seu celular:");
  // Gera o QR Code para ser exibido no terminal
  qrcode.generate(qr, { small: true });
});

// Evento disparado quando o cliente está autenticado e pronto para uso
client.on("ready", () => {
  console.log("Cliente está pronto e conectado!");
  // Garante que o banco de dados seja configurado ao iniciar o bot
  dbSetup(process.env.ADMIN_SESSION_ID, process.env.ADMIN_NAME);
});

// Evento principal: disparado toda vez que uma nova mensagem é recebida
client.on("message_create", async (message) => {
  // Ignora mensagens de status ou de grupos para evitar loops
  if (
    message.from === "status@broadcast" ||
    message.isStatus ||
    message.from.endsWith("@g.us")
  ) {
    return;
  }

  // Evita que o bot responda a si mesmo
  if (message.fromMe) {
    return;
  }

  console.log(`Mensagem recebida de ${message.from}: ${message.body}`);

  // try {
  //   const sessionId = message.from.split('@')[0]; // Usa o número de telefone como ID da sessão
  //   console.log(`ID da sessão: ${sessionId}`);
  //   const assistantResponse = await chat(sessionId, message.body);
  //   await client.sendMessage(message.from, assistantResponse);
  //   console.log(`Resposta enviada para ${message.from}: ${assistantResponse}`);
  // } catch (error) {
  //   console.error('Erro ao processar a mensagem com o assistente:', error);
  //   await client.sendMessage(message.from, 'Desculpe, ocorreu um erro ao processar sua mensagem.');
  // }
});

client.initialize();
