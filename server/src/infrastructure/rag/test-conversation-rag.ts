import { runRagPipeline } from "./rag-engine.js";

async function main() {
  const familyId = "cmsugf1hd0000hccduvj3osk6";
  const notebookId = "cmsus7bmj0000z0cdywn4w7ve";

  // Turn 1
  const firstQuestion =
    "What AI technologies are mentioned in the document?";

  const firstResult = await runRagPipeline({
    question: firstQuestion,
    familyId,
    userId: "test-user",
    notebookId,
  });

  console.log("\n=== Turn 1 ===");
  console.dir(firstResult, { depth: null });

  // Build conversation context from the actual first answer.
  const conversationContext = [
    `User: ${firstQuestion}`,
    `Assistant: ${firstResult.answer}`,
  ];

  // Turn 2
  const secondQuestion =
    "Which one is related to retrieving information?";

  const secondResult = await runRagPipeline({
    question: secondQuestion,
    familyId,
    notebookId,
    userId: "test-user",
    conversationContext,
  });

  console.log("\n=== Turn 2 ===");
  console.dir(secondResult, { depth: null });
}

main().catch((error) => {
  console.error(
    "Conversation RAG test failed:",
    error,
  );

  process.exit(1);
});