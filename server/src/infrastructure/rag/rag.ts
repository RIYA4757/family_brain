import { createEmbedding } from "../ingestion/embedding.js";
import {
  queryVectors,
  type VectorMatch,
} from "../vector/pinecone.js";
import { generateAnswer } from "../ai/openai.js";

export interface RagSource {
  sourceId: string;
  chunkIndex: number;
  score?: number;
  text: string;
}

export interface RagResult {
  answer: string;
  sources: RagSource[];
}

export async function answerQuestion(
  question: string,
  options: {
    familyId: string;
    notebookId: string;
    topK?: number;
  },
): Promise<RagResult> {
  const questionEmbedding = await createEmbedding(question);

  const matches = await queryVectors(questionEmbedding, {
    familyId: options.familyId,
    notebookId: options.notebookId,
    topK: options.topK ?? 5,
  });

  const sources: RagSource[] = matches
    .filter((match): match is VectorMatch & {
      metadata: NonNullable<VectorMatch["metadata"]>;
    } => Boolean(match.metadata))
    .map((match) => ({
      sourceId: match.metadata.sourceId,
      chunkIndex: match.metadata.chunkIndex,
      score: match.score,
      text: match.metadata.text,
    }));

  if (sources.length === 0) {
    return {
      answer:
        "I could not find relevant information in the family documents.",
      sources: [],
    };
  }

  const context = sources
    .map(
      (source, index) =>
        `[Source ${index + 1}]\n${source.text}`,
    )
    .join("\n\n");

  const answer = await generateAnswer(question, context);

  return {
    answer,
    sources,
  };
}