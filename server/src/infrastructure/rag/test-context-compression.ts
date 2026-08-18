import { getContextWindow } from "./context-retrieval.js";
import { compressContext } from "./context-compression.js";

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

  const compressed = compressContext(
    context.chunks,
    6000,
  );

  console.dir(compressed, {
    depth: null,
  });
}

main().catch((error) => {
  console.error(
    "Context compression test failed:",
    error,
  );
  process.exit(1);
});