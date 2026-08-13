# Family Brain — RAG Architecture

## 1. Purpose

This document defines the Retrieval-Augmented Generation (RAG) architecture for Family Brain.

RAG is a core capability of Family Brain.

The system must retrieve relevant, authorized evidence from the user's knowledge sources before generating an AI response.

The goal is not merely to generate an answer.

The goal is to generate an answer that is:

- Grounded in available evidence
- Permission-aware
- Traceable
- Citable
- Explainable
- Resistant to hallucination
- Reproducible where possible

This document is the technical source of truth for the Family Brain RAG pipeline.

Major changes to the RAG architecture require explicit review.

---

# 2. RAG Principles

Family Brain follows these principles:

1. Retrieval happens before generation.
2. Only authorized information may be retrieved.
3. Private family information must remain isolated according to permissions.
4. Every factual answer derived from stored sources should have supporting citations.
5. The model must not invent unavailable information.
6. Low-confidence retrieval must result in uncertainty rather than fabricated answers.
7. Source metadata must survive the complete ingestion and retrieval pipeline.
8. Citation information must be generated from the same evidence used for the answer.
9. External web information must remain distinguishable from user-owned sources.
10. RAG logic must remain independent from the HTTP transport layer.
11. Retrieval quality must be evaluated independently from LLM quality.
12. The system must be designed so retrieval strategies can evolve without rewriting the application.

---

# 3. Complete RAG Lifecycle

The complete Family Brain RAG lifecycle consists of two major pipelines:

```text
Ingestion Pipeline
        +
Query Pipeline
```

The ingestion pipeline prepares trusted knowledge.

The query pipeline retrieves authorized knowledge and generates an evidence-grounded response.

---

# 4. Ingestion Pipeline

The ingestion pipeline is responsible for converting a source into searchable knowledge.

The complete flow is:

Source
  ↓
Upload
  ↓
Secure Storage
  ↓
Validation
  ↓
Create Source Record
  ↓
Create Ingestion Job
  ↓
Content Extraction
  ↓
OCR if Required
  ↓
Content Normalization
  ↓
Metadata Extraction
  ↓
Chunking
  ↓
Chunk Validation
  ↓
Embedding Generation
  ↓
Pinecone Indexing
  ↓
Index Verification
  ↓
Source READY

Each stage must have a defined responsibility and failure state.

---

# 5. Source Upload

When a user uploads a source:

The authenticated user is identified.
The target family is identified.
The target notebook is identified.
Authorization is checked.
The source metadata is validated.
The file is stored securely.
A source record is created.
An ingestion job is created.

The API should return quickly rather than waiting for the complete ingestion pipeline.

Example:

POST /sources
        ↓
Source created
        ↓
Status = PROCESSING
        ↓
Background ingestion
---

# 6. Source Ownership

Every source must be associated with an ownership and access context.

Conceptually:

Family
  ↓
Notebook
  ↓
Source
  ↓
Chunks
  ↓
Vectors

The vector representation must retain enough metadata to reconstruct the authorization context.

At minimum, retrieval metadata should support concepts such as:

familyId
notebookId
sourceId
ownerUserId
visibility

Additional permission metadata may be included when required.

---

# 7. Source Validation

Before processing, the source must be validated.

Validation may include:

File type
File size
File integrity
Supported format
URL validity
Source ownership
Permission to ingest
Duplicate detection where applicable

Invalid sources should not enter the normal ingestion pipeline.

The source should transition to an appropriate failure state.

---

# 8. Content Extraction

The extraction stage converts the original source into machine-readable content.

Examples:

PDF
PDF
 ↓
Text extraction
 ↓
Page-aware content
DOC/DOCX
Document
 ↓
Text extraction
 ↓
Structured content
Image / Scan
Image
 ↓
OCR
 ↓
Extracted text
Website
URL
 ↓
Web extraction
 ↓
Clean document content
YouTube
YouTube URL
 ↓
Transcript extraction
 ↓
Timestamp-aware content
VTT / SRT
Transcript
 ↓
Timestamp-aware parsing
 ↓
Structured transcript segments

The extraction layer must preserve useful source metadata.

---

# 9. OCR Handling

OCR is used when the source does not contain usable machine-readable text.

Examples:

Scanned documents
Photographs
Image-based PDFs
Handwritten documents where supported

OCR output must not automatically be treated as perfectly accurate.

The system should preserve an indication that content was OCR-derived when appropriate.

If OCR confidence is insufficient, the AI response should communicate uncertainty.

Example:

I can read most of this prescription, but the name of one medication is not clear enough for me to identify reliably.

The system must never fabricate unreadable content.

---

# 10. Content Normalization

Extracted content should be normalized before chunking.

Normalization may include:

Removing unnecessary whitespace
Normalizing line breaks
Removing extraction artifacts
Preserving page boundaries
Preserving timestamps
Preserving headings
Preserving document sections
Preserving source references

Normalization must not destroy information required for citation.

---

# 11. Metadata Extraction

Metadata is a critical part of the RAG architecture.

Each chunk must carry enough metadata to identify:

Family
Notebook
Source
Source type
Owner
Visibility
Document section
Page number where available
Timestamp where available
Original source reference
Chunk identifier

Example:

{
  "familyId": "family_123",
  "notebookId": "notebook_456",
  "sourceId": "source_789",
  "ownerUserId": "user_001",
  "visibility": "PRIVATE",
  "sourceType": "PDF",
  "page": 7,
  "chunkId": "chunk_042"
}

The exact metadata schema is defined by the database and vector-storage implementation.

---

# 12. Chunking Strategy

Chunking is the process of dividing extracted content into retrieval units.

Family Brain should not use one universal chunking strategy for every source.

Chunking should consider source structure.

Examples:

Normal Documents

Use semantic or structure-aware chunks based on:

Paragraphs
Headings
Sections
Logical boundaries
Financial Statements

Prefer preserving:

Statement sections
Transaction groups
Tables
Account information
Medical Documents

Prefer preserving:

Diagnosis sections
Prescription sections
Test results
Doctor instructions
Follow-up instructions
Transcripts

Preserve:

Timestamp
Speaker information where available
Natural topic boundaries
Websites

Preserve:

Page title
Headings
Sections
Source URL

The chunking strategy must prioritize retrieval quality and citation accuracy.

---

# 13. Chunk Size

Chunk size should not be treated as a fixed universal number.

The system should balance:

Too Small
    ↓
Insufficient context

Too Large
    ↓
Poor retrieval precision

Initial chunking parameters should be configurable.

The system should support experimentation without requiring architectural changes.

---

# 14. Chunk Overlap

Chunk overlap may be used to preserve context across chunk boundaries.

Overlap should be applied carefully.

Excessive overlap can:

Increase storage
Increase embedding cost
Create duplicate retrieval results
Reduce retrieval diversity

The overlap strategy should therefore be configurable and evaluated.

---

# 15. Chunk Identity

Every chunk must have a stable identity.

Conceptually:

sourceId + processingVersion + chunkIndex

or another deterministic identifier.

Stable chunk identity helps with:

Re-indexing
Deletion
Retry
Deduplication
Citation mapping
Version management
---

# 16. Embedding Generation

After chunking, each chunk is converted into a vector representation.

Conceptually:

Chunk
 ↓
Embedding Provider
 ↓
Embedding Vector

The initial embedding provider is OpenAI.

However, embedding generation must remain behind an abstraction.

Conceptually:

EmbeddingProvider
        ↓
OpenAIEmbeddingAdapter

This allows the embedding provider to be replaced later.

---

# 17. Embedding Model Versioning

Embedding configuration should be version-aware.

The system should track:

Embedding provider
Embedding model
Embedding dimension
Processing version

This becomes important when changing embedding models.

Changing embedding models may require re-indexing existing sources.

---

# 18. Vector Database

Pinecone is the initial vector database.

The vector database stores:

Vector
+
Retrieval Metadata

The vector database is not the primary source of truth for application data.

PostgreSQL remains the authoritative system for application records.

Pinecone is responsible for vector retrieval.

---

# 19. Vector Namespace Strategy

The system must maintain logical isolation between families and their knowledge.

The exact Pinecone namespace strategy should be selected during implementation based on scale and operational requirements.

Regardless of the physical namespace strategy, retrieval must always enforce:

familyId
notebookId
permission scope

as appropriate.

Vector isolation must never depend solely on frontend behavior.

---

# 20. Vector Metadata

Each vector must contain sufficient metadata to identify its source and enforce retrieval constraints.

Example:

{
  "familyId": "family_123",
  "notebookId": "notebook_456",
  "sourceId": "source_789",
  "ownerUserId": "user_001",
  "visibility": "PRIVATE",
  "sourceType": "PDF",
  "page": 7,
  "chunkId": "chunk_042"
}

Metadata should also support citation generation.

---

# 21. Index Verification

After vectors are written to Pinecone, the system should verify that indexing succeeded.

The source should not immediately be marked READY simply because the write request returned successfully.

The system should verify the expected indexing state.

Conceptually:

Embedding
 ↓
Pinecone Upsert
 ↓
Verification
 ↓
READY

If verification fails:

PROCESSING
 ↓
FAILED

with an appropriate error state.

---

# 22. Ingestion Status

Sources should have explicit processing states.

Example:

UPLOADING
PROCESSING
READY
FAILED

Additional states may be introduced if required.

The UI should reflect these states.

The backend remains the source of truth for processing status.

---

# 23. Re-indexing

Sources must support re-indexing.

Re-indexing may be required when:

Extraction logic changes
Chunking changes
Embedding model changes
Metadata changes
Retrieval strategy changes
Source content is replaced

Re-indexing should not corrupt the existing source.

Prefer version-aware processing:

Source
 ├── Processing Version 1
 └── Processing Version 2

The active version should be clearly identified.

---

# 24. Source Deletion

Deleting a source must remove or invalidate its associated vector data.

Conceptually:

Delete Source
 ↓
Authorization Check
 ↓
Delete / Invalidate Vectors
 ↓
Update Source State
 ↓
Delete / Retain Original According to Product Policy

A deleted source must not remain retrievable.

---

# 25. Query Pipeline

The query pipeline begins when an authenticated user asks a question.

The complete flow is:

User Question
      ↓
Authentication
      ↓
Authorization
      ↓
Query Validation
      ↓
Query Understanding
      ↓
Permission Scope
      ↓
Metadata Filters
      ↓
Vector Retrieval
      ↓
Candidate Chunks
      ↓
Relevance Evaluation
      ↓
Context Construction
      ↓
LLM Generation
      ↓
Citation Mapping
      ↓
Evidence Validation
      ↓
Response
---

# 26. Authentication Before Retrieval

The system must identify the authenticated user before retrieval begins.

The retrieval layer must never operate on an untrusted user identity supplied only by the client.

Example:

Request
 ↓
Session
 ↓
Authenticated User
 ↓
Family Membership
 ↓
Allowed Resources
 ↓
Retrieval
---

# 27. Authorization-Aware Retrieval

Authorization is one of the most important parts of Family Brain RAG.

The system must never retrieve information solely because it is semantically relevant.

The information must also be accessible to the requesting user.

Conceptually:

Question
   ↓
Who is asking?
   ↓
Which family?
   ↓
Which notebooks?
   ↓
Which sources?
   ↓
Which permissions?
   ↓
Allowed retrieval scope

Only then should vector search execute.

---

# 28. Permission Filtering

The retrieval query must include the appropriate metadata filters.

Conceptually:

familyId = currentFamily
AND
notebookId IN allowedNotebooks
AND
source visibility is permitted

The exact permission expression depends on the finalized authorization model.

The important rule is:

Unauthorized content must never enter the retrieved candidate set.

Filtering after retrieval is not sufficient when the underlying vector search can expose unauthorized candidates.

---

# 29. Query Understanding

Before retrieval, the system may classify or transform the user query.

Potential tasks include:

Identifying query intent
Identifying referenced entities
Detecting dates
Identifying source-related constraints
Expanding ambiguous terminology

Query rewriting must not introduce unsupported facts.

The original user question should remain available for final answer generation.

---

# 30. Retrieval

The initial retrieval mechanism is vector similarity search using Pinecone.

Conceptually:

Question
 ↓
Query Embedding
 ↓
Pinecone Search
 ↓
Top K Candidates

The value of K should be configurable and evaluated.

Retrieval should favor relevant evidence rather than simply returning the largest possible number of chunks.

---

# 31. Retrieval Diversity

The system should avoid allowing one source or one highly duplicated section to dominate the complete context unnecessarily.

Where appropriate, retrieval should consider:

Relevance
Source diversity
Section diversity
Duplicate suppression

This is especially important when multiple copies or versions of the same document exist.

---

# 32. Relevance Threshold

The system should support a relevance threshold.

If retrieved results are too weak, the system should not blindly send them to the LLM.

Conceptually:

Search
 ↓
Relevant?
 ├── Yes → Continue
 └── No  → Insufficient Evidence

This reduces hallucination risk.

---

# 33. Reranking

Reranking may be introduced when vector similarity alone is insufficient.

Conceptually:

Vector Search
 ↓
Candidate Set
 ↓
Reranker
 ↓
Best Evidence

The reranking layer must remain replaceable.

Reranking should only be added when evaluation demonstrates that it improves retrieval quality.

34. Context Construction

Retrieved chunks must be converted into a controlled context for the LLM.

Each context item should preserve:

Source identity
Source type
Relevant metadata
Chunk content
Citation reference

Conceptually:

Context
├── Evidence A
├── Evidence B
├── Evidence C
└── Evidence D

The context should contain only information relevant to the current request and authorized for the user.

---

# 35. Context Limits

The system must respect the model's context limits.

If too much information is retrieved, the system should intelligently reduce the context rather than blindly passing every result to the model.

Possible strategies include:

Relevance ranking
Deduplication
Summarization of intermediate evidence
Section selection
Query-specific filtering
---

# 36. Grounded Generation

The LLM should receive explicit instructions to answer using the supplied evidence.

Conceptually:

System Instructions
+
User Question
+
Retrieved Evidence
        ↓
LLM
        ↓
Grounded Answer

The model must be instructed:

Use provided evidence
Do not invent missing information
Distinguish evidence from inference
State uncertainty when evidence is insufficient
Preserve important qualifiers
---

# 37. No-Evidence Behavior

If sufficient evidence cannot be found, the system should not fabricate an answer.

Example:

I couldn't find enough information in your available documents to answer this reliably.

Where useful, the system may tell the user what information is missing.

---

# 38. Uncertainty Handling

The system must distinguish between:

Explicitly stated
        ↓
Strongly supported
        ↓
Reasonable inference
        ↓
Unknown

The AI must not present an inference as an explicit fact from a document.

For sensitive areas such as health and finance, uncertainty handling is particularly important.

---

# 39. Citation Architecture

Citations are a first-class part of the RAG system.

A citation should map an answer claim to supporting evidence.

Conceptually:

Answer Claim
     ↓
Citation
     ↓
Chunk
     ↓
Source
     ↓
Original Document
---

# 40. Citation Metadata

A citation may contain:

citationId
sourceId
chunkId
sourceType
sourceTitle
location
page
timestamp
url

Only fields applicable to the source type should be populated.

---

# 41. Citation Examples
PDF
Source: Insurance Policy
Page: 14

The viewer should open the relevant page where possible.

Website
Source: Official Website
URL: original page
YouTube
Source: Video
Timestamp: 12:34
Transcript
Source: Doctor Consultation Transcript
Timestamp: 08:21
Image
Source: Uploaded Prescription
Region / page reference where available
---

# 42. Citation Validation

The system should validate that citations refer to actual retrieved evidence.

A citation must not be generated for a source that was not part of the evidence used for the answer.

Conceptually:

Generated Answer
      ↓
Citation References
      ↓
Retrieved Evidence
      ↓
Validation

Invalid citation references must not be displayed as trustworthy evidence.

---

# 43. Source Viewer

Selecting a citation should allow the user to inspect the underlying source.

The viewer should preserve the strongest available location reference.

Examples:

PDF
 → Page

Website
 → URL

YouTube
 → Timestamp

Transcript
 → Timestamp / Chunk

Document
 → Section

Image
 → Original image

The system should make it obvious which original source supports the answer.

---

# 44. Answer Streaming

Where supported, AI responses may be streamed to the client.

Streaming should not compromise citation correctness.

The final response must contain the complete citation mapping.

Preferred conceptual flow:

Retrieve
 ↓
Generate
 ↓
Stream answer
 ↓
Resolve citations
 ↓
Finalize response

The implementation may choose a different technical mechanism as long as citations remain reliable.

---

# 45. Conversation Memory

Conversation history may be used to understand follow-up questions.

Example:

User:
How much is my EMI?

User:
When is it due?

The second question may depend on the first conversation turn.

However, conversation history must not bypass authorization.

Every retrieval operation must still apply the current user's permissions.

---

# 46. Conversation Context vs Knowledge Context

The system must distinguish between:

Conversation Context

and:

Knowledge Context

Conversation context explains what the user is talking about.

Knowledge context provides evidence from authorized sources.

The LLM should not treat conversation history as authoritative document evidence unless explicitly appropriate.

---

# 47. External Web Retrieval

Tavily and Firecrawl may provide external web information.

External web content must remain clearly separated from private family sources.

Conceptually:

Private Knowledge
      +
External Web Knowledge

The system must identify the origin of information.

For sensitive answers, external information must not silently override user-owned evidence.

---

# 48. Web Content Trust

Web content should not automatically be treated as equivalent to an uploaded official document.

The system should distinguish:

User-owned source
Official external source
General web source

Source provenance must remain visible.

---

# 49. RAG and Artifacts

Artifacts such as:

Reports
Flashcards
Quizzes
Mind maps
Key takeaways
Family briefings

must use the same authorization and evidence principles as normal chat.

An artifact must not reveal information that the requesting user could not access through normal retrieval.

---

# 50. Artifact Grounding

Artifacts should be generated from explicit evidence.

Conceptually:

Authorized Sources
 ↓
Retrieval
 ↓
Evidence Set
 ↓
Artifact Generator
 ↓
Artifact
 ↓
Citation / Provenance

Where applicable, artifacts should retain source references.

---

# 51. Family Briefings

Family Briefings are an important future intelligence capability.

The briefing system may identify:

Upcoming deadlines
Renewals
Payments
Follow-ups
Important document events
Potentially relevant changes

However, every generated item must be traceable to an underlying source or explicitly identified system event.

Example:

Car insurance expires in 12 days.

must be traceable to the relevant insurance document.

---

# 52. Cross-Document Reasoning

Family Brain should eventually support questions requiring multiple sources.

Example:

Loan Agreement
+
Recent EMI Statement
+
Previous EMI Statement
        ↓
Question
        ↓
Cross-document retrieval
        ↓
Comparison
        ↓
Grounded answer
        ↓
Multiple citations

The system must not assume that a single source contains all required information.

---

# 53. Temporal Reasoning

Some family questions depend on time.

Examples:

When does this licence expire?
How many days until the insurance renewal?
Did my EMI change this month?
What payment is due next?

Temporal information should be preserved during ingestion.

Dates should be normalized where possible while retaining the original source representation for citation.

---

# 54. Structured Information

Some information extracted from documents may eventually be stored as structured facts in PostgreSQL.

Examples:

Document expiry date
Payment due date
EMI amount
Insurance renewal date
Warranty end date
Follow-up date

This does not replace RAG.

The architecture may combine:

Structured Data
+
Vector Retrieval
+
Source Evidence

depending on the question.

---

# 55. RAG vs Structured Query

Not every question should be answered using vector search alone.

Example:

"Which bills are due this week?"

may be better served through structured data.

Whereas:

"What does my insurance policy say about accidental damage?"

is naturally suited to RAG.

The application may use routing between:

Structured Query
RAG Query
Hybrid Query

as the product evolves.

---

# 56. Hybrid Retrieval

Hybrid retrieval may eventually combine:

Semantic Search
+
Keyword Search
+
Structured Filters
+
Metadata Filters

The initial implementation should remain simple enough to evaluate.

Additional retrieval mechanisms should be introduced based on measured retrieval needs.

---

# 57. Retrieval Observability

The system should record enough information to evaluate retrieval quality.

Useful internal metrics include:

Query
Retrieval count
Retrieval scores
Selected chunks
Source IDs
Retrieval latency
Generation latency
Citation mapping
Failure reason

Sensitive content must be handled according to the security policy.

---

# 58. RAG Evaluation Dataset

A representative evaluation dataset should be maintained.

It should include questions such as:

Direct document lookup
Cross-document question
Date question
Comparison question
Ambiguous question
No-evidence question
Permission-restricted question
Multi-source question

Each evaluation case should define expected evidence.

---

# 59. Retrieval Quality Metrics

The system should eventually evaluate:

Retrieval Precision

Are retrieved chunks relevant?

Retrieval Recall

Was the required evidence retrieved?

Groundedness

Is the generated answer supported by retrieved evidence?

Citation Correctness

Do citations actually support the answer?

Authorization Correctness

Did retrieval exclude unauthorized information?

---

# 60. Failure Handling

Potential failures include:

Extraction failure
OCR failure
Embedding failure
Pinecone failure
Retrieval failure
LLM failure
Citation failure
Background job failure

Each failure must result in a controlled state.

The system must not silently return fabricated content.

---

# 61. Retry Strategy

Retryable provider failures may be retried.

Examples:

Temporary network failure
Provider timeout
Temporary service unavailability

Non-retryable failures should fail clearly.

Retries must be bounded.

The system must avoid infinite processing loops.

---

# 62. Processing Version

The ingestion pipeline should support processing versions.

A processing version may represent:

Extraction Version
Chunking Version
Embedding Model
Embedding Version
Metadata Version

This makes future re-indexing safer.

---

# 63. RAG Security Boundary

The most important security rule is:

Authorization must be enforced before private information reaches retrieval results or the LLM context.

The following must never happen:

User A
 ↓
Retrieve User B's private chunk
 ↓
LLM
 ↓
Answer

Instead:

User A
 ↓
Authorization
 ↓
Allowed Knowledge
 ↓
Retrieval
 ↓
LLM
---

# 64. RAG Privacy

The RAG pipeline must follow the security architecture defined in:

docs/SECURITY.md

RAG must not weaken the application's privacy guarantees.

Private information must not become publicly searchable.

---

# 65. Provider Independence

The following components should remain replaceable:

Embedding Provider
Vector Database
LLM Provider
Web Search Provider
Web Extraction Provider
OCR Provider

The application should depend on internal abstractions rather than provider-specific APIs wherever practical.

---

# 66. Initial Technology Choices

The initial RAG stack is:

LLM
 ↓
OpenAI model through AI SDK

Embeddings
 ↓
OpenAI Embeddings

Vector Database
 ↓
Pinecone

Web Search
 ↓
Tavily

Web Extraction
 ↓
Firecrawl

These are implementation choices, not permanent architectural dependencies.

---

# 67. End-to-End Ingestion Summary
User
 ↓
Authentication
 ↓
Authorization
 ↓
Upload
 ↓
Secure File Storage
 ↓
Source Record
 ↓
Background Job
 ↓
Extraction
 ↓
OCR if required
 ↓
Normalization
 ↓
Metadata
 ↓
Chunking
 ↓
Embeddings
 ↓
Pinecone
 ↓
Verification
 ↓
READY
---

# 68. End-to-End Query Summary
User Question
 ↓
Authentication
 ↓
Authorization
 ↓
Query Understanding
 ↓
Permission Scope
 ↓
Query Embedding
 ↓
Pinecone Retrieval
 ↓
Metadata Filtering
 ↓
Relevance Evaluation
 ↓
Context Construction
 ↓
Grounded LLM
 ↓
Citation Mapping
 ↓
Citation Validation
 ↓
Streaming / Response
---

# 69. Non-Negotiable RAG Rules

The following rules must remain stable:

Never retrieve unauthorized information.
Never send unauthorized information to the LLM.
Never fabricate evidence.
Never present unsupported claims as facts.
Every important factual answer should have supporting provenance.
Citation references must point to real evidence.
Source metadata must survive ingestion and retrieval.
Re-indexing must be safe and controlled.
Deleted sources must not remain retrievable.
External web information must remain distinguishable from private family information.
RAG must remain independent from HTTP controllers.
Provider-specific code must remain behind appropriate boundaries.
Retrieval quality must be evaluated independently.
Sensitive information must be handled according to the security architecture.
When evidence is insufficient, the system must say so.
---

# 70. Final RAG Principle

Family Brain should never optimize for:

"Give the user an answer."

It should optimize for:

"Give the user the best answer that can be supported by the evidence they are authorized to access."

Accuracy, provenance, privacy, and trust take priority over generating an answer at any cost.