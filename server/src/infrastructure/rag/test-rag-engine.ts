import { runRagPipeline } from "./rag-engine.js";

async function main() {
  const result = await runRagPipeline({
    question:
      "What AI technologies are mentioned in the document?",
    familyId:
      "cmsugf1hd0000hccduvj3osk6",
    userId: "test-user",
    notebookId:
      "cmsus7bmj0000z0cdywn4w7ve",
  });

  console.dir(result, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "RAG pipeline test failed:",
    error,
  );

  process.exit(1);
});