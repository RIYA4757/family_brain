# Family Brain
> ## Important Deployment Note
>
> The frontend URL provided during the original submission is an older deployment URL.
> The project has since been redeployed and the **current working production frontend** is available here:
>
> **Current Frontend:** https://myservice-2026.vercel.app/
>
> **Backend:** https://myservice-2980.onrender.com
>
> **Live Demo:** https://drive.google.com/file/d/10CXbnrDrXup32my4qYKOO4GbbSU_pV2u/view?usp=sharing
>
> The original submission link cannot be changed because the submission portal is now closed.  
> Please use the current production URL above for reviewing the application.

## Your family's memory, finally searchable.

Family Brain is a private AI-powered family knowledge platform that helps families preserve, organize, and retrieve important information through natural-language questions.

Instead of searching through folders, documents, messages, and devices, users can ask questions and receive answers grounded in their family's own knowledge.

## The Problem

Important family information is scattered across:

- Documents and certificates
- PDFs and records
- Notes and messages
- Photos and other media
- Different family members' devices

The problem is not that the information doesn't exist. The problem is finding it when it matters.

## The Solution

Family Brain creates a centralized family knowledge space where users can:

- Create and manage family spaces
- Invite family members
- Organize information into notebooks
- Upload sources
- Control access to family knowledge
- Ask AI questions about uploaded information
- Retrieve relevant information using semantic search

## AI Approach

Family Brain uses a Retrieval-Augmented Generation (RAG) architecture.

The pipeline includes:

1. Source ingestion
2. Text extraction and processing
3. Chunking
4. Embedding generation
5. Vector storage and semantic retrieval
6. Relevant-context retrieval
7. Grounded AI response generation

The goal is to make the AI answer from the family's own information rather than relying only on general model knowledge.

## Current Product

The current implementation includes:

- User authentication
- User profiles
- Family creation
- Family invitations
- Family member roles
- Notebook organization
- Source/document ingestion
- PDF/document processing
- Access-controlled family knowledge
- Vector search with Pinecone
- AI-powered RAG queries
- PostgreSQL database with Prisma
- Cloudinary media handling
- REST API backend
- Responsive web frontend

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript

### Backend
- Node.js
- Express
- TypeScript
- Better Auth

### Data
- PostgreSQL
- Prisma ORM
- Pinecone

### AI
- OpenAI
- Embeddings
- Retrieval-Augmented Generation

### Infrastructure
- Vercel
- Render
- GitHub
- Cloudinary

## Product Differentiation

Family Brain is designed as a long-term family memory layer rather than a generic chatbot.

The focus is on:

- Family context
- Privacy
- Structured knowledge
- Source-grounded answers
- Family-level access control
- Long-term accumulation of knowledge

> Don't make families search their memories. Let them ask their memories.

## Business Vision

A free tier can introduce families to the product, while paid plans can provide higher AI usage, larger storage, advanced retrieval, richer media support, and enhanced family collaboration.

The long-term opportunity is to become the private AI knowledge layer that families build over years.

## Future Roadmap

Future versions can include:

- Multilingual family memory
- Photo understanding
- Voice-based interaction
- Family timelines
- Smarter automatic organization
- Advanced source citations
- Richer permissions
- Secure generational sharing
- Proactive family knowledge suggestions

## Documentation

The product walkthrough and guide material are available in:

`docs/Family-Brain-Product-Idea.pdf`

## Vision

Family Brain is built around a simple idea:

**AI should not replace our memories. It should help us preserve and access them.**
