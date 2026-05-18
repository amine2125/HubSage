# System Constraints

HubSage operates within specific technical and operational boundaries to ensure performance and reliability.

## Technical Constraints
- **File Types**: Only text-based source code files are indexed. Binary files, images, and heavy assets are automatically filtered out during ingestion.
- **Repository Size**: Large repositories are indexed using a chunking strategy to stay within LLM context limits and vector database performance optimal ranges.
- **API Limits**: Ingestion is subject to GitHub API rate limits. High-speed Zipball downloads are used to minimize request overhead.

## Operational Constraints
- **Privacy**: The engine indexes data into a private schema. Data is never shared or used to train public models.
- **Context Window**: Semantic search retrieves the top 10 most relevant chunks to provide a balance between deep context and response speed.
- **Session Duration**: Chat history is persisted per session using local storage to maintain state without heavy backend overhead.
