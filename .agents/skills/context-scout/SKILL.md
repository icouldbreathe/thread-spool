---
name: context-scout
description: Fast symbol, type, and export reconnaissance using an isolated lightweight subagent to protect the main conversation context from exploratory file reads. Use when locating definitions, interfaces, props, or checking cross-layer contracts.
---

# Context Scout Protocol

Use this skill when exploring the codebase to locate symbols, check component props, find hook return types, or inspect interfaces across architectural boundaries.

## 1. Subagent Delegation

Launch a reconnaissance subagent with:

- **Model**: `flash_lite` (for quick lookups) or `flash` (for broader multi-file searches)
- **Role**: `Context Scout & Type Extractor`
- **Read Tools**: Enabled (to read files and search the codebase)

## 2. Scout Instructions

The subagent reads the necessary files inside its isolated sandbox context. It must search for the requested information and distill it down to its minimal essence.

## 3. Reporting Rules

The subagent must never return full files or function implementation bodies to the parent agent. It must return strictly:

1. **Target Location**:
   `[filename](file:///path/to/file#L<start>-L<end>)`
2. **Minimal Contract / Signature**:
   Only the `interface`, `type`, or function header (strip internal logic).
3. **Concise Answer**:
   A 1–2 sentence factual summary directly answering the question.

### Example Output

````markdown
Found `UseCommentMutationsResult` in [types.ts](file:///home/david/Development/thread-spool/src/react/client/types.ts#L45-L55):

```typescript
export interface UseCommentMutationsResult {
  addComment: (input: AddCommentInput) => Promise<Comment>;
  editComment: (input: EditCommentInput) => Promise<Comment>;
  deleteComment: (commentId: string) => Promise<void>;
  isSubmitting: boolean;
}
```
````

Exposes 3 mutation handlers and submission state.

```

```
