import { assessAnswerability } from "./answerability.js";
import { generateGroundedAnswer } from "./grounded-answer.js";

async function main() {
  const question =
    "What AI technologies are mentioned in the document?";

  const context = `
[Chunk 0]
Source ID: cmsvx49ff0000wkcdro0rnzis

Sample Test PDF mentions Artificial Intelligence,
Machine Learning, Retrieval-Augmented Generation (RAG),
Vector Databases, and OpenAI Embeddings.
`;

  const answerability =
    await assessAnswerability(
      question,
      context,
    );

  const result =
    await generateGroundedAnswer({
      question,
      context,
      answerability,
    });

  console.dir(result, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "Grounded answer test failed:",
    error,
  );
  process.exit(1);
});