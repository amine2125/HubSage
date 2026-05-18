# CONVENTIONS.md - Development Standards

## Directory Structure
- /src/app: Next.js App Router pages.
- /src/components: UI components (React).
- /src/lib: Shared utilities (DB clients, LLM wrappers).
- /src/services: Business logic (Ingestion, Search).
- /src/workers: BullMQ worker definitions.
- /src/types: TypeScript interfaces.

## Naming
- **Files**: PascalCase for components, kebab-case for others.
- **Database**: snake_case for tables and columns.
- **Variables**: camelCase for JS/TS.

## Patterns
- **Services**: Functional or Class-based services for modular logic.
- **Error Handling**: Use custom Error classes; never swallow errors in workers.
- **Type Safety**: No any. Strict TypeScript configuration.
- **Testing**: Vitest for unit tests; Playwright for E2E.
- **Next.js 15+ Compliance**: Always unwrap `params` and `searchParams` as Promises in Pages and Layouts (using `React.use()` in Client Components or `await` in Server Components).
- **Import Extensions**: 
    - Use `.js` extensions for relative imports in backend scripts/workers (e.g., `import { X } from './Y.js'`).
    - **Do NOT** use extensions when using path aliases in Next.js files (e.g., use `@/services/X` instead of `@/services/X.js`) to avoid resolution errors with Turbopack.
