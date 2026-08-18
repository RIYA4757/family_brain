import OpenAI from "openai";
import { env } from "../../config/env.js";

const openai = new OpenAI({
  apiKey: env.openAiApiKey,
});

export const EMBEDDING_MODEL = "text-embedding-3-small";
export const EMBEDDING_DIMENSION = 1536;

export async function createEmbedding(
  text: string,
): Promise<number[]> {
  const response = await openai.embeddings.create({
    model: EMBEDDING_MODEL,
    input: text,
  });

  const embedding = response.data[0]?.embedding;

  if (!embedding) {
    throw new Error("OpenAI returned an empty embedding");
  }

  return embedding;
}