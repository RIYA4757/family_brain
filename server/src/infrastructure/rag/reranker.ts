import OpenAI from "openai";
import { env } from "../../config/env.js";
import type { RetrievedChunk } from "./retrieval.js";

const openai = new OpenAI({
  apiKey: env.openAiApiKey,
});

interface RerankScore {
  index: number;
  relevance: number;
  evidence: number;
}

interface RerankResponse {
  scores?: unknown;
}

export interface RerankedChunk
  extends RetrievedChunk {
  relevanceScore: number;
  evidenceScore: number;
  finalScore: number;
}

function clampScore(value: unknown): number {
  if (typeof value !== "number") {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

function parseScores(
  value: unknown,
): RerankScore[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is Record<string, unknown> =>
        typeof item === "object" &&
        item !== null,
    )
    .map((item) => ({
      index:
        typeof item.index === "number"
          ? item.index
          : -1,

      relevance: clampScore(
        item.relevance,
      ),

      evidence: clampScore(
        item.evidence,
      ),
    }))
    .filter(
      (item) => item.index >= 0,
    );
}

export async function rerankChunks(
  question: string,
  chunks: RetrievedChunk[],
): Promise<RerankedChunk[]> {
  if (chunks.length === 0) {
    return [];
  }

  /*
   * If there are very few candidates, vector
   * retrieval is already sufficient.
   */
  if (chunks.length <= 3) {
    return chunks.map((chunk) => ({
      ...chunk,
      relevanceScore: 1,
      evidenceScore: 1,
      finalScore: chunk.similarityScore,
    }));
  }

  const candidates = chunks
    .map(
      (chunk, index) =>
        `[${index}]
Source: ${chunk.sourceId}
Chunk: ${chunk.chunkIndex}
Text:
${chunk.text}`,
    )
    .join("\n\n");

  try {
    const response =
      await openai.responses.create({
        model: "gpt-5.6",

        instructions: `
You are a retrieval reranker for a private
family knowledge-base.

Evaluate each candidate passage against the
user's question.

For every candidate provide:

relevance:
How directly does the passage help answer
the question? Score from 0 to 1.

evidence:
How much useful factual evidence does the
passage contain for answering the question?
Score from 0 to 1.

Rules:
- Do not use outside knowledge.
- Judge only the supplied passage.
- A passage that merely shares keywords but
  does not answer the question should score low.
- Return every candidate exactly once.
- Return ONLY valid JSON.
- Do not use markdown fences.

Required format:

{
  "scores": [
    {
      "index": 0,
      "relevance": 0.0,
      "evidence": 0.0
    }
  ]
}
`,

        input: `
User question:
${question}

Candidate passages:

${candidates}
`,
      });

    const parsed =
      JSON.parse(
        response.output_text,
      ) as RerankResponse;

    const scores = parseScores(
      parsed.scores,
    );

    const scoreMap = new Map(
      scores.map((score) => [
        score.index,
        score,
      ]),
    );

    const ranked = chunks.map(
      (chunk, index) => {
        const score =
          scoreMap.get(index);

        const relevance =
          score?.relevance ?? 0;

        const evidence =
          score?.evidence ?? 0;

        /*
         * Vector similarity provides recall.
         * LLM relevance provides precision.
         * Evidence measures answerability.
         */
        const finalScore =
          chunk.similarityScore * 0.30 +
          relevance * 0.45 +
          evidence * 0.25;

        return {
          ...chunk,
          relevanceScore: relevance,
          evidenceScore: evidence,
          finalScore,
        };
      },
    );

    return ranked
      .sort(
        (a, b) =>
          b.finalScore -
          a.finalScore,
      )
      .slice(0, 5);
  } catch (error) {
    console.error(
      "Reranking failed; falling back to vector similarity:",
      error,
    );

    return chunks
      .map((chunk) => ({
        ...chunk,
        relevanceScore: 0,
        evidenceScore: 0,
        finalScore:
          chunk.similarityScore,
      }))
      .sort(
        (a, b) =>
          b.finalScore -
          a.finalScore,
      )
      .slice(0, 5);
  }
}