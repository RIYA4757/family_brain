# Family Brain — System Architecture

## 1. Purpose

This document defines the technical architecture of Family Brain.

The architecture is designed to support:

- Secure family accounts
- Multiple family members
- Permission-controlled private information
- Multiple notebooks
- Multiple source types
- Background document ingestion
- Complete end-to-end RAG
- Grounded AI responses
- Source citations
- Document intelligence
- Family briefings
- Future artifacts and intelligence features
- Production deployment
- Future provider replacement without major rewrites

This document is a technical source of truth.

Major architectural changes require explicit review before implementation.

---

# 2. Architectural Philosophy

Family Brain follows these principles:

## 2.1 Loose Coupling

Major application capabilities must not be tightly coupled to one another.

Changing:

- LLM provider
- Embedding provider
- Vector database
- File storage provider
- Web-search provider
- Authentication implementation
- Background processing provider

should not require rewriting unrelated business logic.



## 2.2 Separation of Concerns

Each layer has a clearly defined responsibility.

The following responsibilities must remain separate:

- UI
- API transport
- Authentication
- Authorization
- Domain logic
- Application services
- Persistence
- Ingestion
- Retrieval
- AI generation
- External providers
- Background processing

No single layer should become responsible for the entire application workflow.



## 2.3 Dependency Direction

Dependencies should flow toward stable application/domain abstractions.

Preferred direction:

```text
Client
  ↓
API
  ↓
Application Services
  ↓
Domain
  ↓
Interfaces
  ↓
Infrastructure Adapters
  ↓
External Providers

The dependency direction is intentional and must be preserved throughout the project.

Higher-level business logic must not depend directly on infrastructure-specific implementations.

Infrastructure must implement defined interfaces rather than dictate application or domain behavior.

This allows external providers to be replaced or upgraded without requiring changes across unrelated parts of the application.

```


## 2.4 Provider Independence

External providers must be accessed through clearly defined boundaries.

Examples:

EmbeddingProvider
VectorStore
LLMProvider
FileStorage
WebSearch
WebExtractor
AuthProvider
JobProcessor

The application should depend on these abstractions rather than provider-specific implementation details.

For example:

Application
     ↓
EmbeddingProvider
     ↓
OpenAIEmbeddingProvider

rather than:

Application
     ↓
OpenAI SDK

being used throughout the codebase.

## 2.5 Additive Evolution

New functionality should preferably be introduced as a new module, service, or adapter rather than by modifying unrelated existing functionality.

Examples:

Adding a new artifact should not require rewriting ingestion.
Adding a new embedding provider should not require changing notebook logic.
Adding a new storage provider should not require changing permissions.
Adding a new AI feature should reuse existing retrieval capabilities where appropriate.

---

Existing working functionality should remain stable.

# 3. High-Level Architecture
                         FAMILY BRAIN
                              │
                              ▼
                     ┌─────────────────┐
                     │     Next.js     │
                     │     Client      │
                     └────────┬────────┘
                              │
                         HTTPS / API
                              │
                              ▼
                     ┌─────────────────┐
                     │     Express     │
                     │   API Server    │
                     └────────┬────────┘
                              │
             ┌────────────────┼────────────────┐
             │                │                │
             ▼                ▼                ▼
       Authentication    Application       AI / RAG
             │             Services             │
             ▼                │          ┌──────┼──────┐
        Better Auth           │          ▼      ▼      ▼
                              │       Embed  Vector   LLM
                              │       OpenAI Pinecone OpenAI
                              │
                              ▼
                          PostgreSQL
                          + Prisma
                              │
                              │
                              ▼
                           Inngest
                      Background Jobs
                              │
                    ┌─────────┼─────────┐
                    ▼         ▼         ▼
               Extraction    OCR     Indexing
                    │
                    ▼
                Cloudinary

                  Public Web Intelligence
                    │             │
                    ▼             ▼
                 Firecrawl      Tavily

---


# 4. Technology Boundaries

The approved baseline technology stack is:

Frontend
Next.js
React
TypeScript
shadcn/ui
TanStack Query
Zustand
React Flow where required
Backend
Node.js
Express
TypeScript
Authentication
Better Auth
Google authentication
Session-based protected routes
MFA-ready architecture
Database
PostgreSQL
Prisma ORM
File Storage
Cloudinary
Background Processing
Inngest
Vector Database
Pinecone
Embeddings
OpenAI embedding models
LLM
OpenAI models
AI SDK
Web Extraction
Firecrawl
Web Search
Tavily

These technologies are implementation choices for the current product architecture.

They must still be accessed through appropriate application boundaries rather than being scattered throughout the codebase.

---


# 5. Repository Architecture

The project is divided into separate client and server applications.

```text
family-brain/
│
├── client/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── hooks/
│   ├── lib/
│   ├── services/
│   ├── stores/
│   ├── types/
│   └── ...
│
├── server/
│   ├── src/
│   │   ├── application/
│   │   ├── config/
│   │   ├── domain/
│   │   ├── generated/
│   │   ├── infrastructure/
│   │   ├── interfaces/
│   │   ├── middleware/
│   │   ├── modules/
│   │   ├── routes/
│   │   ├── shared/
│   │   ├── workers/
│   │   └── server.ts
│   │
│   ├── prisma/
│   └── ...
│
├── docs/
│   ├── PRODUCT.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── RAG.md
│   ├── API.md
│   ├── SECURITY.md
│   ├── DEVELOPMENT.md
│   └── decisions/
│
└── README.md
```

### Server Directory Responsibilities
application/

Contains application use cases and workflow orchestration.

Examples:

CreateNotebook
UploadSource
QueryNotebook
GenerateBriefing
InviteFamilyMember
UpdatePermissions

Application services coordinate domain logic and infrastructure through defined interfaces.

They must not contain provider-specific implementation details.

config/

Contains centralized application configuration and environment handling.

Examples:

Environment variable loading
Environment validation
Application configuration

Secrets must never be hardcoded.

domain/

Contains core Family Brain business concepts and business rules.

Examples:

User
Family
Membership
Permission
Notebook
Source
Conversation
Artifact

Domain code must remain independent of infrastructure providers and frameworks wherever practical.

generated/

Contains generated code produced by tools such as Prisma.

Generated code must not contain manually written business logic.

infrastructure/

Contains implementations that communicate with external systems.

Examples:

Database
Cloudinary
Pinecone
OpenAI
Firecrawl
Tavily
Authentication infrastructure
Background-job infrastructure

Provider-specific SDK usage belongs behind appropriate infrastructure boundaries.

interfaces/

Contains contracts used to keep application logic independent from infrastructure implementations.

Examples:

Repository interfaces
File storage interfaces
Vector store interfaces
Embedding interfaces
LLM interfaces
Web search interfaces
Web extraction interfaces
middleware/

Contains cross-cutting HTTP concerns.

Examples:

Authentication
Authorization
Request validation
Rate limiting
Error handling
Request logging
Request IDs

Authentication and authorization remain separate concerns.

modules/

Contains feature-oriented organization when a capability becomes large enough to justify its own boundary.

Examples:

Authentication
Families
Members
Permissions
Notebooks
Sources
Conversations
Artifacts
Notifications

Modules must respect the overall dependency direction.

routes/

Contains HTTP route definitions.

Routes must remain thin.

A route should primarily:

Receive the request
Validate the request
Invoke the appropriate application capability
Return the response

Routes must not contain business logic, RAG workflows, embedding generation, or provider-specific operations.

shared/

Contains genuinely reusable code that does not belong to a specific business domain.

Examples:

Error types
Result types
Constants
Logging utilities
Common validation helpers

Shared must not become a dumping ground for unrelated business logic.

workers/

Contains asynchronous and background processing.

Examples:

Document ingestion
OCR processing
Text extraction
Chunking
Embedding generation
Vector indexing
Artifact generation
Scheduled intelligence processing

Workers must use application capabilities rather than duplicating business logic.

Long-running processing must not block normal HTTP requests.

### Repository Structure Rule

The exact internal structure may evolve as implementation grows, but the following boundaries must remain stable:

Client and server remain separate.
Domain logic remains independent from infrastructure.
Application logic depends on stable abstractions.
Infrastructure implements defined interfaces.
Routes remain thin.
Background processing remains separate from synchronous HTTP workflows.
Generated code remains separate from manually written application code.
Provider-specific implementations remain isolated.

New folders must not be introduced merely for convenience. A new architectural boundary should have a clearly defined responsibility and should be reviewed before becoming part of the permanent structure.

---


# 6. Client Architecture

The client is responsible for:

UI rendering
Navigation
User interaction
Local UI state
Server-state management
Authentication-aware UI
Notebook interface
Source management interface
Chat interface
Citation interface
Briefing interface
Artifact presentation

The client must not directly access:

PostgreSQL
Prisma
Pinecone
OpenAI APIs
Cloudinary private credentials
Tavily credentials
Firecrawl credentials

Sensitive operations must go through the server.

---


# 7. Client State Management

Client state should be divided into two categories.

## 7.1 Server State

TanStack Query should primarily manage server state.

Examples:

Notebooks
Sources
Processing status
Messages
Briefings
Artifacts
Family members
Permissions

## 7.2 Local UI State

React state or Zustand should manage local application state where appropriate.

Examples:

Selected notebook
Sidebar state
Modal state
Temporary filters
UI preferences

Server state should not unnecessarily be duplicated into global client state.

---


# 8. Backend Architecture

The Express backend follows a layered architecture.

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
Domain Logic
      ↓
Interfaces
      ↓
Infrastructure Adapter
      ↓
External Provider

Each layer should have a limited responsibility.

---


# 9. Routes

Routes define HTTP endpoints.

Routes should remain thin.

Example:

POST   /api/notebooks
GET    /api/notebooks
PATCH  /api/notebooks/:id
DELETE /api/notebooks/:id

POST   /api/sources
GET    /api/sources
DELETE /api/sources/:id

POST   /api/chat
GET    /api/messages

Routes should not contain:

Complex business logic
Embedding generation
Vector retrieval
Document extraction
Large database workflows
Prompt construction

---


# 10. Controllers

Controllers translate between HTTP and application services.

Responsibilities:

Parse requests
Validate input
Call application services
Return responses
Map expected errors to HTTP responses

Controllers should remain small.

---


# 11. Middleware

Middleware handles cross-cutting concerns.

Examples:

Authentication
Authorization
Request validation
Rate limiting
Logging
Error handling
Request IDs

Authentication determines who the user is.

Authorization determines what that user is allowed to access.

These concerns must remain separate.

---


# 12. Domain Modules

Business capabilities should be organized into clear modules.

Initial modules include:

auth
families
members
permissions
notebooks
sources
ingestion
retrieval
chat
citations
briefings
artifacts
notifications
web-research

A module should own its relevant business rules rather than spreading them across unrelated files.

---


# 13. Application Services

Application services orchestrate business workflows.

Examples:

CreateNotebook
RenameNotebook
DeleteNotebook

UploadSource
ProcessSource
DeleteSource
ReindexSource

QueryNotebook
GenerateBriefing
GenerateArtifact

InviteFamilyMember
UpdatePermissions

Application services coordinate domain logic and infrastructure dependencies.

They should not contain provider-specific implementation details.

---


# 14. Infrastructure Layer

Infrastructure contains implementations that communicate with external systems.

Examples:

infrastructure/
├── database/
├── storage/
├── vector-store/
├── embeddings/
├── llm/
├── web-search/
├── web-extraction/
├── authentication/
└── jobs/

Infrastructure implementations must remain behind defined boundaries.

---


# 15. Provider Abstractions

Provider-dependent capabilities should use interfaces where appropriate.

Example:

EmbeddingProvider
       │
       ├── OpenAIEmbeddingProvider
       └── FutureEmbeddingProvider
VectorStore
       │
       ├── PineconeVectorStore
       └── FutureVectorStore
FileStorage
       │
       ├── CloudinaryStorage
       └── FutureStorage
LLMProvider
       │
       ├── OpenAIProvider
       └── FutureProvider

The application layer depends on the abstraction.

The infrastructure layer provides the implementation.

---


# 16. Database Responsibility

PostgreSQL is the source of truth for relational application data.

It is responsible for information such as:

Users
Families
Family memberships
Permissions
Notebooks
Sources
Source metadata
Processing status
Conversations
Messages
Citations
Briefings
Artifacts
Audit information

The exact schema is defined separately in:

docs/DATABASE.md

---


# 17. Vector Database Responsibility

Pinecone is responsible for semantic vector retrieval.

It stores:

Embeddings
Chunk representations
Retrieval metadata

Pinecone is not the application's primary relational database.

The relationship between a vector and its source must remain traceable to PostgreSQL identifiers.

Conceptually:

Pinecone Vector
      │
      └── sourceId
             │
             ▼
       PostgreSQL Source
             │
             ▼
       Original Asset

---


# 18. Authentication Architecture

The authentication flow is:

User
  ↓
Next.js Client
  ↓
Better Auth
  ↓
Google Authentication
  ↓
Session
  ↓
Protected API
  ↓
Authenticated User

The server must validate the session before executing protected operations.

Authentication establishes identity.

It does not automatically grant resource access.

---


# 19. Authorization Architecture

Authorization is resource-based.

Conceptually:

User
  ↓
Family Membership
  ↓
Notebook Access
  ↓
Source Access
  ↓
Requested Resource

The system must prevent insecure direct object references.

Knowing a resource ID must never be sufficient to access that resource.

Permissions must be checked server-side.

---


# 20. Family Data Isolation

Family Brain is built around private family information.

The isolation model is:

User
  ↓
Family
  ↓
Notebook
  ↓
Source
  ↓
Document
  ↓
Chunks
  ↓
Vectors

Every searchable source must remain associated with its ownership and permission context.

Retrieval must respect those boundaries.

---


# 21. Upload Architecture

Uploading a source should not require the complete ingestion process to finish inside the HTTP request.

Preferred flow:

Client
  ↓
API
  ↓
Authentication
  ↓
Authorization
  ↓
Create Source Record
  ↓
Store File
  ↓
Mark Source PROCESSING
  ↓
Trigger Background Job
  ↓
Return Response

The client should observe processing status rather than controlling the ingestion process.

---


# 22. Background Ingestion

Inngest handles long-running ingestion work.

The conceptual pipeline is:

Source Created
      ↓
Inngest Event
      ↓
Content Extraction
      ↓
OCR if required
      ↓
Normalization
      ↓
Metadata Extraction
      ↓
Chunking
      ↓
Embedding Generation
      ↓
Vector Indexing
      ↓
Citation Metadata
      ↓
Source READY

Failures must update source processing status and preserve enough information for retry and debugging.

---


# 23. Ingestion Independence

The ingestion system must operate independently from the frontend.

The following must remain separate:

Upload API
     │
     ▼
Background Ingestion
     │
     ▼
Vector Index

The UI observes the status of these operations.

The frontend must not contain ingestion logic.

---


# 24. RAG Architecture

RAG is a core independent application capability.

High-level flow:

User Question
      ↓
Authentication
      ↓
Authorization
      ↓
Notebook Resolution
      ↓
Query Processing
      ↓
Query Embedding
      ↓
Permission-Aware Retrieval
      ↓
Candidate Results
      ↓
Reranking
      ↓
Context Assembly
      ↓
LLM
      ↓
Grounding Validation
      ↓
Citation Mapping
      ↓
Response

The complete RAG implementation is defined separately in:

docs/RAG.md

RAG must remain traceable from question to retrieved evidence to final answer.

---


# 25. Permission-Aware Retrieval

Permissions are part of the retrieval architecture.

The system must not retrieve private information that the requesting user is not authorized to access.

Preferred conceptual flow:

User Identity
      ↓
Allowed Resources
      ↓
Retrieval Constraints
      ↓
Vector Search
      ↓
Permitted Context

Authorization must be enforced before information reaches the generation layer.

---


# 26. Citation Architecture

Every retrievable chunk must preserve enough metadata to identify its original source.

Examples of metadata may include:

chunkId
sourceId
notebookId
page
section
timestamp
characterOffset
sourceType

The exact metadata depends on the source type.

Citation generation should remain separate from LLM generation.

---


# 27. Source Viewer

Citation metadata should allow the user to inspect the evidence.

Examples:

PDF
 → relevant page

Website
 → original URL / relevant section

YouTube
 → relevant timestamp

Transcript
 → relevant timestamp / chunk

Image
 → original image / relevant region

The user should be able to understand where an important AI statement came from.

---


# 28. AI Response Architecture

The LLM should not directly access application databases.

Instead:

Application Service
      ↓
Retrieval
      ↓
Context
      ↓
Prompt Builder
      ↓
LLM Provider
      ↓
Structured Response
      ↓
Citation Mapping
      ↓
Validation

Prompt construction must be isolated from HTTP controllers.

---


# 29. Prompt Architecture

Prompts should not be scattered throughout the codebase.

They should be organized into dedicated modules.

Example:

prompts/
├── question-answering
├── summarization
├── briefing
├── extraction
└── artifact-generation

Prompts should be versionable and independently testable.

---


# 30. Artifacts Architecture

Artifacts are downstream consumers of the knowledge system.

Initial planned artifacts include:

Reports
Key takeaways
Flashcards
Quizzes
Mind maps

Artifacts should reuse the existing knowledge and retrieval infrastructure.

They should not create independent hidden knowledge bases.

Conceptually:

Notebook
   ↓
Permission-Aware Retrieval
   ↓
Artifact Generator
   ↓
Artifact

---


# 31. Mind Map Architecture

Mind maps are an artifact and presentation capability.

React Flow belongs on the client side.

The backend should provide structured graph data.

Conceptually:

Knowledge / Retrieval
       ↓
Mind Map Generator
       ↓
Structured Nodes + Edges
       ↓
Next.js Client
       ↓
React Flow

The backend should not depend on browser rendering libraries.

---


# 32. Public Web Research

Public web research is separate from private family knowledge.

Conceptually:

User Question
      │
      ├───────────────┐
      ▼               ▼
Private Knowledge   Public Research
      │               │
   Pinecone      Tavily / Firecrawl
      │               │
      └───────┬───────┘
              ▼
        Answer Assembly

The system must distinguish between:

Private family sources
Public web sources

The system must never imply that public information came from a private family document.

---


# 33. Error Handling

Errors should be categorized.

Examples:

ValidationError
AuthenticationError
AuthorizationError
NotFoundError
IngestionError
RetrievalError
ProviderError
DatabaseError
ExternalServiceError

User-facing responses should be safe and understandable.

Internal logs may contain diagnostic information.

Sensitive document content and credentials must not be logged unnecessarily.

---


# 34. Observability

Production workflows should provide enough observability to understand failures.

Important information includes:

Request ID
Job ID
Source ID
User/family context where appropriate
Processing duration
Provider latency
Retrieval metrics
Error category

The system should make it possible to answer:

What happened to this source?

and:

Why did this answer fail?

---


# 35. Idempotency

Background operations should be designed to tolerate retries safely.

Important operations include:

Source processing
Re-indexing
Embedding generation
Vector indexing
Artifact generation

A retry must not blindly create duplicate application records or duplicate searchable content.

---


# 36. Re-indexing

Sources must support re-indexing.

Conceptually:

Existing Source
      ↓
Invalidate / Replace Existing Index
      ↓
Reprocess
      ↓
New Chunks
      ↓
New Embeddings
      ↓
New Vector Records
      ↓
READY

The application-level source identity should remain stable.

---


# 37. Source Deletion

Deleting a source must consider all related data.

Conceptually:

Delete Source
      │
      ├── Stored Asset
      ├── Processing State
      ├── Vector Records
      ├── Related Metadata
      └── Related Application References

Deletion must not leave searchable vectors pointing to content that the user believes has been removed.

---


# 38. API Boundary

The frontend communicates with the backend through explicit API contracts.

The frontend should not depend directly on database structures.

Conceptually:

Client
  ↓
API Contract
  ↓
Application Service
  ↓
Database

Internal database changes should not unnecessarily break the frontend.

---


# 39. Security Boundary

Sensitive credentials must remain server-side.

Never expose:

OpenAI API keys
Pinecone credentials
Cloudinary secrets
Database credentials
Tavily credentials
Firecrawl credentials
Authentication secrets

to the browser.

Private family data must only be returned after server-side authorization.

---


# 40. Testing Architecture

Testing should exist at multiple levels.

Unit Tests

Examples:

Domain logic
Permission rules
Metadata extraction
Chunking
Citation mapping
Prompt construction
Integration Tests

Examples:

Database operations
Authentication
Source ingestion
Retrieval
API workflows
Provider integrations
End-to-End Tests

Important flows include:

Login
  ↓
Create Family
  ↓
Create Notebook
  ↓
Upload Source
  ↓
Process Source
  ↓
Ask Question
  ↓
Receive Grounded Answer
  ↓
Open Citation

---


# 41. Configuration

Environment-specific configuration must be externalized.

Examples include:

DATABASE_URL
BETTER_AUTH_SECRET
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
CLOUDINARY_URL
PINECONE_API_KEY
PINECONE_INDEX
OPENAI_API_KEY
TAVILY_API_KEY
FIRECRAWL_API_KEY

Secrets must never be committed to Git.

---


# 42. Deployment Architecture

Client and server should be independently deployable.

Conceptually:

                    Internet
                       │
              ┌────────┴────────┐
              ▼                 ▼
        Next.js Client     Express API
                              │
             ┌────────────────┼────────────────┐
             ▼                ▼                ▼
        PostgreSQL         Pinecone         Inngest
             │
             ▼
         Cloudinary

The application must not depend on local filesystem state for production persistence.

---


# 43. Production Principle

Local development infrastructure and production infrastructure may differ.

The application architecture should remain consistent.

Production should use managed infrastructure where appropriate.

The application must not rely on:

Local uploaded files
Local vector databases
Local-only services
Developer machine state

for production functionality.

---


# 44. What Must Remain Independent

The following capabilities should remain independently replaceable:

Authentication
Storage
Embedding
Vector Database
LLM
Web Search
Web Extraction
Background Processing

The following capabilities should remain independently testable:

Chunking
Metadata Extraction
Permission Evaluation
Retrieval
Citation Mapping
Prompt Construction
Briefing Generation
Artifact Generation

---


# 45. Anti-Patterns

The following patterns are explicitly discouraged.

Giant API Routes
route
 └── hundreds of lines of business logic
Direct Provider Calls Everywhere
random-file
 └── OpenAI API call
Frontend Database Access
React
  ↓
Prisma
RAG Inside Controllers
Controller
 └── embedding
 └── retrieval
 └── prompt
 └── LLM
Provider-Specific Business Logic

Business logic must not be filled with provider-specific branches.

Shared Mutable Global State

Especially for user, family, permission, and document data.

Hidden Knowledge Sources

AI-generated conclusions must remain traceable to their evidence whenever evidence is required.

---


# 46. Feature Evolution Strategy

When introducing a new feature:

Identify the domain responsibility.
Determine the appropriate module.
Define the application service.
Define required interfaces.
Implement infrastructure adapters.
Add API contract.
Add client integration.
Add tests.
Update documentation.
Commit the change independently.

Existing working flows should remain unaffected.

---


# 47. Architecture Decision Rule

Before introducing a major dependency or architectural change, ask:

What problem does it solve?
Is it actually required?
Can the feature be implemented without it?
What does it couple us to?
How difficult would replacement be?
Does it affect security?
Does it affect data ownership?
Does it increase operational complexity?
Does it violate the current system boundaries?

Technology must serve the product.

The project must not become a demonstration of how many technologies can be used.

---


# 48. Architectural North Star

                     FAMILY BRAIN
                          │
                          ▼
                       CLIENT
                          │
                          ▼
                         API
                          │
                          ▼
                APPLICATION SERVICES
                          │
                          ▼
                        DOMAIN
                          │
                          ▼
                     INTERFACES
                          │
              ┌───────────┼───────────┐
              ▼           ▼           ▼
          DATABASE     PROVIDERS     JOBS
              │           │           │
         PostgreSQL    External APIs  Inngest
                          │
               ┌──────────┼──────────┐
               ▼          ▼          ▼
            OpenAI     Pinecone   Cloudinary

The core architectural principle is:

Business logic should not know unnecessary details about infrastructure.

And:

Infrastructure should be replaceable without destroying the product.

---

# 49. Architecture Status

Status: FROZEN

This architecture is the approved baseline for implementation.

Implementation details may evolve within these boundaries.

Any change affecting:

System boundaries
Data ownership
Security model
RAG architecture
Provider coupling
Persistence model
Authentication model

requires explicit architectural review before implementation.