export interface TextChunk {
  index: number;
  text: string;
}

export function chunkText(
  text: string,
  maxCharacters = 1000,
  overlap = 150,
): TextChunk[] {
  const normalizedText = text
    .replace(/\s+/g, " ")
    .trim();

  if (!normalizedText) {
    return [];
  }

  if (maxCharacters <= 0) {
    throw new Error("maxCharacters must be greater than 0");
  }

  if (overlap < 0 || overlap >= maxCharacters) {
    throw new Error(
      "overlap must be >= 0 and smaller than maxCharacters",
    );
  }

  const chunks: TextChunk[] = [];
  let start = 0;

  while (start < normalizedText.length) {
    let end = Math.min(
      start + maxCharacters,
      normalizedText.length,
    );

    if (end < normalizedText.length) {
      const boundary = normalizedText.lastIndexOf(" ", end);

      if (boundary > start) {
        end = boundary;
      }
    }

    const chunk = normalizedText.slice(start, end).trim();

    if (chunk) {
      chunks.push({
        index: chunks.length,
        text: chunk,
      });
    }

    if (end >= normalizedText.length) {
      break;
    }

    let nextStart = end - overlap;

    const nextBoundary = normalizedText.indexOf(" ", nextStart);

    if (
      nextBoundary !== -1 &&
      nextBoundary < end
    ) {
      nextStart = nextBoundary + 1;
    }

    start = nextStart;
  }

  return chunks;
}