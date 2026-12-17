# Documentation Patterns and Anti-Patterns

## Contents

- [Good Patterns](#good-patterns)
- [Anti-Patterns](#anti-patterns)
- [Configuration Documentation Patterns](#configuration-documentation-patterns)
- [AI-Readable Documentation Patterns](#ai-readable-documentation-patterns)

---

## Good Patterns

The core rules (docs-as-code, running examples, explicit defaults, generated reference, the anti-patterns of aspirational and stale docs) are in [SKILL.md](../SKILL.md). This table adds the rest.

| Pattern | Description | When to Use |
|---------|-------------|-------------|
| Single source of truth | One canonical location per fact | When info is duplicated |
| Progressive disclosure | Overview first, details on demand | Long documents, complex systems |
| Versioned docs | Docs match the code version they describe | Libraries with multiple versions |
| Owned docs | Every document has a clear owner or team | Always -- unowned docs rot |

## Anti-Patterns

| Anti-Pattern | Problem | Fix |
|-------------|---------|-----|
| Tribal knowledge | Undocumented decisions and processes | Record decisions (ADR) and operational steps (runbook) |
| Outdated screenshots | Images go stale faster than text | Diagram-as-code (`diagrams` skill) or images generated in CI |
| Wall of text | Unstructured prose is unscannable | Headers, tables, code blocks |
| Version-locked examples | Examples break with updates | Test examples in CI or mark versions explicitly |
| Jargon without definition | New readers cannot follow | Define terms on first use or add glossary |
| Empty template sections | Placeholder sections with no content | Remove sections that do not apply |
| Orphaned docs | Docs exist but nothing links to them | Add to navigation, TOC, or delete |
| Unowned docs | No person or team responsible for accuracy | Assign ownership per document or section |

---

## Configuration Documentation Patterns

### Environment Variables

For each env var, document:

| Field | Example |
|-------|---------|
| Name | `DATABASE_URL` |
| Required? | Yes |
| Type/format | PostgreSQL connection string |
| Default | None (must be set) |
| Example value | `postgresql://user:pass@localhost:5432/myapp` |
| Description | Primary database connection |

### Feature Flags

Document each flag with: name, default, behavior when enabled, behavior when disabled.

### Config Files

For YAML/TOML/JSON config, provide an annotated example showing all options with comments explaining each field, valid values, and defaults.

---

## AI-Readable Documentation Patterns

Docs that retrieval and code-generation tools read well are the same docs people scan well. The `llms.txt` index file belongs to the `seo` skill.

| Pattern | Why It Helps AI | Example |
|---------|----------------|---------|
| Explicit headings | Enables section-level retrieval | `## Authentication` not `## Getting Started (continued)` |
| Structured parameters | Parseable by code generation tools | Tables with name, type, required, default columns |
| Concrete examples | Reduces hallucination in generated code | Real curl commands, not pseudocode |
| Consistent terminology | Prevents AI from inventing synonyms | Always "endpoint" not sometimes "route" |
| Machine-readable specs | Direct consumption by AI tools | OpenAPI, AsyncAPI, protobuf, GraphQL schema |
