export interface Citation {
  sourceId: string;
  chunkIndex: number;
  quote: string;
}

export interface CitationValidationResult {
  valid: boolean;
  citations: Citation[];
  invalidCitations: Citation[];
  reason: string;
}

export interface CitationSource {
  sourceId: string;
  chunkIndex: number;
  text: string;
}

/**
 * Validate that every citation produced by the model
 * points to evidence that was actually retrieved.
 *
 * This is intentionally deterministic.
 * No LLM is used here.
 */
export function validateCitations(
  citations: Citation[],
  sources: CitationSource[],
): CitationValidationResult {
  if (citations.length === 0) {
    return {
      valid: false,
      citations: [],
      invalidCitations: [],
      reason:
        "The answer did not contain any citations.",
    };
  }

  const sourceMap = new Map<
    string,
    CitationSource
  >();

  for (const source of sources) {
    const key =
      `${source.sourceId}:${source.chunkIndex}`;

    sourceMap.set(key, source);
  }

  const validCitations: Citation[] = [];
  const invalidCitations: Citation[] = [];

  for (const citation of citations) {
    const key =
      `${citation.sourceId}:${citation.chunkIndex}`;

    const source =
      sourceMap.get(key);

    /*
     * Citation points to a source/chunk that
     * was not actually retrieved.
     */
    if (!source) {
      invalidCitations.push(citation);
      continue;
    }

    /*
     * If the model supplied a quote, make sure
     * that quote actually exists in the retrieved
     * chunk.
     */
    if (
      citation.quote.trim() &&
      !source.text.includes(
        citation.quote.trim(),
      )
    ) {
      invalidCitations.push(citation);
      continue;
    }

    validCitations.push(citation);
  }

  if (invalidCitations.length > 0) {
    return {
      valid: false,
      citations: validCitations,
      invalidCitations,
      reason:
        "One or more citations do not match the retrieved evidence.",
    };
  }

  return {
    valid: true,
    citations: validCitations,
    invalidCitations: [],
    reason:
      "All citations match retrieved evidence.",
  };
}