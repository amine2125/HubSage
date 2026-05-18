# HubSage 🧠 | Intelligent Repository Assistant

HubSage is a high-performance **Code Intelligence Engine** designed to map, understand, and explain any codebase in seconds. Using advanced RAG (Retrieval-Augmented Generation) and semantic search, it allows developers to interact with their GitHub repositories through a professional, intuitive console.

---

## 🌟 Key Features

- **Deep Ingestion**: High-speed Zipball strategy to index entire repositories without blockade.
- **Semantic Search**: Powered by OpenAI's `text-embedding-3-small` and `pgvector` for pin-point accurate context retrieval.
- **RAG Architecture**: Advanced AI synthesis with direct file/line citations and interactive badges.
- **Multi-Threaded Conversations**: Manage multiple independent discussions per repository with persistent history.
- **Premium UI/UX**: A sleek, modern SaaS interface with smooth animations and a refined "Cat Robot" identity.

---

## 🏗️ System Overview

```mermaid
graph TD
    User((User))
    
    subgraph Frontend [Next.js Interface]
        UI[HubSage Console]
        Hook[AI SDK Streams]
    end
    
    subgraph API [Route Handlers]
        IngestAPI["/api/repo/ingest"]
        QueryAPI["/api/query"]
    end
    
    subgraph Processing [Background Jobs]
        Redis[(Redis Queue)]
        Worker[Ingestion Worker]
    end
    
    subgraph AI_Layers [Neural Services]
        Embed[OpenAI Embeddings]
        Chat[OpenAI GPT-4o]
    end

    User -->|Enters Repo URL| UI
    UI -->|Ingest| IngestAPI
    IngestAPI -->|Queue| Redis
    Redis -->|Process| Worker
    
    Worker -->|Fetch| GitHub[(GitHub API)]
    Worker -->|Embed| Embed
    Worker -->|Store| DB[(PostgreSQL + pgvector)]
    
    User -->|Asks Question| UI
    UI -->|Query| QueryAPI
    QueryAPI -->|Semantic Match| DB
    QueryAPI -->|Contextual Prompt| Chat
    Chat -->|Stream Response| UI
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v20.x+
- **PostgreSQL**: v14+ with the `pgvector` extension enabled.
- **Redis**: v6+ for background job queuing.
- **OpenAI API Key**: Required for embeddings and conversational intelligence.

### 2. Installation
```bash
# Clone and enter the project
git clone https://github.com/amine2125/HubSage.git
cd HubSage

# Install dependencies
npm install
```

### 3. Configuration
Create a `.env` file at the root with your credentials:
```env
DATABASE_URL="postgresql://user:pass@localhost:5432/hubsage"
REDIS_URL="redis://localhost:6379"
OPENAI_API_KEY="sk-..."
NEXTAUTH_SECRET="any-random-string"
GITHUB_ID="your-oauth-id"
GITHUB_SECRET="your-oauth-secret"
```

### 4. Launching the Engine
HubSage uses a dual-process architecture. You can now launch both the UI and the Background Worker with a single command:

**For Development:**
```bash
npm run dev:all
```

**For Production:**
```bash
npm run build
npm run start:all
```

---

## 📚 Advanced Documentation

| Document | Purpose |
| :--- | :--- |
| [How it Works](docs/HOW_IT_WORKS.md) | Deep dive into the neural ingestion and RAG pipeline. |
| [Architecture](docs/ARCHITECTURE.md) | Detailed system breakdown and component logic. |
| [Chunking Strategy](docs/CHUNKING_STRATEGY.md) | How the codebase is optimized for AI context windows. |
| [Rate Limits](docs/RATE_LIMITS.md) | Technical constraints and API optimization rules. |
| [Directives](docs/DIRECTIVES.md) | Business logic and AI persona constraints for users. |
| [Constraints](docs/CONSTRAINTS.md) | Technical and operational limitations of the engine. |
| [Conventions](docs/CONVENTIONS.md) | Development standards and project guidelines. |
