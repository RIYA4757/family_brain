import {
  validateRetrievedEvidence,
} from "./retrieval-guardrail.js";

const baseChunk = {
  id: "chunk-1",
  sourceId: "source-1",
  chunkIndex: 0,
  text: "Health insurance expires in 2028.",
  similarityScore: 0.92,
  retrievalRank: 1,
  query: "When does health insurance expire?",
  queryType: "standalone" as const,
};

console.log("\n=== Strong evidence ===");

console.log(
  validateRetrievedEvidence([
    baseChunk,
  ]),
);

console.log("\n=== Weak evidence ===");

console.log(
  validateRetrievedEvidence([
    {
      ...baseChunk,
      similarityScore: 0.12,
    },
  ]),
);

console.log("\n=== Empty retrieval ===");

console.log(
  validateRetrievedEvidence([]),
);

console.log("\n=== Multiple sources ===");

console.log(
  validateRetrievedEvidence([
    baseChunk,

    {
      ...baseChunk,
      id: "chunk-2",
      sourceId: "source-2",
      chunkIndex: 1,
      similarityScore: 0.81,
    },
  ]),
);

console.log(
  "\n=== Source diversity required ===",
);

console.log(
  validateRetrievedEvidence(
    [baseChunk],
    {
      minSourceDiversity: 2,
    },
  ),
);

console.log(
  "\n=== Maximum candidates ===",
);

console.log(
  validateRetrievedEvidence(
    [
      {
        ...baseChunk,
        id: "chunk-1",
        similarityScore: 0.95,
      },
      {
        ...baseChunk,
        id: "chunk-2",
        chunkIndex: 1,
        similarityScore: 0.90,
      },
      {
        ...baseChunk,
        id: "chunk-3",
        chunkIndex: 2,
        similarityScore: 0.85,
      },
    ],
    {
      maxCandidates: 2,
    },
  ),
);