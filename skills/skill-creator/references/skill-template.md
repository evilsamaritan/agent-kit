# Skill Template

Unified template with optional sections. Include only what applies to your skill.

## Contents

- [Full Template](#full-template)
- [Section Guide](#section-guide)
- [Structure Templates by Class](#structure-templates-by-class)
- [Permission Fields](#permission-fields)

---

## Full Template

```markdown
---
name: skill-name
description: Verb phrase describing what and when. Use when trigger phrases match user intent.
---

# Skill Name

## Purpose

<!-- Optional: include only what the description does not already say -->

## Prerequisites

- Required tool/file/state

## Commands

<!-- Include if skill runs specific commands -->

Primary command:

` ``bash
command --flags
` ``

## Workflow

<!-- Include only where the order of steps is fragile; judgment work states outcome, constraints, and checks instead -->
<!-- If multiple independent procedures → each in workflows/, SKILL.md routes -->

### Step 1: Gather Requirements

- Ask: What is the target? (ask the user only if ambiguous)
- Check: Does prerequisite X exist?

### Step 2: Make Decisions

- **If A** → use approach X (simpler, fits most cases)
- **If B** → use approach Y (more complex, needed when...)

Ask only when the choice materially changes the result and cannot be inferred from the request or repository.

### Step 3: Generate Artifacts

1. Create directory structure
2. Write primary file
3. Write the requested in-scope artifact; preview first only when a material choice remains unresolved

### Step 4: Validate

` ``bash
validation-command
` ``

Name the check that can fail and what a failure means.

## Decision Tree

<!-- Include if skill provides decision guidance -->

` ``
Need to do X?
├── Scenario A → Use Pattern 1 (reason)
├── Scenario B → Use Pattern 2 (reason)
└── Scenario C → Ask the user
` ``

## Quick Reference

<!-- Include if skill has multiple flows or patterns -->

| Scenario | Recommended | Reason |
|----------|-------------|--------|
| A        | Pattern 1   | Short reason |
| B        | Pattern 2   | Short reason |

## Patterns

<!-- Include if skill teaches patterns -->

### Pattern 1: Name

When to use: ...

` ``language
// code example
` ``

## Anti-Patterns

<!-- Include if skill has common mistakes to avoid -->

| Don't | Why | Instead |
|-------|-----|---------|
| Bad practice 1 | Reason | Good practice |

## Error Handling

<!-- Include if skill has commands that can fail -->

| Error | Cause | Solution |
|-------|-------|----------|
| `error message` | Root cause | `fix command` |

## Validation

Verify everything works:

` ``bash
validation-command && echo "Success"
` ``

## References

- [detailed-workflow.md](workflows/detailed-workflow.md) — Extended procedure
- [patterns.md](references/patterns.md) — Full reference docs
```

---

## Section Guide

Not every skill needs every section. Use this table to decide what to include.

| Section | Include when | Tone |
|---------|-------------|------|
| **Purpose** | Expands on description (not a repeat) | — |
| **Prerequisites** | Skill needs specific state or tools | Imperative |
| **Commands** | Skill runs specific commands | Direct |
| **Workflow** | Skill has step-by-step procedures | Imperative |
| **Decision Tree** | Skill provides decision guidance | Advisory |
| **Quick Reference** | Skill has multiple flows or pattern options | — |
| **Patterns** | Skill teaches code patterns | Advisory |
| **Anti-Patterns** | Common mistakes exist | Advisory |
| **Error Handling** | Commands section exists | Direct |
| **Validation** | Output can be verified | Imperative |
| **References** | Sub-files exist in workflows/ or references/ | — |

**Delete sections that don't apply.** An empty section is worse than no section.

**Progressive disclosure:** If a section exceeds 60 lines, extract to a sub-file:
- Procedures → `workflows/`
- Knowledge/docs → `references/`

**Router pattern:** If skill has 2+ independent procedures (different user intents), keep SKILL.md as a router:
```markdown
## Quick Reference

| Task | Procedure | Details |
|------|-----------|---------|
| Create X | [create.md](workflows/create.md) | For new X |
| Migrate Y | [migrate.md](workflows/migrate.md) | For existing Y |
```

---

## Structure Templates by Class

Choose the template that matches the skill's class (see the Classes table in SKILL.md). Behavioral role content is not a skill; role-templates belong to `agent-creator`.

### Broad Knowledge Skill Template

Type: knowledge, class: broad. Must be vendor/framework agnostic in SKILL.md. Framework refs go in `references/<framework>.md`.

```markdown
# Domain Name

## Scope and boundaries
## Decision tree
## Core rules / patterns
## Context Adaptation
## Anti-Patterns
## Related Knowledge
## References
```

### Specialized / Language / Framework Skill Template

Type: knowledge, class: specialized (including language, framework, and platform technology). May be specific by design. Follow the universal line budget (soft 500, ceiling ~550). Language/framework skills typically stay compact (~200-300 lines) because the detail belongs in references; workflows are usually unnecessary but not forbidden.

A language or framework skill opens with one line telling the agent to determine the project's version from its manifest or lockfile first; version-specific notes live in a reference.

```markdown
# Technology Name

## Core concepts / Mental model
## Decision points
## Hard rules
## Anti-Patterns
## Related Knowledge / Sibling boundaries
## References
```

### Regulatory Skill Template

Type: knowledge, class: regulatory. Evergreen principles in SKILL.md, volatile data (dates, enforcement trends, prices) in references/.

```markdown
# Domain Name

## Scope and boundaries
## Decision tree
## Core rules / patterns
## Context Adaptation
## Anti-Patterns
## Related Knowledge
## References
```

### Meta Skill Template

Type: meta. Skills that create/manage other skills or agents.

```markdown
# Skill Name

## Purpose                # Optional — only if it adds context beyond description
## Critical rules
## Flow selection
## Quick reference
## Validation             # Optional — for producer meta-skills (those that write files/configs)
## References
```

**Meta sub-types:**
- **Producer** — writes files or configs (`skill-creator`, `agent-creator`). Should include `## Validation` describing how to verify output.
- **Router / dispatcher** — delegates to other skills (`init`, `agent-orchestrator`). `## Validation` is optional; delegatees own their verification.

---

## Frontmatter

The field table, defaults, and host portability are in [best-practices.md](best-practices.md#frontmatter-reference). A new skill needs only `name` and `description`.

---

## Permission Fields

`allowed-tools` is a portable pre-approval field. In Claude Code it does not restrict which tools exist, and values such as bare `Bash`, `Write`, or `Edit` bypass prompts while the skill is active. Declare the grant intentionally; prefer command-scoped forms when the workflow needs only deterministic commands.

`disallowed-tools` temporarily removes tools while the skill is active. Use it when a workflow must be read-only or must never ask a user in the background. For durable policy, configure runtime permissions instead of skill frontmatter.
