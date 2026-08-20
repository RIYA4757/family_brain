import { runRagPipeline } from "./rag-engine.js";

async function main() {
  const result = await runRagPipeline({
    question:
     "What is the recipe for making chocolate cake?",
    familyId:
      "cmsugf1hd0000hccduvj3osk6",
    userId: "test-user",
    notebookId:
      "cmsus7bmj0000z0cdywn4w7ve",
    conversationContext: [],
  });

  console.dir(result, {
    depth: null,
  });
}

main().catch((error) => {
  console.error("RAG failure-path test failed:", error);
  process.exit(1);
});