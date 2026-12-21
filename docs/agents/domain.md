# Domain documentation

This repository uses a single domain context across the library, its private
apps and packages, and the backend example.

Before domain work:
- Read root GLOSSARY.md and use its terminology.
- Read relevant ADRs under docs/development/decisions/.
- Follow AGENTS.md's task-specific reading guidance.

Add terms to GLOSSARY.md once their meaning is agreed.

Keep only current ADRs in docs/development/decisions/; superseded ones are in
git history. CONTRIBUTING.md owns documentation authority; docs/schema.md owns
record structure and lifecycle rules.

Identify conflicts with existing decisions explicitly. Follow the repository's
decision process before implementing a conflicting change.
