import type { RetrievedChunk } from "./retrieval.js";

export type RetrievalGuardrailDecision =
  | "ALLOW"
  | "BLOCK";

export interface RetrievalGuardrailResult {
  decision: RetrievalGuardrailDecision;
  candidates: RetrievedChunk[];
  reason: string;

  metrics: {
    originalCount: number;
    acceptedCount: number;
    uniqueSources: number;
    bestSimilarityScore: number;
  };
}

const MIN_SIMILARITY_SCORE = 0.75;
const MAX_CANDIDATES = 8;
const MIN_SOURCE_DIVERSITY = 1;

export function validateRetrievedEvidence(
  candidates: RetrievedChunk[],
  options?: {
    minSimilarityScore?: number;
    maxCandidates?: number;
    minSourceDiversity?: number;
  },
): RetrievalGuardrailResult {
  const minSimilarity =
    options?.minSimilarityScore ??
    MIN_SIMILARITY_SCORE;

  const maxCandidates =
    options?.maxCandidates ??
    MAX_CANDIDATES;

  const minSourceDiversity =
    options?.minSourceDiversity ??
    MIN_SOURCE_DIVERSITY;

  const originalCount =
    candidates.length;

  /*
   * No retrieval results means there is
   * no evidence to safely continue with.
   */
  if (candidates.length === 0) {
    return {
      decision: "BLOCK",
      candidates: [],
      reason:
        "No retrieval candidates were found.",
      metrics: {
        originalCount: 0,
        acceptedCount: 0,
        uniqueSources: 0,
        bestSimilarityScore: 0,
      },
    };
  }

  /*
   * Remove candidates that do not meet the
   * minimum similarity threshold.
   */
  const accepted =
    candidates
      .filter(
        (candidate) =>
          candidate.similarityScore >=
          minSimilarity,
      )
      .sort(
        (a, b) =>
          b.similarityScore -
          a.similarityScore,
      )
      .slice(0, maxCandidates);

  const uniqueSources =
    new Set(
      accepted.map(
        (candidate) =>
          candidate.sourceId,
      ),
    ).size;

  const bestSimilarityScore =
    accepted.length > 0
      ? accepted[0]!.similarityScore
      : 0;

  /*
   * If every candidate failed the similarity
   * threshold, stop before the LLM sees them.
   */
  if (accepted.length === 0) {
    return {
      decision: "BLOCK",
      candidates: [],
      reason:
        "Retrieved evidence did not meet the minimum similarity threshold.",
      metrics: {
        originalCount,
        acceptedCount: 0,
        uniqueSources: 0,
        bestSimilarityScore: 0,
      },
    };
  }

  /*
   * Require a minimum amount of source diversity
   * when configured by the caller.
   */
  if (
    uniqueSources <
    minSourceDiversity
  ) {
    return {
      decision: "BLOCK",
      candidates: accepted,
      reason:
        "Retrieved evidence does not contain enough source diversity.",
      metrics: {
        originalCount,
        acceptedCount:
          accepted.length,
        uniqueSources,
        bestSimilarityScore,
      },
    };
  }

  return {
    decision: "ALLOW",
    candidates: accepted,
    reason:
      "Retrieved evidence passed the similarity and evidence-quality checks.",
    metrics: {
      originalCount,
      acceptedCount:
        accepted.length,
      uniqueSources,
      bestSimilarityScore,
    },
  };
}