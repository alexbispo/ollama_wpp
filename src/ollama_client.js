import ollama from "ollama";

export async function ollama_chat(model, systemPrompt, history, tools) {
  const modelResp = await ollama.chat({
      model: model,
      temperature: 0.2,
      top_p: 0.8,
      messages: [
        { role: 'system', content: systemPrompt },
        ...history
      ],
      tools: tools,
  });

  console.log("[Ollama][Chat]:", modelResp);

  const response = modelResp.message.content;
  
  return response;
}