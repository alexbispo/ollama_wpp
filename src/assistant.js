import prompt from "../prompts/V5_system.json" with { type: 'json' };
import { saveMessage, getHistory, saveBill, findContactByPhoneNumber, findBillCurrentMonth } from "./db.js";
// import { ollama_chat } from "./ollama_client.js";
import { openai_chat } from "./openai_client.js";

const SYSTEM_PROMPT = prompt.promptText.join("\n");

function obterDataHoraAtual() {
  const date = new Date();
  return date.toISOString();
}

function getTools() {
  const tools = [
      {
        "type": "function",
        "function": {
          "name": "criarConta",
          "description": "Cria um novo registro de conta no banco de dados. Use esta ferramenta para adicionar uma nova conta.",
          "parameters": {
            "type": "object",
            "properties": {
              "nomeConta": {
                "type": "string",
                "description": "O nome da conta, por exemplo, 'Conta de Luz' ou 'Aluguel'.",
              },
              "valor": {
                "type": "number",
                "description": "O valor monetário da conta.",
              },
              "dataVencimento": {
                "type": "string",
                "description": "A data de vencimento da conta no formato YYYY-MM-DD.",
              },
            },
            "required": ["nomeConta", "valor", "dataVencimento"],
          },
        }
      },
      {
        "type": "function",
        "function": {
          "name": "consultarContasMesAtual",
          "description": "Consultar contas com vencimento no mês atual. Use esta ferramenta para consultar contas do mês atual.",
          "parameters": {
            "type": "object",
            "properties": {},
            "required": [],
          },
        }
      },
     {
        "type": "function",
        "function": {
          "name": "obterDataHoraAtual",
          "description": "Consultar data e hora local atual. Use esta ferramenta para consultar a data e hora atual do local do usuário.",
          "parameters": {
            "type": "object",
            "properties": {},
            "required": [],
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
      saveMessage(sessionId, "assistant", response);
      return response;
    }

    let toolResponse = "";

    switch (response.name) {
      case "obterDataHoraAtual":
        toolResponse = obterDataHoraAtual();
        break;
      case "consultarContasMesAtual":
        const bills = findBillCurrentMonth();
        if (bills.length === 0) {
          toolResponse = "Não há contas com vencimento no mês atual.";
        } else {
          toolResponse = "Contas com vencimento no mês atual:\n" + bills.map(bill => 
            `- ${bill.description} (R$ ${bill.amount.toFixed(2)})
            - Vencimento: ${bill.due_date}
            - Pago: ${bill.paid ? "Sim" : "Não"}`).join("\n");
        }
        break;
      case "criarConta":
        const nomeConta = response.arguments["nomeConta"];
        saveBill(
          contact.id,
          nomeConta,
          response.arguments["valor"],
          response.arguments["dataVencimento"]
        );
        toolResponse = `Conta ${nomeConta} registrada com sucesso!`;
        break;
      default:
        toolResponse = `A ferramenta ${response.name} não está implementada.`;
    }

     saveMessage(sessionId, "tool", toolResponse);

     history = getHistory(sessionId);

     response = await openai_chat(prompt.modelName, prompt.temperature, prompt.top_p, SYSTEM_PROMPT, history, tools);

    return response;

  } catch (error) {
    console.error("\nOcorreu um erro.", error);
    console.error(error.message);

    return "Ocorreu um erro. Tente novamente mais tarde";
  }
}

// module.exports = {
//   chat,
// }