import { getContextWindow } from "./context-retrieval.js";

const SOURCE_ID = "cmsvx49ff0000wkcdro0rnzis";

async function main() {
  const context = await getContextWindow(
    SOURCE_ID,
    0,
    {
      before: 1,
      after: 1,
    },
  );

  console.dir(context, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "Context retrieval test failed:",
    error,
  );
  process.exit(1);
});