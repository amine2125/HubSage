# System Architecture

## UML Overview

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

## Component Breakdown
- **Next.js 15**: Core application framework.
- **Tailwind v4**: High-fidelity UI styling.
- **BullMQ**: Reliable background processing for repo ingestion.
- **pgvector**: High-performance vector similarity search.
- **Vercel AI SDK**: Real-time streaming and chat management.
