import {
  validateGeneratedOutput,
} from "./output-guardrail.js";

const sources = [
  {
    sourceId: "source-1",
    chunkIndex: 0,
    text:
      "Health insurance expires in 2028.",
  },
];

function runTest(
  name: string,
  options: Parameters<
    typeof validateGeneratedOutput
  >[0],
) {
  console.log(`\n=== ${name} ===`);

  console.dir(
    validateGeneratedOutput(options),
    { depth: null },
  );
}

runTest(
  "Valid grounded answer",
  {
    answer:
      "The health insurance expires in 2028.",
    citations: [
      {
        sourceId: "source-1",
        chunkIndex: 0,
        quote:
          "Health insurance expires in 2028.",
      },
    ],
    sources,
    answerable: true,
  },
);

runTest(
  "Unsupported evidence",
  {
    answer:
      "The health insurance expires in 2035.",
    citations: [
      {
        sourceId: "source-1",
        chunkIndex: 0,
        quote:
          "Health insurance expires in 2035.",
      },
    ],
    sources,
    answerable: true,
  },
);

runTest(
  "No citations",
  {
    answer:
      "The health insurance expires in 2028.",
    citations: [],
    sources,
    answerable: true,
  },
);

runTest(
  "Not answerable",
  {
    answer:
      "The policy expires in 2028.",
    citations: [
      {
        sourceId: "source-1",
        chunkIndex: 0,
        quote:
          "Health insurance expires in 2028.",
      },
    ],
    sources,
    answerable: false,
  },
);

runTest(
  "Empty answer",
  {
    answer: "",
    citations: [
      {
        sourceId: "source-1",
        chunkIndex: 0,
        quote:
          "Health insurance expires in 2028.",
      },
    ],
    sources,
    answerable: true,
  },
);