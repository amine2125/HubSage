# Intelligent Chunking Strategy

HubSage employs a specialized code decomposition strategy designed to maximize the retrieval accuracy of the RAG engine while staying within the context window limits of modern LLMs.

---

## 🏗️ The 800-Token Standard

The engine targets a base chunk size of **800 tokens**. This size was chosen to provide enough context for the AI to understand the logic of a function or class without being so large that the semantic signal is lost in noise.

### 🛡️ Context Overlap (Sliding Window)
Every chunk shares a **100-token overlap** with the previous one. 
- **Purpose**: This ensures that if a critical logic block (like an `if` statement or a function signature) is cut by the chunking boundary, the full context is preserved in the adjacent chunk.
- **Benefit**: It prevents the AI from giving "half-answers" due to missing lines at the start or end of a snippet.

---

## 🧩 Decomposition Rules

HubSage does not just split by character count; it follows these rules:

1. **Line-Aware Splitting**: The engine never cuts in the middle of a line. It identifies the nearest newline character to ensure code readability.
2. **Path Injection**: Every chunk is prefixed with its relative file path. When retrieved, the AI always knows exactly which file it is looking at.
3. **Hierarchy Awareness**: The engine attempts to keep related symbols (like a class and its primary methods) together if the token limit allowed.

---

## 📈 Optimization Metrics

- **Token Estimator**: We use a 4-character-per-token heuristic for rapid processing during the ingestion phase.
- **Similarity Metric**: Chunks are projected into a 1536-dimensional space and compared using **Cosine Similarity** (`<=>` in pgvector).

---
*Optimizing code for machine intelligence.*
