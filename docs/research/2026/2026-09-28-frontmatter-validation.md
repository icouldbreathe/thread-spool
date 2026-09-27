---
title: Frontmatter Validation Tooling Investigation
type: research
date: 2026-09-28
status: frozen
context: Evaluation of automated validation options for YAML frontmatter in docs/ markdown files, triggered by the introduction of docs/schema.json as part of the documentation governance refactor.
---

# Frontmatter Validation Tooling Investigation

## Status

Closed investigation. The current approach — `schema.json` as a machine-readable reference
contract, `schema.md` as the human/agent reference, and lychee for link integrity in CI — was
retained. Automated frontmatter schema enforcement was not added.

## Problem

`docs/schema.json` defines a typed, discriminated schema for YAML frontmatter across five
document types (`architecture`, `decision`, `plan`, `phase-brief`, `research`). The question
was whether that schema could be enforced automatically in CI or in the editor, so that a
missing required field or a wrong enum value would be caught before review.

## Root cause of the tooling gap

The difficulty is structural, not a matter of finding the right tool. Standard YAML validators
(`check-jsonschema`, `ajv-cli`, VS Code `yaml.schemas`) operate on `.yaml` or `.json` files.
Markdown linters (`markdownlint`, `remark`) understand frontmatter as a syntax node but do not
validate it against an external schema. Bridging the two always requires a glue layer that
extracts the frontmatter block from markdown before feeding it to a schema validator.

This gap is genuine and not well-solved by the ecosystem. It is not a search problem.

## Approaches evaluated

### Standard YAML schema validators

Tools like `check-jsonschema` (Python), `ajv-cli` (Node), and the VS Code YAML extension with
`yaml.schemas` all operate on standalone `.yaml` or `.json` files. They cannot read frontmatter
embedded in markdown without a pre-extraction step. Applying `yaml.schemas` to `.md` files in
VS Code does not work reliably — the extension treats the file as prose, not as a YAML document.

### remark-lint-frontmatter-schema

A remark-lint plugin by Julian Cataldo that validates frontmatter against a JSON Schema. It
solves the extraction problem by operating inside the remark AST pipeline.

**Verdict**: Effectively unmaintained since approximately 2022. Low download volume.
Dependency risk is too high for a governance tooling dependency.

### eslint-plugin-markdown-frontmatter-schema

A newer ESLint-based tool by the same author that uses `@eslint/markdown` to parse markdown and
validate frontmatter against a JSON Schema.

**Verdict**: More active than the remark plugin but still a single-author project with thin
community adoption. ESLint already runs on this project for source files; adding it as a
markdown-frontmatter validator would extend ESLint's scope significantly and couple governance
tooling to a single maintainer.

### Custom shell smoke test

Extract the frontmatter block with `sed` or `awk`, convert YAML to JSON using `python` or `yq`,
and validate required fields with `grep` or `jq`. Zero external dependencies; portable across
project ecosystems.

**Verdict**: Viable for structural presence checks (required fields, enum values, date format).
Does not provide full JSON Schema validation. Adding this to `.github/workflows/docs-lint.yml`
alongside lychee is feasible when the enforcement need justifies it.

### TypeScript test file

Parse markdown frontmatter with `gray-matter` (or similar) and validate against the schema
using `ajv` in a Vitest test file.

**Verdict**: Fits the existing toolchain but adds two devDependencies (`gray-matter`, `ajv`)
solely for governance tooling. Also ties validation to the TypeScript ecosystem, which conflicts
with the goal of a portable agent-ready repo structure applicable to non-TypeScript projects.

## What the broader ecosystem does

Most teams either:

1. **Treat frontmatter as a convention without automated enforcement.** The schema is a
   reference document; validation happens in review. This is the most common approach in
   agent-oriented repositories using `AGENTS.md`/`CLAUDE.md` patterns.
2. **Rely on framework-native validation** (Astro `defineCollection` + Zod, Hugo archetypes).
   Only applicable when markdown is consumed by a framework build pipeline, not for governance
   docs in a general repository.
3. **Write a shell smoke test** for high-stakes or high-volume doc sets where field omissions
   have caused real problems.

## Current approach

- `docs/schema.json`: Machine-readable JSON Schema (Draft 2020-12) defining all five document
  types. Serves as the authoritative reference for agents and contributors authoring new docs.
- `docs/schema.md`: Human and agent reference explaining field semantics, lifecycle rules, and
  directory mappings.
- `.github/workflows/docs-lint.yml`: Runs lychee on every pull request to verify that all
  relative and external markdown links resolve.
- Review: The enforcement gate for structural correctness.

## Future path

If automated schema enforcement becomes necessary — due to higher contributor volume, repeated
violations, or expanded doc surface — the lowest-cost option is a shell smoke test added to
`docs-lint.yml`. It would check for frontmatter presence, required fields per document type,
and date format, with no new project dependencies. Full JSON Schema validation would require
either accepting a thin-community-maintained dependency or building a small extraction script.
