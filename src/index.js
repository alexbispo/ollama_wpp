import "dotenv/config";
import readline from "node:readline";
import { dbSetup } from "./db.js";
import { chat } from "./assistant.js";

dbSetup(process.env.ADMIN_SESSION_ID, process.env.ADMIN_NAME);

// Cria a interface para ler do terminal (stdin) e escrever no terminal (stdout)
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

/**
 * Função auxiliar que transforma o rl.question baseado em callback
 * em uma função baseada em Promise, para que possamos usar await.
 */
function perguntar(texto) {
  return new Promise((resolve) => {
    rl.question(texto, (entrada) => resolve(entrada));
  });
}

// A função principal do nosso chat, marcada como async.
async function iniciarChat() {
  console.log('Bem-vindo ao chat! Digite "sair" para terminar.');
  console.log("--------------------------------------------------");

  // 1. Loop infinito que manterá a conversa ativa.
  while (true) {
    // 2. Aguarda a entrada do usuário de forma assíncrona.
    // O '> ' é o prompt que aparece para o usuário.
    const entrada = await perguntar("> ");

    // 3. Verifica a condição de saída.
    // Usamos .trim() para remover espaços em branco e .toLowerCase() para não diferenciar maiúsculas/minúsculas.
    if (entrada.trim().toLowerCase() === "sair") {
      console.log("Até logo!");
      break; // 4. Sai do loop.
    }

    // 5. Se não for para sair, o "bot" responde.
    // console.log(`Você disse: "${entrada}"`);

    const resposta = await chat(process.env.ADMIN_SESSION_ID, entrada);

    console.log(`Assistente: "${resposta}"`);
  }

  // 6. Fecha a interface do readline fora do loop.
  rl.close();
}

// Inicia a função do chat.
iniciarChat();
