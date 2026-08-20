import { PDFParse } from "pdf-parse";
import {
  configureUnPDF,
  renderPageAsImage,
} from "unpdf";
import { createWorker } from "tesseract.js";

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

  let extractedText = "";
  let totalPages = 0;

  try {
    const result = await parser.getText();

    extractedText = result.text.trim();
    totalPages = result.total;

    console.log("PDF parser result:", {
      pages: totalPages,
      extractedCharacters: extractedText.length,
    });
  } finally {
    await parser.destroy();
  }

  /*
   * pdf-parse can return page markers such as:
   *
   * -- 1 of 4 --
   * -- 2 of 4 --
   *
   * These are NOT meaningful document text.
   *
   * Remove them before deciding whether the PDF
   * contains usable text.
   */
  const meaningfulText = extractedText
    .replace(/--\s*\d+\s+of\s+\d+\s*--/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  console.log(
    "Meaningful extracted characters:",
    meaningfulText.length,
  );

  /*
   * Normal text-based PDF
   */
  if (meaningfulText.length >= 50) {
    console.log("Using normal PDF text extraction.");

    return {
      text: extractedText,
      pages: totalPages,
    };
  }

  /*
   * Scanned/image PDF -> OCR
   */
  console.log(
    "PDF contains little/no meaningful extractable text.",
  );
  console.log("Starting OCR...");

  await configureUnPDF({
    pdfjs: () => import("pdfjs-dist"),
  });

  const worker = await createWorker("eng");
  const ocrPages: string[] = [];

  try {
    for (
      let pageNumber = 1;
      pageNumber <= totalPages;
      pageNumber++
    ) {
      console.log(
        `\n========== OCR PAGE ${pageNumber} ==========`,
      );

      const image = await renderPageAsImage(
  new Uint8Array(buffer),
  pageNumber,
  {
    canvasImport: () => import("@napi-rs/canvas"),
    scale: 2,
  },
);

console.log(
  `OCR page ${pageNumber}:`,
  typeof image,
  image?.constructor?.name,
  Buffer.from(image).length,
);

      const imageBuffer = Buffer.from(image);

      console.log("Rendered image:", {
        isBuffer: Buffer.isBuffer(image),
        imageBufferBytes: imageBuffer.length,
      });

      console.log("Starting Tesseract recognition...");

      const { data } = await worker.recognize(
        imageBuffer,
      );

      const pageText = data.text.trim();

      console.log(
        "OCR characters:",
        pageText.length,
      );

      console.log("OCR RESULT:");
      console.log(pageText);

      if (pageText) {
        ocrPages.push(pageText);
      }
    }
  } finally {
    await worker.terminate();
  }

  const finalText = ocrPages
    .join("\n\n")
    .trim();

  console.log(
    "\nTotal OCR characters:",
    finalText.length,
  );

  return {
    text: finalText,
    pages: totalPages,
  };
}