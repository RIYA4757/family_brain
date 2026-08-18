import OpenAI from "openai";
import { env } from "../../config/env.js";

const openai = new OpenAI({
  apiKey: env.openAiApiKey,
});

export type AnswerabilityLevel =
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "NONE";

export interface AnswerabilityResult {
  level: AnswerabilityLevel;
  confidence: number;
  sufficient: boolean;
  reasoning: string;
  contradictions: string[];
}

interface RawAnswerability {
  level?: unknown;
  confidence?: unknown;
  sufficient?: unknown;
  reasoning?: unknown;
  contradictions?: unknown;
}

function normalizeLevel(
  value: unknown,
): AnswerabilityLevel {
  if (
    value === "HIGH" ||
    value === "MEDIUM" ||
    value === "LOW" ||
    value === "NONE"
  ) {
    return value;
  }

  return "NONE";
}

function normalizeConfidence(
  value: unknown,
): number {
  if (typeof value !== "number") {
    return 0;
  }

  return Math.max(0, Math.min(1, value));
}

function normalizeContradictions(
  value: unknown,
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string" &&
        item.trim().length > 0,
    )
    .map((item) => item.trim())
    .slice(0, 5);
}

export async function assessAnswerability(
  question: string,
  context: string,
): Promise<AnswerabilityResult> {
  if (!context.trim()) {
    return {
      level: "NONE",
      confidence: 0,
      sufficient: false,
      reasoning:
        "No retrieved evidence was available.",
      contradictions: [],
    };
  }

  try {
    const response =
      await openai.responses.create({
        model: "gpt-5.6",

        instructions: `
You are the evidence assessment component
of a private Notebook LLM.

Your task is NOT to answer the user's question.

Determine whether the supplied context contains
enough reliable evidence to answer it.

Evaluate:

1. HIGH
The context directly contains enough evidence
to answer the question confidently.

2. MEDIUM
The context contains useful evidence, but some
minor information may be missing or ambiguous.

3. LOW
The context is related to the question but does
not provide enough evidence for a reliable answer.

4. NONE
The context does not contain useful evidence.

Also identify apparent contradictions between
retrieved passages.

Important rules:
- Use ONLY the supplied context.
- Do not use outside knowledge.
- Do not assume missing facts.
- Do not answer the question.
- A keyword match alone is not sufficient evidence.
- Return ONLY valid JSON.

Required format:

{
  "level": "HIGH | MEDIUM | LOW | NONE",
  "confidence": 0.0,
  "sufficient": true,
  "reasoning": "short explanation",
  "contradictions": []
}
`,

        input: `
User question:
${question}

Retrieved context:
${context}
`,
      });

    const parsed =
      JSON.parse(
        response.output_text,
      ) as RawAnswerability;

    const level = normalizeLevel(
      parsed.level,
    );

    const confidence =
      normalizeConfidence(
        parsed.confidence,
      );

    const contradictions =
      normalizeContradictions(
        parsed.contradictions,
      );

    const sufficient =
      typeof parsed.sufficient === "boolean"
        ? parsed.sufficient
        : level === "HIGH" ||
          level === "MEDIUM";

    return {
      level,
      confidence,
      sufficient,
      reasoning:
        typeof parsed.reasoning === "string"
          ? parsed.reasoning.trim()
          : "No reasoning provided.",
      contradictions,
    };
  } catch (error) {
    console.error(
      "Answerability assessment failed:",
      error,
    );

    /*
     * Fail closed.
     *
     * If we cannot determine whether the evidence
     * is sufficient, we should not confidently
     * generate an answer from potentially weak
     * context.
     */
    return {
      level: "NONE",
      confidence: 0,
      sufficient: false,
      reasoning:
        "Evidence assessment failed.",
      contradictions: [],
    };
  }
}