import {
  validateCitations,
  type Citation,
  type CitationSource,
} from "./citation-validator.js";

export type OutputGuardrailDecision =
  | "ALLOW"
  | "BLOCK";

export interface OutputGuardrailResult {
  decision: OutputGuardrailDecision;
  answer: string;
  citations: Citation[];
  reason: string;
}

export interface ValidateOutputOptions {
  answer: string;
  citations: Citation[];
  sources: CitationSource[];
  answerable: boolean;
}

export function validateGeneratedOutput(
  options: ValidateOutputOptions,
): OutputGuardrailResult {
  if (!options.answerable) {
    return {
      decision: "BLOCK",
      answer:
        "I couldn't find enough information in the selected notebook to answer that reliably.",
      citations: [],
      reason:
        "The retrieved evidence was not sufficient to answer the question.",
    };
  }

  if (!options.answer.trim()) {
    return {
      decision: "BLOCK",
      answer:
        "I couldn't generate a reliable answer from the available evidence.",
      citations: [],
      reason:
        "The generated answer was empty.",
    };
  }

  const citationValidation =
    validateCitations(
      options.citations,
      options.sources,
    );

  if (!citationValidation.valid) {
    return {
      decision: "BLOCK",
      answer:
        "I couldn't verify the generated answer against the retrieved evidence.",
      citations:
        citationValidation.citations,
      reason:
        citationValidation.reason,
    };
  }

  return {
    decision: "ALLOW",
    answer: options.answer,
    citations:
      citationValidation.citations,
    reason:
      "The generated answer is supported by validated retrieved evidence.",
  };
}