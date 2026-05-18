# How HubSage Works

HubSage uses an advanced Retrieval-Augmented Generation (RAG) architecture tailored for codebase exploration.

## 1. Ingestion Pipeline
When a GitHub URL is submitted:
1. **Fetch**: HubSage downloads the repository as a ZIP archive (Zipball) for maximum speed.
2. **Extract**: Files are extracted and filtered based on code extensions.
3. **Chunk**: Large files are split into overlapping segments (chunks) to preserve local context.

## 2. Neural Indexing
Each code chunk is transformed into a mathematical vector:
- **Model**: `text-embedding-3-small` (OpenAI).
- **Storage**: Chunks and their vectors are stored in **PostgreSQL** using the `pgvector` extension.
- **Mapping**: This creates a "Semantic Map" of the entire codebase.

## 3. Retrieval & Synthesis
When a user asks a question:
1. **Search**: The question is vectorized and a similarity search is performed in the DB.
2. **Context**: The top relevant code snippets are retrieved.
3. **Prompting**: These snippets are injected into a GPT-4o expert prompt.
4. **Streaming**: The response is streamed back to the UI in real-time, including file/line citations.
