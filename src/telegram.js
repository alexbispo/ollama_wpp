import "dotenv/config";
import { Bot, GrammyError, HttpError } from "grammy";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

if (!TELEGRAM_BOT_TOKEN) {
  console.error(
    "Erro: A variável de ambiente TELEGRAM_BOT_TOKEN não está definida"
  );
}

const bot = new Bot(TELEGRAM_BOT_TOKEN);

bot.command("start", (ctx) => {
  const user = ctx.from;

  ctx.reply(`Olá, ${user.first_name}! Respondendo ao comando start!`);
});

bot.on("message:text", (ctx) => {
  const user = ctx.from;

  ctx.reply(`Olá ${user.first_name} respondendo a qualquer mensagem!`);
});

bot.catch((err) => {
  const ctx = err.ctx;
  console.error(
    `Erro ao processar atualização para o chat ${ctx.chat.id}:`,
    err.error
  );

  const e = err.error;
  if (e instanceof GrammyError) {
    console.error("Erro na API do Telegram:", e.description);
  } else if (e instanceof HttpError) {
    console.error("Erro de conexão HTTP:", e.message);
  } else {
    console.error("Erro desconhecido:", e);
  }
});

bot.start();

console.log("Bot iniciado com sucesso! Pressione Ctrl+C para parar.");
