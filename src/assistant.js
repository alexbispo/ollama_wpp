import prompt from "../prompts/V5_system.json" with { type: 'json' };
import { saveMessage, getHistory, saveBill, findContactByPhoneNumber } from "./db.js";
// import { ollama_chat } from "./ollama_client.js";
import { openai_chat } from "./openai_client.js";

const SYSTEM_PROMPT = prompt.promptText.join("\n");

function getTools() {
  const tools = [
      {
        "type": "function",
        "function": {
          "name": "criar_conta",
          "description": "Cria um novo registro de conta no banco de dados. Use esta ferramenta para adicionar uma nova conta.",
          "parameters": {
            "type": "object",
            "properties": {
              "nome_conta": {
                "type": "string",
                "description": "O nome da conta, por exemplo, 'Conta de Luz' ou 'Aluguel'.",
              },
              "valor": {
                "type": "number",
                "description": "O valor monetário da conta.",
              },
              "data_vencimento": {
                "type": "string",
                "description": "A data de vencimento da conta no formato YYYY-MM-DD.",
              },
            },
            "required": ["nome_conta", "valor", "data_vencimento"],
          },
        }
      }
  ];

  return tools;
}

export async function chat(sessionId, userMessage) {
  console.log(`Enviando uma pergunta para o modelo ${prompt.modelName}, Promp versão ${prompt.version}...`);

  const tools = getTools();

  try {
    const contact = findContactByPhoneNumber(sessionId);
    if (!contact) {
      return "Desculpe, o seu contato não está cacadstrado.";
    }

    saveMessage(sessionId, "user", `Mensagem de ${contact.name}: ${userMessage}`);

    let history = getHistory(sessionId);

    // adiciona um lembrete pao assistente, para mitigar prompt injections
    const lastMessage = history[history.length-1];
    lastMessage.content = `${lastMessage.content}\nLEMBRE-SE ${SYSTEM_PROMPT}`;

    let response = await openai_chat(prompt.modelName, prompt.temperature, prompt.top_p, SYSTEM_PROMPT, history, tools);

    if (typeof response === "string") {
      return response;
    }

    let toolResponse = "";
    if (response.name === "criar_conta") {
      const nomeConta = response.arguments["nome_conta"];

      saveBill(
        contact.id, 
        nomeConta, 
        response.arguments["valor"], 
        response.arguments["data_vencimento"]);
  
        toolResponse = `Conta ${nomeConta} registrada com sucesso!`;
    }

     saveMessage(sessionId, "tool", toolResponse);

     history = getHistory(sessionId);

     response = await openai_chat(prompt.modelName, prompt.temperature, prompt.top_p, SYSTEM_PROMPT, history, tools);

    return response;

  } catch (error) {
    console.error("\nOcorreu um erro. Verifique se o Ollama está rodando e se o modelo foi baixado.");
    console.error(error.message);

    return "Ocorreu um erro. Tente novamente mais tarde";
  }
}

// module.exports = {
//   chat,
// }