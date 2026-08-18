import { prisma } from "../database/prisma.js";

export interface ContextChunk {
  id: string;
  sourceId: string;
  chunkIndex: number;
  text: string;
  isRetrieved: boolean;
}

export interface ContextWindow {
  sourceId: string;
  centerChunkIndex: number;
  chunks: ContextChunk[];
}

export async function getContextWindow(
  sourceId: string,
  chunkIndex: number,
  options: {
    before?: number;
    after?: number;
  } = {},
): Promise<ContextWindow> {
  const before = options.before ?? 1;
  const after = options.after ?? 1;

  if (before < 0 || after < 0) {
    throw new Error(
      "before and after must be non-negative",
    );
  }

  const startIndex = Math.max(
    0,
    chunkIndex - before,
  );

  const endIndex =
    chunkIndex + after;

  const chunks = await prisma.sourceChunk.findMany({
    where: {
      sourceId,
      chunkIndex: {
        gte: startIndex,
        lte: endIndex,
      },
    },
    orderBy: {
      chunkIndex: "asc",
    },
  });

  return {
    sourceId,
    centerChunkIndex: chunkIndex,
    chunks: chunks.map((chunk) => ({
      id: chunk.id,
      sourceId: chunk.sourceId,
      chunkIndex: chunk.chunkIndex,
      text: chunk.text,
      isRetrieved:
        chunk.chunkIndex === chunkIndex,
    })),
  };
}