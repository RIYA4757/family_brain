import { prisma } from "../database/prisma.js";
import { extractPdfText } from "./pdf.js";
import { cloudinaryStorage } from "../storage/cloudinary.js";
import { chunkText } from "./chunker.js";
import { createEmbedding } from "./embedding.js";
import { upsertVectors } from "../vector/pinecone.js";

export interface SourceIngestionResult {
  sourceId: string;
  type: string;
  text: string;
  pages?: number;
  chunks: { index: number; text: string }[];
}

export async function ingestSource(
  sourceId: string,
): Promise<SourceIngestionResult> {
  const source = await prisma.source.findUnique({
    where: {
      id: sourceId,
    },
  });

  if (!source) {
    throw new Error("Source not found");
  }

  if (!source.storageUrl) {
    throw new Error("Source does not have a storage URL");
  }

  if (!source.storageKey) {
    throw new Error("Source does not have a storage key");
  }

  if (source.type !== "PDF") {
    throw new Error(
      `Unsupported source type for ingestion: ${source.type}`,
    );
  }

  await prisma.source.update({
    where: {
      id: sourceId,
    },
    data: {
      status: "PROCESSING",
      extractionStatus: "PROCESSING",
    },
  });

  try {
    const buffer = await cloudinaryStorage.downloadFile(
      source.storageKey,
      "raw",
    );

    const result = await extractPdfText(buffer);

    const chunks = chunkText(result.text);

    /*
     * Persist chunks in PostgreSQL first.
     *
     * The database is our source of truth for document
     * structure, ordering, and contextual retrieval.
     */
    // await prisma.$transaction(async (tx) => {
    //   await tx.sourceChunk.deleteMany({
    //     where: {
    //       sourceId,
    //     },
    //   });

    //   if (chunks.length > 0) {
    //     await tx.sourceChunk.createMany({
    //       data: chunks.map((chunk) => ({
    //         sourceId,
    //         chunkIndex: chunk.index,
    //         text: chunk.text,
    //       })),
    //     });
    //   }
    // });
    await prisma.sourceChunk.deleteMany({
  where: {
    sourceId,
  },
});

if (chunks.length > 0) {
  await prisma.sourceChunk.createMany({
    data: chunks.map((chunk) => ({
      sourceId,
      chunkIndex: chunk.index,
      text: chunk.text,
    })),
  });
}

    /*
     * Create embeddings and prepare Pinecone records.
     */
    const vectors = [];

    for (const chunk of chunks) {
      const embedding = await createEmbedding(
        chunk.text,
      );

      vectors.push({
        id: `${sourceId}-chunk-${chunk.index}`,
        values: embedding,
        metadata: {
          familyId: source.familyId,
          notebookId: source.notebookId,
          sourceId: source.id,
          chunkIndex: chunk.index,
          text: chunk.text,
        },
      });
    }

    await upsertVectors(vectors);

    await prisma.source.update({
      where: {
        id: sourceId,
      },
      data: {
        status: "READY",
        extractionStatus: "COMPLETED",
      },
    });

    return {
      sourceId,
      type: source.type,
      text: result.text,
      pages: result.pages,
      chunks,
    };
  } catch (error) {
    await prisma.source.update({
      where: {
        id: sourceId,
      },
      data: {
        status: "FAILED",
        extractionStatus: "FAILED",
      },
    });

    throw error;
  }
}