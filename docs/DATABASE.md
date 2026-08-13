# Family Brain — Database Specification

## 1. Purpose

This document defines the data model and persistence strategy for Family Brain.

PostgreSQL is the authoritative application database.

The database is responsible for:

- User accounts
- Family ownership and membership
- Family permissions
- Notebooks
- Sources
- Source processing status
- Source metadata
- Document relationships
- Conversations
- Messages
- Citations
- Generated artifacts
- Important dates and reminders
- Audit records

External infrastructure services must not become the primary source of application truth.

---

# 2. Database Principles

## 2.1 PostgreSQL as the Source of Truth

PostgreSQL stores authoritative application state.

Examples:

- Who owns a family
- Which users belong to a family
- Which notebooks exist
- Which sources belong to a notebook
- Who can access a source
- Current source processing status
- Citation metadata
- Conversation history
- Generated artifacts
- Important dates
- Audit events

Pinecone, Cloudinary, and external providers must not be treated as the authoritative source for these relationships.

---

## 2.2 External Provider Separation

Family Brain will use external infrastructure for specialized responsibilities.

### Cloudinary

Responsible for:

- Uploaded file storage
- Media delivery
- File transformations where required

PostgreSQL stores the application's reference to the stored object.

### Pinecone

Responsible for:

- Vector storage
- Similarity search
- Retrieval metadata required for RAG

PostgreSQL remains the source of truth for ownership and permissions.

### PostgreSQL

Responsible for:

- Application state
- Relationships
- Permissions
- Metadata
- Business entities
- Audit information

The application must never rely on Pinecone alone to determine whether a user is allowed to access a document.

---

# 3. Multi-Tenant Data Model

Family Brain is designed as a multi-tenant system.

The primary tenant boundary is the:

**Family**

A user may belong to one or more families in the future, although V1 may initially support one primary family per account.

All family-owned data must be associated with a family.

Conceptually:

```text
User
  ↓
Family Membership
  ↓
Family
  ↓
Notebook
  ↓
Source
  ↓
Document Content

```
This relationship must be preserved throughout the system.


---

# 4. User Model
User

Represents an authenticated person using Family Brain.

Core fields should include:

id
name
email
phone
password/authentication reference
profile information
account status
createdAt
updatedAt

Authentication credentials should not be stored in application tables unless required by the selected authentication architecture.

Authentication-specific secrets must be handled by the authentication system.


---

# 5. Family Model
Family

Represents an isolated family workspace.

Core fields:

id
name
ownerId
createdAt
updatedAt

Example:

Family
 ├── Owner
 ├── Members
 ├── Notebooks
 ├── Sources
 ├── Conversations
 └── Artifacts

A family must never be able to access another family's data.


---

# 6. Family Membership
FamilyMember

Represents the relationship between a user and a family.

Core fields:

id
familyId
userId
role
status
joinedAt
createdAt
updatedAt

Possible roles:

OWNER
ADMIN
MEMBER
VIEWER

The exact permissions must not be determined only by role.

Role provides a baseline.

Resource-level permissions provide finer control.


---

# 7. Permission Model

Family Brain uses explicit authorization.

Access must be determined using:

Authenticated User
        ↓
Family Membership
        ↓
Resource Ownership
        ↓
Resource Permission
        ↓
Allowed Action

Permissions should be capable of being applied to:

Notebook
Source
Artifact
Conversation
Other sensitive resources

Example:

User A
  ↓
Family
  ↓
Medical Notebook
  ↓
Prescription.pdf

User B
  ↓
Family Member

Permission:
READ = false

User B must not be able to retrieve or query information from that source.


---

# 8. Notebook Model
Notebook

A notebook represents a logical knowledge workspace inside a family.

Examples:

Family Finance
Medical Records
Home Documents
Insurance
Parents
Personal
Travel

Core fields:

id
familyId
name
description
createdBy
createdAt
updatedAt

Each notebook belongs to exactly one family.

Each source belongs to exactly one notebook.


---

# 9. Source Model
Source

Represents an uploaded or externally referenced knowledge source.

Supported source types may include:

PDF
DOC
DOCX
Image
Plain Text
VTT
SRT
Website
YouTube

Core fields:

id
familyId
notebookId
uploadedBy
title
type
status
originalName
mimeType
fileSize
storageProvider
storageKey
sourceUrl
createdAt
updatedAt

The source record represents the application-level identity of the document.


---

# 10. Source Status

Source processing must be explicitly tracked.

Initial states:

UPLOADING
UPLOADED
PROCESSING
EXTRACTING
CHUNKING
EMBEDDING
INDEXING
READY
FAILED
DELETED

The exact implementation may consolidate some states, but the system must always be able to communicate meaningful processing progress to the user.

Example:

Uploading
   ↓
Processing
   ↓
Extracting
   ↓
Indexing
   ↓
Ready

If processing fails, the source must enter:

FAILED

with an associated error record or diagnostic reference.


---

# 11. Source Metadata

Source metadata must be stored independently from the raw file.

Metadata may include:

Original filename
Source type
MIME type
File size
Author if available
Document date
Creation date
Expiry date
Page count
Language
OCR status
Processing version
Source URL
YouTube video ID
YouTube timestamp information
Extracted title
Document category

Metadata must be structured where practical rather than stored only as unstructured text.


---

# 12. Document Versioning

Sources may be re-indexed.

Re-indexing must not silently destroy the application's understanding of previous processing.

The system should support source versions.

Conceptually:

Source
  ├── Version 1
  ├── Version 2
  └── Version 3

Each version may contain:

Processing timestamp
Processing pipeline version
Extraction version
Chunking version
Embedding model
Indexing status
Error information

This allows the ingestion pipeline to evolve without corrupting historical state.


---

# 13. Document Chunks

Chunks are logical pieces of extracted source content.

A chunk may contain:

id
sourceId
sourceVersionId
chunkIndex
content
pageNumber
section
startOffset
endOffset
timestampStart
timestampEnd
metadata
createdAt

The authoritative relationship between a chunk and its source is stored in PostgreSQL.

The actual vector representation is stored in Pinecone.


---

# 14. Vector Database Relationship

Pinecone stores embeddings generated from document chunks.

Conceptually:

PostgreSQL

Source
  ↓
SourceVersion
  ↓
Chunk
  ↓
chunkId


Pinecone

vector
  ↓
chunkId
  ↓
metadata

The Pinecone record must contain enough metadata to identify the corresponding application-level chunk.

Example metadata:

familyId
notebookId
sourceId
sourceVersionId
chunkId
sourceType
pageNumber
timestampStart
timestampEnd

---

# 15. Vector Isolation

Vector retrieval must respect tenant boundaries.

Every vector must contain the required tenant metadata.

At minimum:

familyId
notebookId
sourceId

Retrieval must always apply authorization-aware filters.

The system must never perform an unrestricted global vector search and then attempt to hide unauthorized results afterward.

Preferred flow:

Authenticated User
       ↓
Determine authorized family
       ↓
Determine authorized notebooks/sources
       ↓
Build retrieval filter
       ↓
Pinecone search
       ↓
Retrieve only authorized chunks

---

# 16. Conversations
Conversation

Represents a user's conversation within a family/notebook context.

Core fields:

id
familyId
notebookId
userId
title
createdAt
updatedAt

A conversation should maintain the context in which it was created.


---

# 17. Messages
Message

Represents an individual conversation message.

Core fields:

id
conversationId
role
content
createdAt

Possible roles:

USER
ASSISTANT
SYSTEM

Messages must remain associated with their conversation.


---

# 18. Citation Model

Citations are first-class application data.

An AI answer must not be considered properly grounded unless its supporting evidence can be identified.

A citation should be able to reference:

Source
Source version
Chunk
Page
Section
Timestamp
URL
Relevant location information

Conceptually:

Message
   ↓
Citation
   ↓
Chunk
   ↓
SourceVersion
   ↓
Source

This relationship allows the UI to open the original evidence.


---

# 19. Citation Location Metadata

Different source types require different citation locations.

PDF

Possible metadata:

pageNumber
section
Website

Possible metadata:

url
section
anchor
YouTube

Possible metadata:

videoId
startTime
endTime
Transcript

Possible metadata:

timestampStart
timestampEnd
Image

Possible metadata:

pageNumber
boundingBox

The citation system must be extensible so new source types can be introduced later.


---

# 20. Generated Artifacts

Family Brain may generate artifacts from trusted source information.

Examples:

Family briefing
Report
Summary
Flashcards
Quiz
Mind map
Key takeaways
Action list
Artifact

Core fields may include:

id
familyId
notebookId
createdBy
type
title
content
status
createdAt
updatedAt

Artifacts must maintain references to the sources or evidence used to generate them whenever applicable.

An artifact must not become detached from its evidence.


---

# 21. Important Dates and Reminders

Family Brain may identify important dates from documents.

Examples:

EMI due date
Credit-card payment date
Insurance renewal
Driving licence expiry
Passport expiry
Warranty expiry
Medical follow-up date
Bill due date
Reminder / ImportantEvent

Core fields may include:

id
familyId
createdBy
sourceId
title
description
eventType
eventDate
status
reminder configuration
createdAt
updatedAt

Important dates should preserve their originating source.

Example:

Insurance renewal
      ↓
Source: insurance-policy.pdf
      ↓
Page: 12
      ↓
Renewal date: 2027-02-14

The user should be able to inspect the evidence behind an extracted date.


---

# 22. Audit Records

Sensitive operations should be auditable.

Examples:

User login
Family member invitation
Permission change
Source upload
Source access
Source deletion
Source re-indexing
Artifact generation
Security-sensitive account changes
AuditEvent

Core fields may include:

id
familyId
userId
action
resourceType
resourceId
metadata
timestamp

Audit records should avoid storing unnecessary sensitive document contents.


---

# 23. Deletion Model

Deletion must be handled carefully because data exists across multiple systems.

Deleting a source should conceptually trigger:

User deletes source
        ↓
Authorization check
        ↓
Mark source for deletion
        ↓
Remove vector records
        ↓
Remove stored file
        ↓
Remove dependent processing data
        ↓
Update PostgreSQL state
        ↓
Audit deletion

The implementation should be designed so partial failures can be retried safely.

Deletion operations must be idempotent.


---

# 24. Data Ownership

Every sensitive resource must have an identifiable ownership path.

Example:

Message
  ↓
Conversation
  ↓
Notebook
  ↓
Family
  ↓
Authorized Member

and:

Chunk
  ↓
Source
  ↓
Notebook
  ↓
Family
  ↓
Authorized Member

Authorization logic must be able to traverse these relationships reliably.


---

# 25. Sensitive Data Principles

Family Brain will process highly sensitive personal information.

The database design must therefore follow data-minimization principles.

The system should:

Store only information required for product functionality
Avoid unnecessary duplication of document contents
Avoid storing payment-card credentials
Avoid storing authentication secrets unnecessarily
Avoid exposing raw documents through public URLs
Maintain explicit ownership relationships
Maintain explicit authorization boundaries
Maintain auditability for sensitive actions

---

# 26. Payment Data

Family Brain must not store raw payment-card credentials.

Payment processing should use a trusted payment provider.

The preferred model is:

User
  ↓
Payment Provider
  ↓
Token / Payment Reference
  ↓
Family Brain

Family Brain stores only the minimum payment-related reference required for application functionality.

Raw card numbers, CVV values, and equivalent payment credentials must not be stored in PostgreSQL.


---

# 27. Database and AI Separation

The database must not become tightly coupled to the LLM.

The AI layer may request:

Authorized Sources
Authorized Chunks
Conversation Context

It must not directly manipulate database tables.

Preferred flow:

API
 ↓
Application Service
 ↓
Repository / Domain Interface
 ↓
PostgreSQL

AI providers must be accessed through provider abstractions.


---

# 28. Repository Pattern

Database access should be isolated behind repositories or equivalent persistence abstractions.

Example:

UserRepository
FamilyRepository
MembershipRepository
NotebookRepository
SourceRepository
SourceVersionRepository
ChunkRepository
ConversationRepository
MessageRepository
CitationRepository
ArtifactRepository
ReminderRepository
AuditRepository

Application services should depend on these abstractions rather than embedding Prisma queries throughout business logic.


---

# 29. Prisma

Prisma will be used as the primary ORM for PostgreSQL.

Prisma is an implementation detail.

Business logic must not depend on Prisma-specific behavior.

The architecture should allow the persistence implementation to be replaced in the future without rewriting application/domain logic.


---

# 30. Database Transactions

Operations that modify multiple related records should use database transactions where appropriate.

Examples:

Creating a family and owner membership
Creating a notebook with initial permissions
Creating a source and its initial processing state
Updating permission relationships
Creating artifact metadata and associated records

External provider operations should not be assumed to participate in PostgreSQL transactions.

Distributed workflows must instead use explicit state transitions and retry-safe operations.


---

# 31. Background Processing State

Long-running operations must not rely on a single synchronous database transaction.

Examples:

File ingestion
OCR
Chunking
Embedding
Pinecone indexing
Document analysis
Artifact generation

The database should track the state of these operations.

Example:

Source
  ↓
PROCESSING
  ↓
EXTRACTING
  ↓
CHUNKING
  ↓
EMBEDDING
  ↓
INDEXING
  ↓
READY

Failures must be recorded so processing can be retried without corrupting the source.


---

# 32. Data Consistency

PostgreSQL is the authoritative state for application entities.

External systems may temporarily become inconsistent.

For example:

PostgreSQL says:
Source = READY

Pinecone indexing fails

The system must detect and recover from such inconsistencies.

A source should only be considered fully ready when the required ingestion and indexing steps have successfully completed.


---

# 33. Future Extensibility

The schema must remain extensible.

Future capabilities may include:

Multiple families per user
More granular permissions
Shared notebooks
Temporary document access
External integrations
Email ingestion
Calendar integration
Additional artifact types
Additional AI providers
Additional storage providers
Additional vector databases

New capabilities should be introduced through new entities or relationships rather than breaking existing core models.


---

# 34. Core Relationship Overview

The initial conceptual relationship is:

User
 │
 ├───────────────┐
 │               │
 │          FamilyMember
 │               │
 └───────────────┘
         │
       Family
         │
    ┌────┼───────────────┐
    │    │               │
 Notebook Sources     Conversations
    │    │               │
    │    │             Messages
    │    │               │
    │    └── SourceVersion
    │              │
    │             Chunks
    │              │
    │          Pinecone Vector
    │
    └── Artifacts
           │
        Citations
           │
        Evidence

---

# 35. Non-Negotiable Database Rules

The following rules must be preserved throughout development:

PostgreSQL is the application source of truth.
Every family-owned resource must have a clear family ownership path.
Authorization must be checked before accessing sensitive resources.
Pinecone must never be the source of truth for permissions.
Cloudinary must never be treated as the source of truth for application ownership.
Every RAG citation must be traceable back to an application-level source.
Important extracted information should preserve its originating evidence.
Deletion must account for PostgreSQL, storage, and vector records.
Long-running ingestion must be represented through explicit processing states.
External provider failures must be recoverable.
Database access must be isolated behind persistence boundaries.
Prisma must not leak into unrelated business logic.
Sensitive data must not be duplicated unnecessarily.
Payment credentials must never be stored by Family Brain.
New features must extend the model without unnecessarily breaking existing relationships.

---

# 36. Database Source of Truth

The following division must remain stable:

PostgreSQL
    ↓
Application truth
Ownership
Permissions
Relationships
Metadata
Processing state
Conversations
Citations
Artifacts
Events


Cloudinary
    ↓
File / media storage


Pinecone
    ↓
Vector retrieval


AI Providers
    ↓
Inference / embeddings


Search Providers
    ↓
External information retrieval

This separation is fundamental to Family Brain's production architecture.


