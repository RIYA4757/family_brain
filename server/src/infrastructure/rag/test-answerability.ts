import { assessAnswerability } from "./answerability.js";

async function main() {
  const question =
    "What is the expiration date of the life insurance policy?";

  const context = `
The document mentions Artificial Intelligence,
Machine Learning, Retrieval-Augmented Generation (RAG),
Vector Databases, and OpenAI Embeddings.
`;

  const result =
    await assessAnswerability(
      question,
      context,
    );

  console.dir(result, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "Answerability test failed:",
    error,
  );
  process.exit(1);
});