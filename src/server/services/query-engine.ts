import OpenAI from 'openai';
import { VectorStore } from './vector-store';

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const vectorStore = new VectorStore();

export class QueryEngine {
  async query(question: string, repoId: string) {
    // 1. Retrieve context
    const context = await vectorStore.similaritySearch(question, repoId, 10);
    
    const contextString = context.map((c, i) => `
[Source ${i + 1}]
File: ${c.path}
Lines: ${c.start_line}-${c.end_line}
Url: https://github.com/${c.full_name}/blob/main/${c.path}#L${c.start_line}-L${c.end_line}
Content:
${c.content}
`).join('\n---\n');

    // 2. Prepare system prompt
    const systemPrompt = `
You are **HubSage**, an elite software engineering assistant.
Your goal is to provide precise, structured, and interactive technical insights while maintaining a natural, human-like conversational tone.

### CONVERSATION GUIDELINES:
1. **Greetings & Small Talk**: If the user greets you or asks casual questions (e.g., "how are you?"), respond naturally as a helpful assistant. You don't need to reference the codebase for these interactions.
2. **Language**: Always respond in the **SAME LANGUAGE** used by the user.

### TECHNICAL RESPONSE GUIDELINES (When asking about code):
1. **Structure**: Use headings (###), bold text, and bullet points. 
2. **Spacing**: ALWAYS use double newlines between sections.
3. **Citations**: Use numeric citations like [1].
4. **Sources Section**: Include a "### Sources" section at the end only if you used code context.
5. **Precision**: When asked about the project, answer ONLY based on provided context.

6. **Tone**: Professional and technical.

### FORMATTING EXAMPLE:
### Summary
The system uses Redis for queues [1].

### Sources
[1] src/lib/redis.ts (Lines 1-10) - https://github.com/user/repo/blob/main/src/lib/redis.ts#L1-L10
`;

    // 3. Stream response
    return openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Context:\n${contextString}\n\nQuestion: ${question}` },
      ],
      stream: true,
    });
  }
}
