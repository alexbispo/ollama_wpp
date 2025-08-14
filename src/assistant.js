import prompt from "../prompts/V5_system.json" with { type: "json" };
import {
  saveMessage,
  getHistory,
  saveBill,
  findContactByPhoneNumber,
  findBillCurrentMonth,
} from "./db.js";
// import { ollama_chat } from "./ollama_client.js";
import { openai_chat } from "./openai_client.js";

const SYSTEM_PROMPT = prompt.promptText.join("\n");

function obterDataHoraAtual() {
  const date = new Date();
  return date.toISOString();
}

function callTool(toolName, toolArguments, contact) {
  let toolResponse = "";

  switch (toolName) {
    case "obterDataHoraAtual":
      toolResponse = obterDataHoraAtual();
      break;
    case "consultarContasMesAtual":
      const bills = findBillCurrentMonth();
      if (bills.length === 0) {
        toolResponse = "Não há contas com vencimento no mês atual.";
      } else {
        toolResponse =
          "Contas com vencimento no mês atual:\n" +
          bills
            .map(
              (bill) =>
                `- ${bill.description} (R$ ${bill.amount.toFixed(2)})
            - Vencimento: ${bill.due_date}
            - Pago: ${bill.paid ? "Sim" : "Não"}`
            )
            .join("\n");
      }
      break;
    case "criarConta":
      const nomeConta = toolArguments["nomeConta"];
      saveBill(
        contact.id,
        nomeConta,
        toolArguments["valor"],
        toolArguments["dataVencimento"]
      );
      toolResponse = `Conta ${nomeConta} registrada com sucesso!`;
      break;
    default:
      toolResponse = `A ferramenta ${response.name} não está implementada.`;
  }

  return toolResponse;
}

//`Mensagem de ${contact.name}: ${userMessage}`
async function runChat(role, message, sessionId) {
  saveMessage(sessionId, role, message);

  let history = getHistory(sessionId);

  // adiciona um lembrete pao assistente, para mitigar prompt injections
  const lastMessage = history[history.length - 1];
  lastMessage.content = `${lastMessage.content}\nLEMBRE-SE ${SYSTEM_PROMPT}`;

  let response = await openai_chat(
    prompt.modelName,
    prompt.temperature,
    prompt.top_p,
    SYSTEM_PROMPT,
    history,
    prompt.tools,
    role === "tool" ? false : true
  );

  return response;
}

export async function chat(sessionId, userMessage) {
  console.log(
    `Enviando uma pergunta para o modelo ${prompt.modelName}, Promp versão ${prompt.version}...`
  );

  try {
    const contact = findContactByPhoneNumber(sessionId);
    if (!contact) {
      return "Desculpe, o seu contato não está cacadstrado.";
    }

    let response = await runChat(
      "user",
      `Mensagem de ${contact.name}: ${userMessage}`,
      sessionId
    );

    if (typeof response === "string") {
      saveMessage(sessionId, "assistant", response);
      return response;
    }

    const toolResponse = callTool(response.name, response.arguments, contact);

    response = await runChat("tool", toolResponse, sessionId);

    saveMessage(sessionId, "assistant", response);

    return response;
  } catch (error) {
    console.error("\nOcorreu um erro.", error);
    console.error(error.message);

    return "Ocorreu um erro. Tente novamente mais tarde";
  }
}
