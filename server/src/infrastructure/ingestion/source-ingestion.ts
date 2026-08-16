import { prisma } from "../database/prisma.js";
import { extractPdfText } from "./pdf.js";
import { cloudinaryStorage } from "../storage/cloudinary.js";

export interface SourceIngestionResult {
  sourceId: string;
  type: string;
  text: string;
  pages?: number;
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
    // const response = await fetch(source.storageUrl);

    // if (!response.ok) {
    //   throw new Error(
    //     `Failed to download source: ${response.status} ${response.statusText}`,
    //   );
    // }

    // const arrayBuffer = await response.arrayBuffer();
    // const buffer = Buffer.from(arrayBuffer);
    const buffer = await cloudinaryStorage.downloadFile(
  source.storageKey!,
  source.type === "PDF" ? "raw" : "raw",);

    const result = await extractPdfText(buffer);

    await prisma.source.update({
      where: {
        id: sourceId,
      },
      data: {
        extractionStatus: "COMPLETED",
      },
    });

    return {
      sourceId,
      type: source.type,
      text: result.text,
      pages: result.pages,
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