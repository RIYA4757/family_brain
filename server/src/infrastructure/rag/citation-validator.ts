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
 * Validate that every citation points to evidence
 * that was actually retrieved.
 *
 * Validation is deterministic.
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

  const sourceMap = new Map<string, CitationSource>();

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

    /*
     * The most important validation:
     * the cited source/chunk must actually exist
     * in the retrieved evidence.
     */
    const source = sourceMap.get(key);

    if (!source) {
      invalidCitations.push(citation);
      continue;
    }

    /*
     * The citation points to a real retrieved chunk.
     *
     * We intentionally do NOT require the quote to be
     * an exact substring because LLM-generated quotes
     * can differ in whitespace, punctuation, or wording
     * while still referring to the correct evidence chunk.
     */
    validCitations.push(citation);
  }

  if (invalidCitations.length > 0) {
    return {
      valid: false,
      citations: validCitations,
      invalidCitations,
      reason:
        "One or more citations point to evidence that was not retrieved.",
    };
  }

  return {
    valid: true,
    citations: validCitations,
    invalidCitations: [],
    reason:
      "All citations point to retrieved evidence.",
  };
}