# Family Brain — Product Specification

## 1. Product Overview

Family Brain is a private family intelligence assistant that helps families understand, organize, connect, and act on important information stored across their personal documents.

It is not simply a document storage application and not simply a chatbot.

Family Brain combines:

- Secure family document storage
- AI-powered document understanding
- Evidence-grounded RAG
- Family-level permissions
- Important-date and obligation tracking
- Financial intelligence
- Health-document understanding
- Life-administration assistance
- Action-oriented family briefings

### Core Promise

> Family Brain understands your family's important information and helps you know what needs your attention.

---

# 2. Product Vision

The long-term vision is to become the trusted digital memory and intelligence layer for a family's important life information.

The product should evolve around:

**Capture → Understand → Connect → Remember → Act**

### Capture

Bring important family information into one secure place.

### Understand

Extract and understand the meaning of documents and other sources.

### Connect

Identify relationships between related information.

### Remember

Track important dates, obligations, renewals, payments, and follow-ups.

### Act

Help the user understand what needs attention and provide evidence for every important conclusion.

---

# 3. Target Users

## Primary User

Adults approximately 30–50 years old who manage significant portions of their household or family responsibilities.

Typical examples:

- Working professionals
- Married couples
- People managing parents' documents
- Household financial decision-makers
- People managing insurance, loans, bills, and family records

## Secondary Users

Other trusted family members who are explicitly invited by the account owner.

Examples:

- Spouse
- Parent
- Adult child
- Sibling

Family members must never automatically receive access to another person's private information.

---

# 4. Core Problem

Families have important information scattered across:

- Physical documents
- PDFs
- Images and scans
- Email
- WhatsApp
- Cloud storage
- Bank and insurance portals
- Government portals
- Medical records
- Bills
- Loan documents
- Statements
- Certificates
- Property documents

The problem is not simply storing these files.

The real problems are:

- Important dates are forgotten
- Bills and payments are missed
- Loan information is difficult to understand
- Insurance documents are difficult to interpret
- Medical documents are difficult to follow
- Related documents are disconnected
- Family members do not know where information is stored
- Users spend time searching through documents
- Important information is discovered only after something becomes urgent

Family Brain aims to reduce this information-management burden.

---

# 5. Product Differentiation

Family Brain is not intended to be:

### Google Drive

Google Drive stores files.

Family Brain understands the information contained within those files and helps users act on it.

### DigiLocker

DigiLocker provides access to important digital documents.

Family Brain provides persistent private family intelligence around information the user chooses to store.

### ChatGPT File Upload

ChatGPT can answer questions about uploaded files.

Family Brain is designed around:

- Persistent family knowledge
- Permissions
- Document lifecycle
- Important dates
- Cross-document relationships
- Family briefings
- Evidence and citations

### Core Differentiation

> Google Drive stores your family's documents. Family Brain understands them, connects them, remembers what matters, and helps your family act on them.

---

# 6. Primary Product Experience

The primary experience is not simply:

> "Upload documents and ask questions."

The primary experience is:

> **What needs my attention?**

When the user opens Family Brain, the system should eventually provide an actionable family briefing.

Example:

### Your Family Briefing

- Credit-card payment due tomorrow
- Home-loan EMI due in 3 days
- Car insurance renewal in 12 days
- Family insurance renewal in 24 days
- Electricity bill due Thursday

The user can then investigate any item.

Example:

> Why did my EMI increase this month?

Family Brain should retrieve the relevant loan statements and agreements, reason only from available evidence, and provide citations.

---

# 7. Initial Intelligence Areas

Family Brain V1 will focus on three major areas.

## 7.1 Money

Potential sources include:

- Loan agreements
- EMI statements
- Credit-card statements
- Insurance policies
- Premium notices
- Utility bills
- Subscription information
- Financial documents

Potential intelligence:

- Upcoming payments
- EMI amounts
- Payment dates
- Recurring expenses
- Policy renewals
- Statement comparisons
- Document-based explanations
- Important financial obligations

Family Brain must not present itself as a financial advisor or guarantee investment outcomes.

---

## 7.2 Health

Potential sources include:

- Medical reports
- Prescriptions
- Hospital bills
- Health insurance documents
- Test results
- Doctor instructions
- Follow-up information

The system may explain what a document states.

Example:

> The prescription indicates these medicines, this dosage, and a follow-up after the stated period.

If handwriting or document content is unclear, the system must explicitly identify the uncertainty.

Example:

> The medication name is partially visible, but I cannot reliably determine the exact medicine.

Family Brain must not claim to diagnose medical conditions.

---

## 7.3 Life Administration

Potential sources include:

- Passport
- Driving licence
- Property documents
- Vehicle documents
- Warranties
- Certificates
- Government documents
- Household records

Potential intelligence:

- Expiry dates
- Renewal dates
- Warranty periods
- Important deadlines
- Document ownership
- Related documents
- Required follow-up actions

---

# 8. Source Types

The system should support multiple knowledge-source types.

Initial planned sources:

- PDF
- DOC/DOCX
- Plain text
- Images/scanned documents
- VTT/SRT transcripts
- Website URLs
- YouTube sources

The ingestion system must extract content appropriate to the source type.

For image-based documents, OCR may be used.

---

# 9. Source Processing

Every source follows a controlled ingestion pipeline.

```text
Upload
  ↓
Store
  ↓
Validate
  ↓
Extract
  ↓
OCR if required
  ↓
Normalize
  ↓
Metadata extraction
  ↓
Chunking
  ↓
Embedding generation
  ↓
Vector indexing
  ↓
Ready
```

The system must maintain source processing status.

Example states:

UPLOADING
PROCESSING
INDEXING
READY
FAILED

Users should be able to understand the current state of a source.
---

# 10. Notebook / Workspace Model

Each family may have multiple notebooks or knowledge workspaces.

Examples:

Family Finance
Medical Records
Property
Personal Documents
Insurance

Each notebook maintains an isolated knowledge base.

A query against one notebook must not retrieve information from another notebook unless explicitly supported by a future cross-notebook feature.

---

# 11. Family Model

A Family represents a trusted group of users.

Example:

Family
├── Owner
├── Spouse
├── Parent
└── Adult Child

The owner controls membership and permissions.

A family member must explicitly be invited.

---

# 12. Permission Model

Privacy is a core product requirement.

Access must be permission-based.

Example:

Owner
 ├── Financial Notebook → Private
 ├── Medical Notebook → Spouse + Owner
 └── Household Notebook → Entire Family

A family member must never be able to retrieve information they are not authorized to access.

Permissions must be enforced before information enters the RAG context.

---

# 13. Privacy Principle

Family Brain must follow:

Private by default.

User data must not be publicly exposed.

Private documents must not be used as knowledge for another user's answers.

A user's documents must not become part of another family's knowledge base.

The application must not claim end-to-end encryption unless the complete technical architecture actually provides it.

---

# 14. AI Assistant

Users can ask natural-language questions about their permitted family information.

Examples:

How much do we pay in EMIs every month?

Which insurance policies expire this year?

Why did my EMI increase?

What documents are required for this insurance claim?

When is the next payment due?

Summarize Dad's latest medical report.

What does this prescription say?

The assistant must answer using available evidence.

---

# 15. Grounding Principle

The core AI principle is:

Evidence > AI confidence

If sufficient evidence is unavailable, Family Brain must say so.

Example:

I couldn't reliably determine this from the documents available in this notebook.

The system must never invent:

Dates
Amounts
Medical information
Policy clauses
Financial information
Document contents
Citations

---

# 16. RAG Requirements

RAG is a core product capability and must not be treated as a simple vector-search implementation.

The intended flow is:

Source
 ↓
Extraction
 ↓
Normalization
 ↓
Metadata
 ↓
Semantic Chunking
 ↓
Embeddings
 ↓
Pinecone
 ↓
Query Understanding
 ↓
Permission Filtering
 ↓
Retrieval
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

Every retrieval operation must respect:

User identity
Family membership
Notebook
Source permissions

---

# 17. Citations

Important factual answers must include source attribution.

Citations should preserve enough metadata to locate the original evidence.

Examples:

PDF
Document name
Page number
Relevant section
Website
Original URL
Relevant section
YouTube
Video
Timestamp where available
Transcript
Source
Timestamp
Relevant chunk
Image
Original source
Relevant extracted region when available

Users should be able to inspect the original source behind an answer.


---

# 18. Document Intelligence

Family Brain should extract useful structured information from documents.

Potential metadata includes:

Document type
Owner
Dates
Expiry dates
Due dates
Amounts
Organizations
People
Policies
Accounts
Related documents
Potential actions

Structured extraction must remain traceable to the original document.


---

# 19. Reminders and Attention

A major future-facing capability is identifying information that may require attention.

Examples:

Driving licence → expires soon
Insurance → renewal approaching
Credit card → payment due
Loan → EMI due
Warranty → expiration approaching
Bill → payment deadline
Medical document → follow-up mentioned

The system should distinguish between:

Information explicitly stated in a document
Information inferred from multiple documents
AI-generated suggestions

The user should be able to understand why an item appeared.

---

# 20. Family Briefing

The Family Briefing is a key product experience.

It should eventually summarize:

Upcoming payments
Expiring documents
Renewals
Important family obligations
Follow-ups
Potentially important information

The briefing must be evidence-based.

The system should never create an alert solely to appear intelligent.


---

# 21. Artifacts

The underlying knowledge system may later generate useful artifacts such as:

Reports
Key takeaways
Summaries
Flashcards
Quizzes
Mind maps
Timelines

These are secondary experiences built on top of the same trusted knowledge and retrieval layer.

They are not separate AI knowledge systems.

---

# 22. Web Intelligence

Future capabilities may use:

Firecrawl
Tavily

for controlled web research.

Web information must remain distinguishable from private family information.

The system must never imply that information found on the public web came from the user's private documents.


---

# 23. V1 Scope

V1 should focus on:

Secure authentication
Family creation
Family member invitation
Permission management
Notebook creation
Source upload
Source processing
Document extraction
Metadata extraction
Complete RAG pipeline
Permission-aware retrieval
Grounded AI answers
Citations
Source inspection
Basic important-date intelligence
Initial Family Briefing


---

# 24. Explicit V1 Non-Goals

The first version will NOT attempt to become:

A medical diagnosis system
A financial advisor
An investment prediction system
A legal advisor
An astrology prediction system
A banking application
A replacement for professional services
A general-purpose social network

Advanced capabilities can be evaluated after the core product proves its value.

---

# 25. Monetization Direction

Family Brain is intended to become a paid consumer product.

The initial goal is not aggressive monetization.

The first milestone is approximately:

20 real users

The product should first prove that users trust it, repeatedly use it, and find enough value to consider paying.

Potential future tiers may include:

Free

Limited:

Storage
Sources
AI queries
Family members
Family

Expanded:

Storage
Sources
AI usage
Family members
Reminders
Document intelligence
Premium

Potential future capabilities:

Advanced intelligence
Automated reports
Advanced family insights
Web research
Higher processing limits

Pricing will be finalized after validating actual usage and infrastructure costs.


---

# 26. Product Principles
Trust over cleverness

A correct "I don't know" is better than an impressive hallucination.

Evidence over confidence

Important answers must be traceable to sources.

Privacy by default

Users control who can access their information.

Action over information

The product should help users decide what needs attention rather than simply displaying documents.

Simplicity over feature overload

Every feature must solve a real user problem.

Production-minded from Day 1

Architecture, security, observability, error handling, and maintainability must be considered from the beginning.

No unnecessary technology

A technology should be introduced because the product requires it, not because it is fashionable.

Architecture stability

Once the core architecture is finalized, implementation problems must be solved without casually changing the architecture.


---

# 27. Long-Term Vision

The long-term goal is for Family Brain to become a trusted family intelligence layer.

A future user should be able to ask:

"What do I need to take care of this month?"

and receive a useful, evidence-backed answer across their permitted family information.

The ultimate experience should feel less like searching through documents and more like having a reliable assistant that remembers the family's important information.


---

# 28. North Star

FAMILY BRAIN

Private Family Vault + AI Assistant

STORE → UNDERSTAND → CONNECT → REMEMBER → ACT

The AI that helps families remember
the things they cannot afford to forget.

TRUST > CLEVERNESS
EVIDENCE > CONFIDENCE
PRIVACY > CONVENIENCE
ACTION > INFORMATION
