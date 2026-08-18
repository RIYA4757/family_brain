import type { ContextChunk } from "./context-retrieval.js";

export interface CompressedContext {
  chunks: ContextChunk[];
  text: string;
}

export function compressContext(
  chunks: ContextChunk[],
  maxCharacters = 6000,
): CompressedContext {
  if (maxCharacters <= 0) {
    throw new Error(
      "maxCharacters must be greater than 0",
    );
  }

  if (chunks.length === 0) {
    return {
      chunks: [],
      text: "",
    };
  }

  const selected: ContextChunk[] = [];
  let totalCharacters = 0;

  /*
   * Always prioritize the chunk that directly matched
   * the retrieval query.
   */
  const orderedChunks = [
    ...chunks.filter((chunk) => chunk.isRetrieved),
    ...chunks.filter((chunk) => !chunk.isRetrieved),
  ];

  for (const chunk of orderedChunks) {
    if (
      totalCharacters + chunk.text.length >
      maxCharacters
    ) {
      continue;
    }

    selected.push(chunk);
    totalCharacters += chunk.text.length;
  }

  /*
   * Restore document order after selecting chunks.
   */
  selected.sort(
    (a, b) => a.chunkIndex - b.chunkIndex,
  );

  return {
    chunks: selected,
    text: selected
  .map(
    (chunk) =>
      `[Source: ${chunk.sourceId} | Chunk: ${chunk.chunkIndex}]\n${chunk.text}`,
  )
  .join("\n\n"),
  };
}