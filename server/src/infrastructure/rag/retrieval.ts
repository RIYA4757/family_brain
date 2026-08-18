import { createEmbedding } from "../ingestion/embedding.js";
import {
  queryVectors,
  type VectorMatch,
} from "../vector/pinecone.js";

export type RetrievalQueryType =
  | "standalone"
  | "expanded"
  | "subquery";

export interface RetrievedChunk {
  id: string;
  sourceId: string;
  chunkIndex: number;
  text: string;

  similarityScore: number;
  retrievalRank: number;

  query: string;
  queryType: RetrievalQueryType;

  queryCount?: number;
}

export interface RetrievalResult {
  candidates: RetrievedChunk[];
  searchedQueries: string[];
}

interface SearchTask {
  query: string;
  type: RetrievalQueryType;
}

function getQueryWeight(
  type: RetrievalQueryType,
): number {
  switch (type) {
    case "standalone":
      return 1.0;

    case "subquery":
      return 0.95;

    case "expanded":
      return 0.9;
  }
}

export async function retrieveCandidates(
  options: {
    standaloneQuery: string;
    searchQueries: string[];
    subQueries: string[];
    familyId: string;
    notebookId: string;
    topK?: number;
  },
): Promise<RetrievalResult> {
  const tasks: SearchTask[] = [];

  tasks.push({
    query: options.standaloneQuery,
    type: "standalone",
  });

  for (const query of options.searchQueries) {
    if (
      query.trim() &&
      query !== options.standaloneQuery
    ) {
      tasks.push({
        query,
        type: "expanded",
      });
    }
  }

  for (const query of options.subQueries) {
    if (query.trim()) {
      tasks.push({
        query,
        type: "subquery",
      });
    }
  }

  /*
   * Remove duplicate search queries while
   * preserving the first query type.
   */
  const uniqueTasks = tasks.filter(
    (task, index, array) =>
      array.findIndex(
        (candidate) =>
          candidate.query.trim().toLowerCase() ===
          task.query.trim().toLowerCase(),
      ) === index,
  );

  const allCandidates: RetrievedChunk[] = [];

  for (const task of uniqueTasks) {
    const embedding =
      await createEmbedding(task.query);

    const matches = await queryVectors(
      embedding,
      {
        familyId: options.familyId,
        notebookId: options.notebookId,
        topK: options.topK ?? 10,
      },
    );

    console.log(
  "\n========== PINECONE RETRIEVAL =========="
);

console.log("QUERY:", task.query);

console.log(
  "MATCH COUNT:",
  matches.length
);

console.table(
  matches.map((match) => ({
    id: match.id,
    score: match.score,
    sourceId: match.metadata?.sourceId,
    chunkIndex: match.metadata?.chunkIndex,
    textPreview:
      typeof match.metadata?.text === "string"
        ? match.metadata.text.slice(0, 100)
        : "",
  })),
);

console.log(
  "=========================================\n"
);

    matches.forEach(
      (
        match: VectorMatch,
        index: number,
      ) => {
        if (!match.metadata) {
          return;
        }

        const similarityScore =
          match.score ?? 0;

        /*
         * Query-type weighting prevents weaker
         * expanded queries from automatically
         * outranking the original question.
         */
        const weightedScore =
          similarityScore *
          getQueryWeight(task.type);

        allCandidates.push({
          id: match.id,

          sourceId:
            match.metadata.sourceId,

          chunkIndex:
            match.metadata.chunkIndex,

          text:
            match.metadata.text,

          similarityScore:
            weightedScore,

          retrievalRank:
            index + 1,

          query:
            task.query,

          queryType:
            task.type,

          queryCount: 1,
        });
      },
    );
  }

  /*
   * Merge duplicate chunks returned by
   * multiple search queries.
   */
  const deduplicated = new Map<
    string,
    RetrievedChunk
  >();

  for (const candidate of allCandidates) {
    const existing =
      deduplicated.get(candidate.id);

    if (!existing) {
      deduplicated.set(
        candidate.id,
        candidate,
      );
      continue;
    }

    /*
     * The same chunk appearing across multiple
     * queries is useful evidence.
     */
        existing.queryCount =
        (existing.queryCount ?? 0) + 1;

    /*
     * Preserve the strongest retrieval score
     * and provenance.
     */
    if (
      candidate.similarityScore >
      existing.similarityScore
    ) {
      existing.similarityScore =
        candidate.similarityScore;

      existing.retrievalRank =
        candidate.retrievalRank;

      existing.query =
        candidate.query;

      existing.queryType =
        candidate.queryType;
    }
  }

  /*
   * Rank by final weighted similarity.
   */
  const candidates =
    [...deduplicated.values()]
      .sort(
        (a, b) =>
          b.similarityScore -
          a.similarityScore,
      );

  return {
    candidates,

    searchedQueries:
      uniqueTasks.map(
        (task) => task.query,
      ),
  };
}