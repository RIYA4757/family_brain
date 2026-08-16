import { PDFParse } from "pdf-parse";

export interface PdfExtractionResult {
  text: string;
  pages: number;
}

export async function extractPdfText(
  buffer: Buffer,
): Promise<PdfExtractionResult> {
  const parser = new PDFParse({
    data: buffer,
  });

  try {
    const result = await parser.getText();

    return {
      text: result.text.trim(),
      pages: result.total,
    };
  } finally {
    await parser.destroy();
  }
}