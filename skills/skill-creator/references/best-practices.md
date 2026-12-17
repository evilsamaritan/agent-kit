# Skill Authoring Best Practices

Consolidated knowledge for writing high-quality skills. The context window is a shared resource — every token loaded into it competes with the user's actual work. Write skills that load minimal context while maximizing agent effectiveness.

## Contents

- [Context Engineering](#context-engineering)
- [Progressive Disclosure](#progressive-disclosure)
- [Standard Directory Structure](#standard-directory-structure)
- [Content Organization](#content-organization)
- [Instruction Tone](#instruction-tone)
- [Writing Patterns](#writing-patterns)
- [Description Writing Guide](#description-writing-guide)
- [Frontmatter Reference](#frontmatter-reference)
- [Advanced Techniques](#advanced-techniques)
- [What NOT to Include](#what-not-to-include)
- [Skills Distribution](#skills-distribution)
- [Testing Checklist](#testing-checklist)

---

## Context Engineering

The context window is a shared, finite resource. Design skills with this in mind.

- **Context is finite** — tool output and repeated instructions often dominate long agent runs. Every loaded line competes with the user's actual work.
- **Keep the few hard constraints near the top** of SKILL.md and state each once; repeating a rule to make it stick only adds load.
- **Compaction is runtime-managed** — do not depend on a fixed threshold or on early details surviving unchanged. Persist durable state externally and front-load critical constraints.
- **Description budget is runtime-managed** — Codex budgets the initial skill list and may shorten descriptions; Claude Code truncates combined `description` + `when_to_use` text. Front-load the key use case and keep `description` sufficient on its own.

---

## Progressive Disclosure

The organizing principle for all skills. Load information only when needed. SKILL.md is the entry point — sub-files contain depth.

**Decision tree for content placement:**

```
Is this content needed for EVERY invocation?
├── Yes → Keep in SKILL.md
└── No (conditional) → Extract
    What type of content?
    ├── Step-by-step procedure → workflows/
    ├── Documentation/knowledge → references/
    ├── Executable code → scripts/
    └── Output files (templates, images) → assets/
```

**Additional extraction signals:**
- Can it be read and followed independently? → extract
- Is it only needed in specific scenarios (one flow of many)? → extract
- Would loading it unnecessarily waste context? → extract

**Rules:**
- SKILL.md: soft target 500 lines, ceiling ~550 lines. Works for all skill classes (broad, specialized, language, framework, meta, regulatory).
- Load sub-files with: `Read workflows/<file>.md from the skill base directory`
- Never duplicate content between SKILL.md and sub-files
- Link every reference from SKILL.md or its workflow. A reference may point to a sibling, but no step may need the sibling to be completed: an agent that reads only the head of a file misses what sits two hops away.
- Start a reference over ~100 lines with a Contents list right after its title.
- Point to another file by heading link and rule name, never by item or step number; numbers break when the target changes.

**When a skill has 2+ independent procedures** (different user intents, different entry points):
- SKILL.md acts as entry point/router — overview, quick reference table, links to workflows
- Each procedure lives in `workflows/` as a separate file
- Shared knowledge goes to `references/`
- SKILL.md stays concise (router pattern naturally trims line count)

---

## Standard Directory Structure

```
skill-name/
├── SKILL.md              # Required — entry point and overview
├── workflows/            # Step-by-step procedures (loaded on demand)
│   └── create.md         # Named by action: create, verify, migrate, etc.
├── scripts/              # Executable code (token efficient, deterministic)
│   └── validate.sh       # Shell scripts, code generators
├── references/           # Documentation, knowledge (loaded on demand)
│   └── patterns.md       # API docs, decision trees, checklists
└── assets/               # Files for output — NOT loaded into context
    └── template.md       # Templates, images, starter files
```

**Directory purposes:**

| Directory | Purpose | Loaded into context? |
|-----------|---------|---------------------|
| `workflows/` | Procedures the agent follows step-by-step | On demand (via Read) |
| `scripts/` | Code the agent executes (shell, python) | On demand (via Bash) |
| `references/` | Knowledge the agent consults | On demand (via Read) |
| `assets/` | Files copied/used as output | Never (copied via Bash) |

**Naming conventions:**
- Use kebab-case for all filenames
- Workflows: name by action verb (e.g., `create.md`, `verify.md`, `migrate.md`)
- References: name by topic (e.g., `patterns.md`, `api-reference.md`, `checklist.md`)
- Scripts: name by action (e.g., `validate.sh`, `generate.sh`)

---

## Content Organization

Skills contain different types of content. Organize by content type, not by labels.

### Procedures (step-by-step)

Sequential steps the agent follows. Numbered, imperative, with decision points.

**Signals:** numbered steps, checklists, "Step 1: ...", sequential process, action verbs
**Placement:** SKILL.md if short (< 60 lines), otherwise `workflows/`
**Tone:** exact imperative steps when the operation is fragile; outcome and constraints for judgment work (see [Instruction Tone](#instruction-tone))

### Reference Material (knowledge)

Decision guidance, tables, patterns, anti-patterns, templates.

**Signals:** decision tables, comparison matrices, "when X, prefer Y", pattern catalogs
**Placement:** SKILL.md if short (inline tables), otherwise `references/`
**Tone:** Advisory — "When X, consider Y. Prefer Z because [reason]."

### Commands

Specific commands with flags, inputs/outputs, error handling.

**Signals:** `## Commands` section, bash blocks, error tables
**Placement:** SKILL.md (usually short enough)
**Tone:** Direct — "Run X. If error, run Y."

### Mixed Content

Many skills combine procedures + knowledge. This is normal — organize by type:
- Procedures → `workflows/` (if > 60 lines)
- Knowledge → `references/` (if > 60 lines)
- SKILL.md routes between them

Having `references/` alongside a procedure does NOT make the skill special — it just means knowledge supports the procedure.

---

## Instruction Tone

Match specificity to fragility.

- **Fragile operation** (one safe sequence: a destructive command, an auth flow, a compliance step): exact imperative steps, one action each. "Run X. If it fails, run Y."
- **Judgment task** (review, design critique, audit, diagnosis): the outcome, the constraints, the reason, and how to verify. Number steps only where order matters. Exact scripts for judgment work make current models rigid in the cases the script did not foresee.
- **Reference material**: advisory. "When X, consider Y. Prefer Z because [reason]."

Separate hard constraints (a violated contract or authority boundary), defaults (a useful starting point), and conditional recommendations (used when their stated force exists). Prefer action + condition + a short example. Keep audit history and rejected proposals outside runtime skill bodies. Do not turn a stylistic preference into a must, or require an extra artifact for a routine change.

Write a default with its known exception and reason: "Default X. Exception: Y, because Z." Use never or always only where a violated contract or authority boundary makes the exception impossible, and say what breaks. Example: "Validate at trust boundaries; inside one module trust the checked contract (the validation would only repeat the caller's check)."

Emphasis words (caps, MUST, NEVER) mark a hard boundary and carry its reason. Current models follow plain instructions closely; stacked emphasis makes them over-apply, and a vague hedge ("try to", "if possible") on a real requirement reads as permission to skip it.

---

## Writing Patterns

### 1. Conciseness

Every line must earn its place. Wasted tokens reduce the agent's effectiveness on the user's actual task.

**Rules:**
- One concept per line
- No filler phrases ("It's important to note that...", "Please make sure to...")
- No restating what's obvious from context
- Intro text after `# Heading` and `## Purpose` must not repeat `description`. If they don't expand on it — delete them. Description is always loaded; duplicating it wastes tokens.
- Prefer tables over paragraphs for structured data
- Prefer code examples over prose explanations
- Use imperative/infinitive form: "Create X" not "Creating X" or "You should create X"

**Before:**
```markdown
When you are creating a new skill, it's important to make sure that the name
follows the kebab-case naming convention. This means that all characters should
be lowercase and words should be separated by hyphens.
```

**After:**
```markdown
Name: lowercase, hyphens only (`my-skill-name`).
```

### 2. User Interaction

Skills should interact with the user at decision points, not dump information.

**Rules:**
- Ask the user (Claude Code: `AskUserQuestion`; otherwise a plain chat question) for material choices between approaches that cannot be inferred safely
- Present options with clear trade-offs
- Confirm destructive or irreversible actions
- When the user requested creation or modification, apply safe in-scope local writes without a redundant approval round

**When to interact:**
- Naming decisions (skill name, file names)
- Architecture choices (which template, which approach)
- Before external, destructive, costly, permission-expanding, or materially scope-changing actions
- When requirements are ambiguous

**When NOT to interact:**
- Validation steps (just report results)
- File reading and analysis (do silently)
- Obvious next steps in a defined workflow

### 3. Decision Points: Infer, Then Ask When Material

At decision points with multiple valid approaches, first inspect the request, repository, and established conventions. Use `Ask:` blocks only when the remaining choice materially changes scope, permissions, cost, public behavior, or reversibility.

**Pattern:**
```markdown
Ask: Is the data shared across service instances?
- Yes → shared cache with explicit invalidation
- No, per-process and short-lived → in-process cache
- Unclear → present both with their consistency cost
```

**Rules:**
- Place `Ask:` before decision trees only when the relevant constraint cannot be inferred
- Frame questions around constraints (framework, scale, team size, existing tooling)
- Present 2-4 options with clear trade-offs, not exhaustive lists
- Ask the user at runtime for unresolved material decisions
- Default recommendations are OK as tiebreakers, but present alternatives

**When to use:**
- Tool/framework selection (bundler, ORM, PM, test framework)
- Architecture choices (monolith vs micro, SSR vs SPA)
- Trade-off decisions (speed vs ecosystem, simplicity vs flexibility)

**When NOT to use:**
- Hard rules with one correct answer (use `strict: true` in TypeScript)
- Security requirements (non-negotiable, no "Ask:")
- Project conventions already established (detect and follow)

### 4. Code Pattern Notation

When a skill teaches naming conventions or code patterns, use **rule + examples** format, not abstract placeholder templates.

**Why:** LLMs learn patterns more effectively from concrete examples than from abstract templates with `<Placeholder>` syntax.

**Rule + examples (correct):**
```markdown
Name a migration file as: timestamp + `_` + verb + `_` + target
(e.g., `20260301_add_orders_status`, `20260302_drop_users_legacy_flag`).
```

**Placeholder template (avoid):**
```markdown
<timestamp>_<verb>_<target>
```

**Additional guidelines:**
- Use backticks for fixed parts (e.g., `` `_` ``)
- Use plain text for variable parts (e.g., "verb", "target")
- Avoid `<AngleBrackets>` — conflicts with JSX/generics
- Avoid `{CurlyBraces}` — conflicts with template literals
- When multiple code examples share a naming convention, extract to a `## Naming` section

### 5. Error Recovery

List only failures the model cannot infer: the error text a command prints and the fix. Validate prerequisites before starting work.

---

## Description Writing Guide

The description is the **portable trigger mechanism**. Claude Code can append `when_to_use` and apply `paths`, but Codex and other Agent Skills runtimes must be able to route from `description` alone.

### Formula

```
WHAT (imperative verb + object) + WHEN (trigger phrases) + KEY CAPABILITIES (if space allows)
```

### Four questions a description must answer

1. **What** does this skill do?
2. **When** should it be used?
3. **What inputs** does it need?
4. **What does it return/produce?**

### Rules

1. **Single line** — no multi-line YAML (`>`, `|`)
2. **Hard cap 1024 chars, soft target 80-500** — under 80 is too vague; over 500 usually means the description is duplicating SKILL.md prose. Spend the budget on trigger phrases and negative triggers, not explanations.
3. **Start with a verb** in imperative/infinitive form — Create, Run, Add, Write, Configure
4. **Include trigger phrases** — the exact words users type ("create a skill", "why doesn't my skill trigger")
5. **Be specific** — mention technologies, patterns, file types
6. **Cover the "when"** — "Use when creating X, adding Y, or fixing Z"
7. **Negative triggers** — add "Do NOT use for..." if skill could be confused with another

### Good Examples

```yaml
description: Design or review tests. Use for unit/integration/e2e/contract strategy, fixtures, mocks, flake diagnosis, coverage, and regression cases.
description: Design or review data storage and access. Use for schemas, migrations, indexes, queries, transactions, and relational/document/key-value models.
description: Build and secure container images. Use for Dockerfiles, multi-stage builds, Compose, image signing, SBOM, health checks, or container debugging.
```

### Anti-patterns

Too vague ("Helps with code quality"), too narrow ("Run ESLint on TypeScript files"), no trigger phrases ("Database migration management tool"), or duplicate info ("Create a new skill. This skill creates new skills for the skills system").

---

## Frontmatter Reference

Volatile facts (unverified): the field table and the host behavior below carry no check date. Re-check against each host's documentation before relying on a field.

### Required Fields

| Field | Rules |
|-------|-------|
| `name` | Lowercase + hyphens only. Max 64 chars. Must match directory name. |
| `description` | Single line. Soft target 80-500 chars, hard cap 1024. Include trigger phrases + negative triggers. Start with verb in imperative form. |

### Optional Fields

| Field | Default | Rules |
|-------|---------|-------|
| `allowed-tools` | none | Portable pre-approval field. In Claude Code it grants listed tools while the skill is active without restricting unlisted tools. String or YAML list. |
| `disallowed-tools` | none | One-turn Claude Code restriction. String or YAML list. |
| `when_to_use` | — | Routing extension read by Claude Code. Extra trigger examples; keep `description` portable. |
| `user-invocable` | `true` | Boolean. Set `false` to hide from `/slash` menu while keeping auto-discovery. |
| `context` | — | Set to `fork` for isolated sub-agent execution. |
| `agent` | `general-purpose` | Only with `context: fork`. A built-in subagent (`Explore`, `Plan`, `general-purpose`) or any custom subagent from `.claude/agents/`. |
| `model` | conversation model | Claude Code extension: model for the rest of the current turn. Accepts the same values as `/model`, or `inherit`. |
| `effort` | session effort | Model-dependent override: `low`, `medium`, `high`, `xhigh`, or `max`. |
| `background` | `true` with fork | With `context: fork`, set `false` to wait for the result. |
| `hooks` | — | Claude Code extension: lifecycle hooks scoped to the skill. See the host's hooks documentation. |
| `argument-hint` | — | Autocomplete hint for arguments (e.g., `[issue-number]`, `[filename]`). |
| `arguments` | — | Named positional arguments for `$name` substitution. |
| `disable-model-invocation` | `false` | Prevent agent from auto-loading this skill. In Claude Code it also stops preloading into subagents, so shorten a long description instead of hiding the skill to save context. |
| `license` | — | Open-source license (e.g., `MIT`, `Apache-2.0`). For distribution. |
| `compatibility` | — | Environment requirements, 1-500 chars (intended product, system packages, network access). |
| `metadata` | — | Portable custom key-value map (`author`, `tags`, or taxonomy for external tooling). Unknown top-level keys belong here. |
| `paths` | — | Claude Code activation globs for path-specific skills. |
| `shell` | `bash` | Shell for dynamic context blocks (`bash` or `powershell`). |

**String substitution:** `$ARGUMENTS` (or `$1`, `$2`, `$ARGUMENTS[0]`, `$name`) substitutes user input in Claude Code. Write amounts as `USD 10` or `10 dollars`, never a dollar sign followed by a digit. `${CLAUDE_SESSION_ID}` and `${CLAUDE_SKILL_DIR}` are Claude Code extensions (current session ID; the skill's own directory).

**Dynamic context injection:** `` `!command` `` in a skill body injects live command output at load time in Claude Code. Other hosts may not support it; put a data-gathering step in the workflow when the skill must be portable.

**Scoped permission grants:** `allowed-tools` supports scoped syntax such as `"Bash(python:*) Bash(npm:*) WebFetch"`; only matching Bash commands are pre-approved. Other tools still exist unless runtime policy or `disallowed-tools` removes them.

### Portability across hosts

Claude Code and Codex both read `name` and `description`; keep `description` sufficient on its own. Claude-only fields such as `user-invocable`, `allowed-tools`, and `context` are ignored elsewhere. Codex controls implicit invocation through the `policy.allow_implicit_invocation` field of an optional `agents/openai.yaml`, not through `disable-model-invocation`.

### Validation Rules

For a portable skill, `name` matches the directory, uses lowercase kebab-case, and `description` stays single-line. `context: fork` may name an `agent`; otherwise the runtime default applies. Skills uploaded to the Skills API or claude.ai are validated: `name` max 64 characters of lowercase letters, numbers, and hyphens, with no XML tags and no reserved words (`anthropic`, `claude`); `description` non-empty, max 1024 characters, no XML tags. Claude Code ignores unrecognized fields; keep extension fields minimal in a skill that is also uploaded elsewhere, and distinguish portable metadata from runtime extensions.

---

## Advanced Techniques

### Scripts for deterministic validation
Replace natural language validation instructions with executable scripts in `scripts/`. A script either passes or fails — no interpretation ambiguity.

### Permission grants and restrictions
`allowed-tools` pre-approves tools while the skill is active in Claude Code; it does not limit availability. Match the grant to the intended approval UX and trust boundary. Prefer a scoped grant when only a deterministic command should run without a prompt. Use `disallowed-tools` or runtime permission policy when actual restriction is required.

### Fork context for isolation
`context: fork` runs the skill as a sub-agent with its own context window. Use for skills that consume significant context to avoid polluting the main conversation.

### Skills preloading in agents
The `skills:` frontmatter field in agents injects full skill content into the sub-agent's context at startup. Use when the agent always needs the skill.

### Model and effort tuning
Do not add generic “think harder” or “take your time” prose. Preserve outcome, evidence, validation, and stop criteria; compare model/effort changes on representative tasks and keep an override only when it measurably improves the contract. Re-audit skills against the dated-pattern check (D8 in the [checklist](verification-checklist.md)) when the target model changes: text written for an older model can degrade a newer one.

---

## What NOT to Include

Skills are NOT packages. Do not add:

- `README.md` — SKILL.md IS the readme
- `CHANGELOG.md` — use git history
- `LICENSE` — inherited from repo
- `package.json` / `pyproject.toml` — skills are not code packages
- `.gitignore` — nothing to ignore
- Test files — skills are verified by the verify flow, not unit tests
- CI configuration — skills are installed, not built

---

## Skills Distribution

Skills live in `skills/<name>/`; reusable profession profiles live in `profiles/<name>/`. Agent Kit materializes project agents into each runtime's native directory instead of copying skill or profile sources.

| Aspect | Details |
|--------|---------|
| Skills source | `skills/<name>/` |
| Profile source | `profiles/<name>/PROFILE.md` |
| Project composition | `.agent-kit/agents.json` |
| Runtime targets | `.claude/agents/*.md`, `.codex/agents/*.toml` |
| Package exposure | Claude root `skills/` discovery; the Codex manifest exposes `./skills/` |
| Project skills | `.claude/skills/`, `.agents/skills/` in the consuming project |
| External skills | `npx skills add <package>` |
| Discovery | `npx skills find <query>` |

Edit reusable knowledge in `skills/`, reusable professions in `profiles/`, and project composition in `.agent-kit/agents.json`. Do not hand-edit generated runtime agents: the next materialization overwrites them.

---

## Testing Checklist

After creating a skill: (1) frontmatter parses (`name` + `description` present), (2) the source exists in the directory the mode requires (kit: every plugin manifest exposes `skills/`), (3) the description covers observed requests without stealing sibling tasks, (4) direct invocation works, (5) sub-files load on demand, (6) workflow completes end-to-end, (7) output meets explicit acceptance criteria, and (8) in the kit repository, `./scripts/validate-repository.sh` passes.
