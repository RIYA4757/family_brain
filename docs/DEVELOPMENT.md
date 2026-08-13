# Family Brain — Development Specification

## 1. Purpose

This document defines the development standards and engineering workflow for Family Brain.

The goal is to keep the codebase:

- Modular
- Maintainable
- Testable
- Loosely coupled
- Easy to extend
- Easy to debug
- Easy to understand
- Safe for production evolution

This document is a development source of truth.

Major structural changes should be reviewed before implementation.

---

# 2. Core Development Principles

Family Brain follows these principles:

1. Keep responsibilities separated.
2. Avoid tightly coupled modules.
3. Prefer small focused modules over large files.
4. Keep business logic outside controllers.
5. Keep provider-specific logic inside adapters.
6. Keep database access behind persistence boundaries.
7. Keep AI orchestration separate from HTTP transport.
8. Keep ingestion independent from the user interface.
9. Make long-running operations asynchronous.
10. Prefer explicit interfaces over hidden dependencies.
11. Write code that can be replaced or extended without rewriting unrelated modules.
12. Do not introduce abstractions without a clear reason.
13. Do not duplicate business logic.
14. Do not put temporary experiments into production modules.

---

# 3. Technology Structure

Family Brain consists of two primary applications:

```text
Family Brain
│
├── client
│   └── Next.js application
│
└── server
    └── Express + TypeScript application

The client and server must remain independently understandable.

The client must not directly access:

PostgreSQL
Prisma
Pinecone
Cloudinary server credentials
OpenAI server credentials
Tavily credentials
Firecrawl credentials

All protected operations must go through the server API.
```


---

# 4. Client Architecture

The frontend uses:

Next.js
React
TypeScript
shadcn/ui
Tailwind CSS
TanStack Query
Zustand

The frontend is responsible for:

UI rendering
User interaction
Client-side state
API communication
Loading states
Error presentation
Source upload interface
Notebook interface
Conversation interface
Citation display
Artifact presentation

The frontend must not contain core business rules that belong to the server.


---

# 5. Client Folder Structure

The client should follow a predictable structure.

Conceptually:

client/
│
├── app/
│   ├── (auth)/
│   ├── dashboard/
│   ├── notebooks/
│   ├── settings/
│   ├── api/
│   └── layout.tsx
│
├── components/
│   ├── ui/
│   ├── layout/
│   ├── notebooks/
│   ├── sources/
│   ├── chat/
│   ├── citations/
│   ├── artifacts/
│   └── briefing/
│
├── features/
│   ├── auth/
│   ├── family/
│   ├── notebooks/
│   ├── sources/
│   ├── chat/
│   ├── artifacts/
│   └── reminders/
│
├── hooks/
│
├── lib/
│   ├── api/
│   ├── query/
│   ├── utils/
│   └── validation/
│
├── stores/
│
├── types/
│
└── styles/

The exact structure may evolve, but responsibilities must remain separated.


---

# 6. Server Architecture

The backend uses:

Express
TypeScript
Prisma
PostgreSQL

The server is responsible for:

Authentication integration
Authorization
API endpoints
Application services
Domain rules
Persistence
Ingestion orchestration
Retrieval orchestration
AI orchestration
External provider integration
Background jobs
Audit logging

---

# 7. Server Folder Structure

The server should follow a layered and feature-oriented structure.

Conceptually:

server/
│
├── src/
│   │
│   ├── config/
│   │
│   ├── routes/
│   │
│   ├── controllers/
│   │
│   ├── middleware/
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── family/
│   │   ├── notebooks/
│   │   ├── sources/
│   │   ├── ingestion/
│   │   ├── retrieval/
│   │   ├── chat/
│   │   ├── citations/
│   │   ├── artifacts/
│   │   ├── reminders/
│   │   └── audit/
│   │
│   ├── domain/
│   │
│   ├── application/
│   │
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── storage/
│   │   ├── vector/
│   │   ├── ai/
│   │   ├── search/
│   │   ├── scraping/
│   │   ├── auth/
│   │   └── jobs/
│   │
│   ├── shared/
│   │
│   └── app.ts
│
├── prisma/
│
└── tests/

This structure is a guideline for responsibilities, not a requirement that every module must contain every possible file.


---

# 8. Module Boundaries

Each major capability should have a clear module boundary.

Examples:

auth
family
notebooks
sources
ingestion
retrieval
chat
citations
artifacts
reminders
audit

A module should own its own business logic.

For example:

sources/

should contain source-related operations rather than placing source logic inside unrelated chat files.


---

# 9. Controller Responsibility

Controllers are responsible for HTTP concerns.

A controller may:

Read request parameters
Read authenticated user information
Validate request input
Call an application service
Return an HTTP response

Controllers must not contain:

Complex business logic
Prisma queries
Pinecone queries
OpenAI calls
Document chunking
Embedding logic
RAG orchestration

Preferred flow:

HTTP Request
    ↓
Route
    ↓
Middleware
    ↓
Controller
    ↓
Application Service
    ↓
Domain / Repository / Provider
    ↓
Response

---

# 10. Application Services

Application services orchestrate use cases.

Examples:

CreateFamily
InviteFamilyMember
CreateNotebook
UploadSource
StartIngestion
AskQuestion
GenerateArtifact
CreateReminder
UpdatePermission

An application service may coordinate multiple components.

Example:

AskQuestion
    ↓
Authorization
    ↓
Retrieve Context
    ↓
Generate Answer
    ↓
Create Citations
    ↓
Persist Message
    ↓
Return Response

Application services should not contain provider-specific implementation details.


---

# 11. Domain Layer

The domain layer contains important business rules.

Examples:

A user cannot access another family's private notebook.
A family member cannot access a source without permission.
A citation must refer to valid evidence.
A source cannot be considered READY before required indexing completes.
An artifact generated from private information must inherit the appropriate access restrictions.

Domain logic should remain independent of:

Express
Prisma
Next.js
Pinecone
OpenAI
Cloudinary

---

# 12. Infrastructure Layer

Infrastructure contains implementations for external systems.

Examples:

PostgreSQL
Prisma
Pinecone
Cloudinary
OpenAI
AI SDK
Tavily
Firecrawl
Authentication provider
Background job system

Provider-specific code belongs here.


---

# 13. Provider Adapter Pattern

External providers must be accessed through interfaces or service boundaries.

Examples:

EmbeddingProvider
VectorStore
LLMProvider
FileStorage
WebSearch
WebExtractor
AuthProvider
JobProcessor

Example:

Application
    ↓
EmbeddingProvider
    ↓
OpenAIEmbeddingAdapter

The application should not directly depend on OpenAI SDK calls throughout the codebase.

This allows providers to be replaced later.


---

# 14. Configuration Management

Environment-specific configuration must be stored through environment variables.

Examples:

DATABASE_URL
OPENAI_API_KEY
PINECONE_API_KEY
CLOUDINARY_URL
TAVILY_API_KEY
FIRECRAWL_API_KEY
AUTH_SECRET

Secrets must never be committed to Git.

The application should access configuration through a centralized configuration module rather than repeatedly reading process.env throughout business logic.


---

# 15. Validation

External input must be validated at system boundaries.

Validation is required for:

API requests
Authentication inputs
File metadata
Notebook creation
Permission changes
Chat requests
Artifact requests
URL ingestion
Query parameters

Invalid input must fail early.

Validation libraries may be introduced where appropriate.


---

# 16. Error Handling

Errors must be handled consistently.

The backend should distinguish between:

Validation errors
Authentication errors
Authorization errors
Not-found errors
Provider errors
Processing errors
Database errors
Unexpected system errors

The API should return predictable error structures.

Sensitive internal details must not be exposed to clients.

Example:

Internal:
Database connection details
Provider credentials
Stack traces

Client:
"Unable to process this document right now."

Detailed diagnostics should remain in server logs.


---

# 17. Logging

Logging must be structured and useful for debugging.

Logs may include:

Request ID
User ID where appropriate
Family ID
Source ID
Processing job ID
Operation name
Processing duration
Error category

Logs must not unnecessarily contain:

Passwords
API keys
Payment credentials
Full medical documents
Full private financial documents
Authentication secrets

---

# 18. Background Processing

Long-running operations must not block normal API requests.

Examples:

File extraction
OCR
Chunking
Embedding
Pinecone indexing
Document analysis
Artifact generation

Preferred architecture:

API
 ↓
Create Processing Job
 ↓
Persist Job State
 ↓
Background Worker
 ↓
Process
 ↓
Update State

The user should receive a processing status rather than waiting for the entire operation to finish.


---

# 19. Ingestion Architecture

Ingestion must remain independent from the frontend.

The ingestion pipeline should follow:

Source
  ↓
Validation
  ↓
Extraction
  ↓
OCR if required
  ↓
Normalization
  ↓
Metadata Extraction
  ↓
Chunking
  ↓
Embedding
  ↓
Vector Indexing
  ↓
Validation
  ↓
READY

Each stage should have a clear responsibility.


---

# 20. RAG Architecture

The RAG implementation must remain independent from the HTTP layer.

The high-level flow is:

User Question
      ↓
Authentication
      ↓
Authorization
      ↓
Query Understanding
      ↓
Retrieval Filter
      ↓
Vector Search
      ↓
Candidate Chunks
      ↓
Filtering / Ranking
      ↓
Context Construction
      ↓
LLM
      ↓
Grounded Answer
      ↓
Citation Resolution
      ↓
Response

RAG logic must not be implemented directly inside Express controllers.

The complete RAG design is defined separately in:

docs/RAG.md

---

# 21. AI SDK Usage

AI SDK may be used as the orchestration layer for model interaction and streaming.

The application must not spread AI SDK-specific implementation throughout unrelated business modules.

Preferred boundary:

Application Service
       ↓
LLM Interface
       ↓
AI SDK Adapter
       ↓
OpenAI Model

This allows the underlying model or provider to change later.


---

# 22. Embedding Architecture

Embedding generation must be isolated behind an embedding interface.

Conceptually:

Chunk
 ↓
EmbeddingProvider
 ↓
Embedding Model
 ↓
Vector
 ↓
Pinecone

The embedding model must be configurable.

The application must not assume that OpenAI is the only possible future embedding provider.


---

# 23. File Storage Architecture

Files must be stored through a storage abstraction.

Example:

FileStorage
    ↓
CloudinaryAdapter

The application should store:

Provider reference
Storage key
File metadata

rather than embedding provider-specific logic into business modules.


---

# 24. Web Search and Web Extraction

External web capabilities must remain separate from the core RAG system.

Possible providers:

WebSearch
    ↓
Tavily

WebExtractor
    ↓
Firecrawl

Web information must not automatically become trusted family knowledge.

External web content and user-owned private sources must remain distinguishable.


---

# 25. Authentication and Authorization

Authentication establishes identity.

Authorization determines access.

These must remain separate concepts.

Preferred flow:

Request
  ↓
Authentication Middleware
  ↓
Authenticated User
  ↓
Authorization
  ↓
Resource Access

Authorization must be checked at the server.

The client must never be considered a trusted authorization boundary.


---

# 26. API Design

API endpoints should represent application capabilities rather than database tables.

Prefer:

POST /api/sources
POST /api/chat
POST /api/notebooks
POST /api/families/:id/invitations

rather than exposing raw database operations.

API contracts should be documented in:

docs/API.md

---

# 27. API Versioning

The API should be designed so future versions can be introduced without breaking existing clients.

If versioning becomes necessary, the preferred approach is:

/api/v1/...
/api/v2/...

Breaking API changes require explicit review.


---

# 28. Frontend Data Fetching

TanStack Query should be used for server state.

Examples:

Notebook lists
Source lists
Processing status
Conversations
Family members
Artifacts
Reminders

Zustand should be reserved for client-side application state where appropriate.

Examples:

UI preferences
Sidebar state
Temporary client interaction state
Selected UI context

Server state should not unnecessarily be duplicated into Zustand.


---

# 29. UI Component Strategy

shadcn/ui components should provide the foundation for reusable UI.

Shared components should live in:

components/ui/

Feature-specific components should live inside their relevant feature/module.

Avoid creating a single massive component file.

Prefer:

SourceUploader
SourceList
SourceStatus
CitationCard
ChatInput
ChatMessage
ArtifactViewer
FamilyBriefing

over one large component responsible for everything.


---

# 30. TypeScript Standards

TypeScript should be used throughout the client and server.

Avoid:

any

unless there is a documented reason.

Prefer:

Explicit types
Interfaces
Typed API contracts
Typed service boundaries
Typed provider adapters

Shared types should only be created where they genuinely represent shared contracts.


---

# 31. Naming Conventions

Use descriptive names.

Examples:

sourceService
retrievalService
citationService
embeddingProvider
vectorStore
fileStorage

Avoid ambiguous names such as:

helper
utils2
data
thing
manager
temp
testService

unless the responsibility is genuinely generic.


---

# 32. File Size and Responsibility

Files should remain focused.

If a file starts handling unrelated responsibilities, split it.

For example, avoid:

chatService.ts

containing:

Authentication
Database queries
Retrieval
Embedding
LLM calls
Citation formatting
Reminder creation

Instead:

chat/
├── chat.controller.ts
├── chat.service.ts
├── chat.types.ts
└── chat.mapper.ts

retrieval/
├── retrieval.service.ts
└── retrieval.types.ts

citations/
├── citation.service.ts
└── citation.types.ts

---

# 33. Testing Strategy

Testing should exist at multiple levels.

Unit Tests

Test:

Domain rules
Utility functions
Chunking
Metadata extraction
Permission calculations
Citation mapping
Integration Tests

Test:

Database interactions
API endpoints
Authentication flows
Authorization
Ingestion stages
Provider adapters
End-to-End Tests

Test critical user journeys.

Examples:

Login
 ↓
Create Family
 ↓
Create Notebook
 ↓
Upload Source
 ↓
Wait for Processing
 ↓
Ask Question
 ↓
Receive Grounded Answer
 ↓
Open Citation

---

# 34. RAG Evaluation

RAG must not be considered complete simply because the application returns an answer.

Evaluation should cover:

Retrieval relevance
Retrieval completeness
Groundedness
Citation correctness
Authorization filtering
Hallucination behavior
Uncertainty handling

Representative evaluation data should be maintained as the RAG system evolves.


---

# 35. Ingestion Idempotency

Ingestion operations should be retry-safe.

If a job fails and runs again, the system must not unnecessarily create duplicate vectors or corrupted source state.

Operations should use:

Stable identifiers
Processing versions
Job identifiers
Idempotent writes
Explicit status transitions

---

# 36. Git Workflow

Git is the source control system.

Changes should be committed in logical units.

Examples:

chore: initialize project
docs: define product specification
docs: define system architecture
docs: define database specification
feat: implement authentication
feat: implement notebook management
feat: implement source ingestion
feat: implement retrieval pipeline
feat: implement grounded chat
fix: handle failed source processing

Avoid large commits containing unrelated changes.


---

# 37. Branching Strategy

The project begins with:

main

Feature branches should be used when development becomes sufficiently complex.

Example:

main
  │
  ├── feature/auth
  ├── feature/source-ingestion
  ├── feature/rag
  └── feature/artifacts

Changes should be merged only after the relevant functionality is tested.


---

# 38. Commit Rules

Commits should:

Describe the actual change
Be small enough to understand
Avoid unrelated modifications
Avoid committing secrets
Avoid committing generated files unnecessarily

Examples:

feat: add family membership model
feat: add source upload flow
feat: add ingestion status tracking
feat: implement vector retrieval
fix: enforce notebook authorization
docs: update RAG architecture

---

# 39. VS Code AI Agent Usage

The VS Code AI Agent is an optional development assistant.

It must not become the source of architectural decisions.

The human-approved architecture and product documents remain authoritative.

The AI Agent may assist with:

Repetitive code generation
Refactoring
Test generation
Commit preparation
File navigation
Boilerplate
Documentation updates

The AI Agent must not independently change:

Product direction
Security model
Database architecture
RAG architecture
Permission model
Provider boundaries
Core system architecture

without explicit review.


---

# 40. Documentation Discipline

Important architectural decisions must be documented.

The main documentation sources are:

docs/
├── PRODUCT.md
├── ARCHITECTURE.md
├── DATABASE.md
├── RAG.md
├── SECURITY.md
├── API.md
└── DEVELOPMENT.md

When implementation changes a fundamental architectural decision, the corresponding documentation must be updated.

Documentation should not describe functionality that does not exist unless explicitly marked as planned.


---

# 41. Decision Records

Major architectural decisions should be recorded in:

docs/decisions/

Examples:

ADR-001-database-choice.md
ADR-002-vector-database.md
ADR-003-authentication.md
ADR-004-background-processing.md

Decision records should explain:

Problem
Options considered
Decision
Reason
Consequences

---

# 42. No Hidden Coupling

The following patterns should be avoided:

Controller → Prisma directly
Controller → Pinecone directly
Controller → OpenAI directly
React Component → Database
React Component → Cloudinary secret
Chat Service → Provider-specific implementation
Ingestion → UI-specific code

Preferred:

Controller
   ↓
Application Service
   ↓
Interface
   ↓
Infrastructure Adapter

---

# 43. Feature Addition Rule

When adding a new feature, determine first:

Which domain does it belong to?
Which module owns it?
Which application service is required?
Which persistence changes are required?
Which provider boundaries are required?
Which API contract is required?
Which UI components are required?
Which tests are required?
Which documentation must change?

Do not immediately start writing code before answering these questions for major features.


---

# 44. Change Safety

Existing working functionality must not be unnecessarily rewritten when adding a new feature.

Preferred approach:

Existing Flow
     │
     ├── remains stable
     │
     └── New Capability
             ↓
        New Module / Adapter

Avoid modifying unrelated modules simply because a new feature is being added.


---

# 45. Refactoring Rule

Refactoring is allowed when it improves:

Maintainability
Correctness
Testability
Security
Performance
Separation of concerns

However, refactoring must preserve existing behavior unless the change is explicitly intended.

Large refactors should be isolated into their own commits.


---

# 46. Production Readiness

Before considering a feature production-ready, verify:

Authentication
Authorization
Input validation
Error handling
Logging
Database consistency
Retry behavior
Security boundaries
Tests
RAG grounding where applicable
Citation correctness
Failure handling
Observability

A feature is not considered complete merely because the happy-path UI works.


---

# 47. Non-Negotiable Development Rules

The following rules must remain stable:

Do not put business logic in controllers.
Do not put database queries directly inside UI components.
Do not expose provider secrets to the client.
Do not allow the client to bypass server authorization.
Do not tightly couple business logic to external providers.
Do not mix ingestion logic with UI logic.
Do not mix RAG orchestration with HTTP transport.
Do not duplicate business logic across client and server unnecessarily.
Do not introduce global state without a clear reason.
Do not commit secrets.
Do not allow untracked experimental code to become production code accidentally.
Do not change the core architecture casually.
Do not add a technology merely because it is available.
Prefer the simplest architecture that satisfies the production requirement.
Every major feature must preserve existing working flows.

---

# 48. Development Source of Truth

The development hierarchy is:

Product Requirements
        ↓
System Architecture
        ↓
Database Architecture
        ↓
RAG Architecture
        ↓
Security Architecture
        ↓
API Contracts
        ↓
Implementation
        ↓
Tests

Implementation must follow the approved architecture.

If implementation reveals a genuine architectural problem, stop and review the architecture before introducing a workaround.


---

# 49. Final Development Principle

Family Brain should be built as a production system, not as a collection of demo features.

Every major component should have:

A clear responsibility
A clear boundary
A clear dependency direction
A clear failure strategy
A clear test strategy
A clear ownership model

The goal is not to write the most code.

The goal is to build a system that can continue evolving without becoming fragile.