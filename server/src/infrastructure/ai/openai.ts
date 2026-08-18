import OpenAI from "openai";
import { env } from "../../config/env.js";

const openai = new OpenAI({
  apiKey: env.openAiApiKey,
});

export const OPENAI_CHAT_MODEL = "gpt-5.6";

export async function generateAnswer(
  question: string,
  context: string,
): Promise<string> {
  const response = await openai.responses.create({
    model: OPENAI_CHAT_MODEL,
    instructions:
      "You are Family Brain, an AI assistant that answers questions using the provided family knowledge base. Answer only from the provided context. If the context does not contain enough information to answer the question, clearly say that the information is not available in the provided family documents. Do not invent facts.",
    input: `Context:

${context}

Question:
${question}`,
  });

  return response.output_text.trim();
}