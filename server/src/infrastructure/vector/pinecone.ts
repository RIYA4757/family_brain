import { Pinecone } from "@pinecone-database/pinecone";
import { env } from "../../config/env.js";
import {
  EMBEDDING_DIMENSION,
} from "../ingestion/embedding.js";

const pinecone = new Pinecone({
  apiKey: env.pineconeApiKey,
});

export const PINECONE_INDEX_NAME = "family-brain";

export async function ensurePineconeIndex(): Promise<void> {
  const indexes = await pinecone.listIndexes();

  const exists = indexes.indexes?.some(
    (index) => index.name === PINECONE_INDEX_NAME,
  );

  if (exists) {
    console.log(
      `Pinecone index "${PINECONE_INDEX_NAME}" already exists.`,
    );
    return;
  }

  await pinecone.createIndex({
    name: PINECONE_INDEX_NAME,
    dimension: EMBEDDING_DIMENSION,
    metric: "cosine",
    spec: {
      serverless: {
        cloud: "aws",
        region: "us-east-1",
      },
    },
  });

  console.log(
    `Pinecone index "${PINECONE_INDEX_NAME}" created.`,
  );
}

export function getPineconeIndex() {
  return pinecone.index(
    PINECONE_INDEX_NAME,
    "https://family-brain-3cafgyv.svc.aped-4627-b74a.pinecone.io",
  );
}
export interface VectorMetadata {
    [key: string]: string | number;
  familyId: string;
  notebookId: string;
  sourceId: string;
  chunkIndex: number;
  text: string;
}

export interface VectorRecord {
  id: string;
  values: number[];
  metadata: VectorMetadata;
}

export async function upsertVectors(
  vectors: VectorRecord[],
): Promise<void> {
  if (vectors.length === 0) {
    return;
  }

  const index = getPineconeIndex();

  await index.upsert({
    records: vectors,
  });
}

export interface VectorMatch {
  id: string;
  score?: number;
  metadata?: VectorMetadata;
}

export async function queryVectors(
  vector: number[],
  options: {
    topK?: number;
    familyId: string;
    notebookId: string;
  },
): Promise<VectorMatch[]> {
  const index = getPineconeIndex();

  const response = await index.query({
    vector,
    topK: options.topK ?? 5,
    includeMetadata: true,
    filter: {
      familyId: {
        $eq: options.familyId,
      },
      notebookId: {
        $eq: options.notebookId,
      },
    },
  });

  return response.matches.map((match) => ({
    id: match.id,
    score: match.score,
    metadata: match.metadata as VectorMetadata | undefined,
  }));
}
//   const index = getPineconeIndex();

//   await index.upsert(
//     {
//         records: vectors,
//     }
//   );
// }