import { planQuery } from "./query-planner.js";

async function main() {
  console.log("=== Simple question ===");

  const simple = await planQuery(
    "What AI technologies are mentioned in the document?",
  );

  console.dir(simple, { depth: null });

  console.log("\n=== Conversational question ===");

  const conversational = await planQuery(
    "What about the second one?",
    [
      "User: What insurance policies are mentioned?",
      "Assistant: The documents mention health insurance and life insurance.",
    ],
  );

  console.dir(conversational, { depth: null });

  console.log("\n=== Complex question ===");

  const complex = await planQuery(
    "Compare the health insurance and life insurance and tell me which one expires first.",
  );

  console.dir(complex, { depth: null });
}

main().catch((error) => {
  console.error("Query planner test failed:", error);
  process.exit(1);
});