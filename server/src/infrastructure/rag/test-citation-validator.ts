import {
  validateCitations,
  type Citation,
  type CitationSource,
} from "./citation-validator.js";

const sources: CitationSource[] = [
  {
    sourceId: "source-1",
    chunkIndex: 0,
    text:
      "Health insurance expires in 2028.",
  },
  {
    sourceId: "source-2",
    chunkIndex: 1,
    text:
      "Life insurance expires in 2030.",
  },
];

function runTest(
  name: string,
  citations: Citation[],
) {
  console.log(`\n=== ${name} ===`);

  console.dir(
    validateCitations(
      citations,
      sources,
    ),
    { depth: null },
  );
}

runTest(
  "Valid citation",
  [
    {
      sourceId: "source-1",
      chunkIndex: 0,
      quote:
        "Health insurance expires in 2028.",
    },
  ],
);

runTest(
  "Fake source",
  [
    {
      sourceId: "fake-source",
      chunkIndex: 99,
      quote:
        "Health insurance expires in 2028.",
    },
  ],
);

runTest(
  "Wrong chunk",
  [
    {
      sourceId: "source-1",
      chunkIndex: 99,
      quote:
        "Health insurance expires in 2028.",
    },
  ],
);

runTest(
  "Quote not present",
  [
    {
      sourceId: "source-1",
      chunkIndex: 0,
      quote:
        "Health insurance expires in 2035.",
    },
  ],
);

runTest(
  "No citations",
  [],
);