import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.OPENAI_BASE_URL || "http://localhost:11434/v1",
  apiKey: process.env.OPENAI_API_KEY || "ollama",
});

export async function openai_chat(
  model,
  temperature,
  topP,
  systemPrompt,
  history,
  tools,
  isUseTool
) {
  const response = await openai.chat.completions.create({
    model: model,
    temperature: temperature,
    top_p: topP,
    messages: [{ role: "system", content: systemPrompt }, ...history],
    tools: tools,
    tool_choice: isUseTool ? "auto" : "none",
  });

  console.log("[OpenAI][Chat]:", response);

  if (response.choices[0].message.tool_calls) {
    console.log("[OpenAI][Chat]:", response.choices[0].message.tool_calls);
    const fn = response.choices[0].message.tool_calls[0].function;
    fn.arguments = JSON.parse(fn.arguments);
    return fn;
  }

  return response.choices[0].message.content;
}
