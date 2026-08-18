import { ingestSource } from "./source-ingestion.js";

const SOURCE_ID = "cmsvx49ff0000wkcdro0rnzis";

async function main() {
  const result = await ingestSource(SOURCE_ID);

  console.log("Full ingestion successful:");
  console.dir(
    {
      sourceId: result.sourceId,
      type: result.type,
      pages: result.pages,
      characters: result.text.length,
      chunks: result.chunks.length,
    },
    { depth: null },
  );

  result.chunks.forEach((chunk) => {
    console.log(`\nChunk ${chunk.index}:`);
    console.log(chunk.text);
  });
}

main().catch((error) => {
  console.error("Ingestion test failed:", error);
  process.exit(1);
});