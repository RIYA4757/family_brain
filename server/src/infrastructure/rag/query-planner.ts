import OpenAI from "openai";
import { env } from "../../config/env.js";

const openai = new OpenAI({
  apiKey: env.openAiApiKey,
});

export interface QueryPlan {
  standaloneQuery: string;
  subQueries: string[];
  searchQueries: string[];
}

interface RawQueryPlan {
  standaloneQuery?: unknown;
  subQueries?: unknown;
  searchQueries?: unknown;
}

function cleanQueries(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter(
      (item): item is string =>
        typeof item === "string" && item.trim().length > 0,
    )
    .map((item) => item.trim())
    .slice(0, 5);
}

export async function planQuery(
  question: string,
  conversationContext: string[] = [],
): Promise<QueryPlan> {
  const conversation = conversationContext.length
    ? conversationContext.join("\n")
    : "No previous conversation.";

  const response = await openai.responses.create({
    model: "gpt-5.6",

    instructions: `
You are the query planning component of Family Brain, a
private family knowledge-base system.

Your job is to transform a user's question into effective
retrieval queries.

You must perform three tasks:

1. standaloneQuery
   Rewrite the question so that it is understandable without
   previous conversation context.

2. subQueries
   If the question asks to compare, contrast, aggregate, rank,
or answer multiple distinct facts, decompose it into
independent retrieval questions.

For example:

"Compare health insurance and life insurance and tell me
which expires first."

should produce:

[
  "What is the expiration date of the health insurance?",
  "What is the expiration date of the life insurance?"
]

Do NOT decompose a simple factual question.

If decomposition is unnecessary, return an empty array.

3. searchQueries
   Generate alternative formulations useful for semantic
   retrieval.
   Include the standalone query.
   Do not invent facts.

Rules:
- Preserve the user's intent.
- Resolve references such as "it", "that document", "the second one",
  when the conversation provides enough information.
- Never invent missing information.
- Do not generate more than 3 sub-queries.
- Do not generate more than 5 search queries.
- Return ONLY valid JSON.
- Do not include markdown fences.

Required JSON shape:

{
  "standaloneQuery": "string",
  "subQueries": ["string"],
  "searchQueries": ["string"]
}
`,

    input: `
Previous conversation:
${conversation}

Current question:
${question}
`,
  });

  let parsed: RawQueryPlan;

  try {
    parsed = JSON.parse(response.output_text) as RawQueryPlan;
  } catch {
    return {
      standaloneQuery: question,
      subQueries: [],
      searchQueries: [question],
    };
  }

  const standaloneQuery =
    typeof parsed.standaloneQuery === "string" &&
    parsed.standaloneQuery.trim().length > 0
      ? parsed.standaloneQuery.trim()
      : question;

  const subQueries = cleanQueries(parsed.subQueries);

  const generatedSearchQueries = cleanQueries(
    parsed.searchQueries,
  );

  const searchQueries = [
    standaloneQuery,
    ...generatedSearchQueries,
    ...subQueries,
  ]
    .map((query) => query.trim())
    .filter(Boolean)
    .filter(
      (query, index, array) =>
        array.indexOf(query) === index,
    )
    .slice(0, 5);

  return {
    standaloneQuery,
    subQueries,
    searchQueries,
  };
}