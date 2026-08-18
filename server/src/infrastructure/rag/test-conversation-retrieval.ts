import { planQuery } from "./query-planner.js";

async function main() {
  const conversationContext = [
    "User: What insurance policies are mentioned?",
    "Assistant: The notebook mentions health insurance and life insurance.",
  ];

  const result = await planQuery(
    "Which one expires first?",
    conversationContext,
  );

  console.log("\n=== Conversation-aware query planning ===");

  console.dir(result, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "Conversation retrieval test failed:",
    error,
  );

  process.exit(1);
});