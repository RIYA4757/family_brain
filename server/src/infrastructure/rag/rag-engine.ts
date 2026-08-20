import { planQuery } from "./query-planner.js";
import { retrieveCandidates } from "./retrieval.js";
import { rerankChunks } from "./reranker.js";
import { getContextWindow } from "./context-retrieval.js";
import { compressContext } from "./context-compression.js";
import { assessAnswerability } from "./answerability.js";
import { validateUserQuery } from "./input-guardrail.js";
import { generateGroundedAnswer } from "./grounded-answer.js";
import { validateRetrievedEvidence } from "./retrieval-guardrail.js";
import {validateGeneratedOutput} from "./output-guardrail.js";

export interface RagRequest {
  question: string;
  familyId: string;
  notebookId: string;
  userId: string;
  conversationContext?: string[];
}

export interface RagSource {
  sourceId: string;
  chunkIndex: number;
  text: string;
  relevanceScore: number;
  evidenceScore: number;
}

export interface RagResult {
  answer: string;
  answerable: boolean;

  answerability: {
    level: "HIGH" | "MEDIUM" | "LOW" | "NONE";
    confidence: number;
    reasoning: string;
    contradictions: string[];
  };

  sources: RagSource[];
  searchedQueries: string[];
}

export async function runRagPipeline(
  request: RagRequest,
): Promise<RagResult> {
  /*
   * 0. Validate and sanitize the user's question.
   *
   * The guardrail runs before any retrieval or
   * query-planning logic.
   */
  const guardrail =
    await validateUserQuery(request.question);

  /*
   * Block unsafe requests before they reach
   * the retrieval or generation pipeline.
   */
  if (guardrail.decision === "BLOCK") {
    return {
      answer:
        "I can't process that request.",

      answerable: false,

      answerability: {
        level: "NONE",
        confidence: 0,
        reasoning: guardrail.reason,
        contradictions: [],
      },

      sources: [],
      searchedQueries: [],
    };
  }

  /*
   * For ALLOW:
   * use the original question.
   *
   * For REWRITE:
   * use the sanitized question produced
   * by the guardrail.
   */
  const safeQuestion =
    guardrail.safeQuery ||
    request.question;

  /*
   * 1. Understand the user's question.
   *
   * Query planning can now operate on the
   * sanitized question.
   */
  const queryPlan = await planQuery(
    safeQuestion,
    request.conversationContext ?? [],
  );

  /*
   * 2. Retrieve a broad candidate set from Pinecone.
   *
   * We intentionally retrieve more candidates
   * than we finally send to the model.
   */
  const retrieval =
    await retrieveCandidates({
      standaloneQuery:
        queryPlan.standaloneQuery,

      searchQueries:
        queryPlan.searchQueries,

      subQueries:
        queryPlan.subQueries,

      familyId:
        request.familyId,

      notebookId:
        request.notebookId,
      userId:
        request.userId,

      topK: 10,
    });

 /*
 * 3. Validate the retrieved evidence before
 *    allowing it to continue to reranking.
 *
 * This protects the generation pipeline from
 * weak or irrelevant retrieval results.
 */
const retrievalGuardrail =
  validateRetrievedEvidence(
    retrieval.candidates,
    {
    
        minSimilarityScore: 0.25,
        maxCandidates: 10,
        minSourceDiversity: 1,
    },
  );

/*
 * If the evidence is too weak, stop the
 * pipeline before reranking or generation.
 */
if (
  retrievalGuardrail.decision ===
  "BLOCK"
) {
  return {
    answer:
      "I couldn't find enough relevant information in the selected notebook to answer that reliably.",

    answerable: false,

    answerability: {
      level: "NONE",
      confidence:
        retrievalGuardrail.metrics
          .bestSimilarityScore,
      reasoning:
        retrievalGuardrail.reason,
      contradictions: [],
    },

    sources: [],

    searchedQueries:
      retrieval.searchedQueries,
  };
}

  /*
   * 3. Rerank candidates for relevance and
   *    evidence usefulness.
   */
  const reranked =
    await rerankChunks(
      safeQuestion,
      retrievalGuardrail.candidates,
    );

  /*
   * 4. Expand the strongest candidates with
   *    neighboring chunks from PostgreSQL.
   *
   * This helps preserve surrounding context
   * that may be necessary to understand a
   * retrieved chunk.
   */
  const expandedChunks =
    new Map<
      string,
      {
        sourceId: string;
        chunkIndex: number;
        text: string;
        isRetrieved: boolean;
      }
    >();

  for (const chunk of reranked) {
    const context =
      await getContextWindow(
        chunk.sourceId,
        chunk.chunkIndex,
        {
          before: 1,
          after: 1,
        },
      );

    for (
      const contextChunk of
        context.chunks
    ) {
      const key =
        `${contextChunk.sourceId}:${contextChunk.chunkIndex}`;

      const existing =
        expandedChunks.get(key);

      /*
       * If this chunk does not already exist
       * in the expanded context, add it.
       */
      if (!existing) {
        expandedChunks.set(key, {
          sourceId:
            contextChunk.sourceId,

          chunkIndex:
            contextChunk.chunkIndex,

          text:
            contextChunk.text,

          isRetrieved:
            contextChunk.isRetrieved,
        });
      } else if (
        contextChunk.isRetrieved
      ) {
        /*
         * If the same chunk was also directly
         * retrieved, preserve that information.
         */
        existing.isRetrieved = true;
      }
    }
  }

  /*
   * 5. Convert expanded chunks into the
   *    deterministic context representation.
   */
  const contextChunks =
    [...expandedChunks.values()]
      .sort((a, b) => {
        if (
          a.sourceId !==
          b.sourceId
        ) {
          return a.sourceId.localeCompare(
            b.sourceId,
          );
        }

        return (
          a.chunkIndex -
          b.chunkIndex
        );
      })
      .map((chunk) => ({
        id:
          `${chunk.sourceId}:${chunk.chunkIndex}`,

        sourceId:
          chunk.sourceId,

        chunkIndex:
          chunk.chunkIndex,

        text:
          chunk.text,

        isRetrieved:
          chunk.isRetrieved,
      }));

  /*
   * 6. Apply the context budget.
   *
   * The compression layer also preserves
   * source/chunk provenance.
   */
  const compressed =
    compressContext(
      contextChunks,
      6000,
    );

  /*
   * 7. Determine whether the evidence is
   *    sufficient to answer the question.
   */
  const answerability =
    await assessAnswerability(
      safeQuestion,
      compressed.text,
    );

  /*
   * 8. Preserve provenance from the reranker.
   *
   * These sources represent the strongest
   * retrieved evidence.
   */
  const sources:
    RagSource[] =
      reranked.map(
        (chunk) => ({
          sourceId:
            chunk.sourceId,

          chunkIndex:
            chunk.chunkIndex,

          text:
            chunk.text,

          relevanceScore:
            chunk.relevanceScore,

          evidenceScore:
            chunk.evidenceScore,
        }),
      );

  /*
   * 9. Generate the final answer using ONLY
   *    the validated notebook evidence.
   *
   * If answerability is insufficient,
   * generateGroundedAnswer() returns a safe
   * "not enough information" response.
   */
  const groundedAnswer =
  await generateGroundedAnswer({
    question: safeQuestion,
    context: compressed.text,
    answerability,
  });

const outputGuardrail =
  validateGeneratedOutput({
    answer:
      groundedAnswer.answer,

    citations:
      groundedAnswer.citations,

    sources:
      compressed.chunks.map((chunk) => ({
        sourceId: chunk.sourceId,
        chunkIndex: chunk.chunkIndex,
        text: chunk.text,
      })),

        answerable:
          answerability.sufficient,
      });

  /*
   * 10. Return the final RAG result.
   */
  return {
  answer:
    outputGuardrail.answer,

  answerable:
    outputGuardrail.decision ===
    "ALLOW",

  answerability: {
    level:
      answerability.level,

    confidence:
      answerability.confidence,

    reasoning:
      answerability.reasoning,

    contradictions:
      answerability.contradictions,
  },

  sources,

  searchedQueries:
    retrieval.searchedQueries,
};
}