# Skill Verification Checklist

53 checks across 5 categories. Each check has an ID, severity, rule, and fix guidance.

In the kit repository, `scripts/validate-repository.sh` already enforces A1-A4, A7, the A8 hard cap, B1, the B2 ceiling, relative links, instruction-file names, and the dollar-digit rule. Run it instead of re-deriving those checks by hand, and spend review effort on the judgment checks: routing (A5-A6, A10), placement and duplication (B3-B12, D3), tone, agnosticism, and value (C-category, D2, D4).

## Contents

- [Category A: Frontmatter](#category-a-frontmatter) — 12 checks (A1-A12)
- [Category B: Structure](#category-b-structure) — 16 checks (B1-B16)
- [Category C: Content Quality](#category-c-content-quality) — 15 checks (C1-C15)
- [Category D: Anti-Patterns](#category-d-anti-patterns) — 9 checks (D1-D9)
- [Category E: Deployment](#category-e-deployment) — 1 check (E1)
- [Behavior check for a change](#behavior-check-for-a-change) — paired run on real tasks before adopting a change to a widely loaded skill

**Severity levels:**
- **CRITICAL** — Skill will malfunction or fail to trigger. Must fix.
- **WARNING** — Skill works but has quality issues. Should fix.
- **SUGGESTION** — Improvement opportunity. Nice to fix.

---

## Category A: Frontmatter

| ID | Severity | Check | Fix |
|----|----------|-------|-----|
| A1 | CRITICAL | `name` field exists and is non-empty | Add `name: <skill-name>` to frontmatter |
| A2 | CRITICAL | `name` matches directory name exactly | Rename either `name` field or directory to match |
| A3 | CRITICAL | `description` field exists and is non-empty | Add `description:` with trigger phrases |
| A4 | CRITICAL | `name` is lowercase + hyphens only, max 64 chars, no consecutive hyphens, must not start/end with hyphen | Rename to kebab-case, trim if over 64 chars, fix hyphen issues |
| A5 | WARNING | `description` starts with a verb (Create, Run, Add, Write, etc.) | Rewrite to start with action verb in imperative form |
| A6 | WARNING | `description` includes "Use when" trigger phrases | Append: ". Use when [trigger phrases]." |
| A7 | WARNING | `description` is single line (no YAML multi-line `>` or `\|`) | Collapse to single line |
| A8 | WARNING | `description` length: soft target 80-500 chars, hard cap 1024 (budget for trigger phrases + negative triggers) | Expand if under 80, trim if over 1024. Over 500 is acceptable when negative triggers add value. |
| A9 | WARNING | `description` contains no XML angle brackets (`<` or `>`) | Remove XML tags — frontmatter appears in system prompt, angle brackets are a security restriction |
| A10 | SUGGESTION | `description` includes negative triggers if skill could be confused with another | Add "Do NOT use for..." to disambiguate from similar skills |
| A11 | WARNING | `allowed-tools` is an intentional pre-approval matching the workflow and is never described as a restriction | Correct the semantics. Narrow a grant only when its extra approval bypass is not required by the trusted workflow. |
| A12 | WARNING | Frontmatter contains only recognized portable or target-runtime fields; custom taxonomy lives under `metadata` | Remove unknown top-level fields such as `meta`; move custom data under `metadata` |

### A: Detailed Checks

**A1-A4: Parse frontmatter**
```
Read SKILL.md → extract YAML between --- markers → validate fields
A4 name rules: lowercase a-z + hyphens, max 64 chars, no consecutive hyphens (--),
must not start or end with hyphen, must match directory name.
```

**A5: Verb check**
Match first word against: Create, Run, Add, Write, Configure, Deploy, Build, Check, Generate, Update, Delete, Fix, Install, Manage, Set, Test, Verify, Analyze, Implement, Scaffold, Execute, Monitor, Debug, Migrate, Transform, Validate, Orchestrate, Review, Design, Apply, Provide

**A6: Trigger phrase check**
Description must contain at least one of: "Use when", "use when", "Use for", "use for"

**A7: Multi-line check**
Description value must not start with `>` or `|`

**A8: Length check**
`description.length` soft target 80-500 chars, hard cap 1024. Under 80 is too vague. 80-500 is the ideal range for trigger matching. 500-1024 is acceptable when the skill has multiple sibling overlaps and needs negative triggers. Over 1024 fails — collapse description, move detail into SKILL.md.

**A9: XML bracket check**
Search description for `<` or `>` characters. Angle brackets in frontmatter may be interpreted as XML tags in the system prompt.

**A10: Negative trigger check**
If a sibling skill has overlapping domain, check for "Do NOT use for" in description. Only flag when overlap is plausible.

**A11: Permission semantics check**
In Claude Code, `allowed-tools` pre-approves the listed tools for the invoking turn and does not restrict availability. Verify that bare high-impact grants such as `Bash`, `Write`, or `Edit` are intentional for the skill's trusted workflow. Scope them when only a deterministic command needs pre-approval; use `disallowed-tools` or runtime policy when actual restriction is required.

**A12: Field compatibility check**
Compare every top-level key with the field table in `best-practices.md` ("Frontmatter Reference"). Store custom taxonomy inside the `metadata` map, not as an unknown top-level key.

---

## Category B: Structure

| ID | Severity | Check | Fix |
|----|----------|-------|-----|
| B1 | CRITICAL | `SKILL.md` exists in skill directory | Create SKILL.md — skill is non-functional without it |
| B2 | WARNING | `SKILL.md` size: soft target 500 lines, ceiling ~550. Over 550 indicates extraction needed; the kit's repository validator fails a kit skill over 550. | Extract sections to workflows/ or references/ files |
| B3 | WARNING | Supporting files are in correct directories: procedures in `workflows/`, docs in `references/`, code in `scripts/`, output files in `assets/` | Move files to appropriate directories |
| B4 | WARNING | No unreferenced files (each sub-file is linked from SKILL.md) | Add links or remove unused files |
| B5 | SUGGESTION | Has `## Purpose` section only if it expands on `description`. Always optional. Omit if it would repeat frontmatter. Intro text after `# Heading` follows the same rule. | Add Purpose only when it adds scope, constraints, or context not in description. Remove if it duplicates. Same for intro text. |
| B6 | SUGGESTION | Has `## Validation` section for skills that produce artifacts (files, configs, code). Optional for router/dispatcher meta-skills that delegate. | Add validation steps only when the skill itself writes or modifies something the agent can verify. |
| B7 | WARNING | Procedures > 60 lines are extracted to `workflows/`, knowledge > 60 lines to `references/` | Extract long sections to sub-files following progressive disclosure |
| B8 | WARNING | Content placement is correct: procedures in workflows/, knowledge in references/ (not swapped) | Move procedure files from references/ to workflows/ and vice versa |
| B9 | WARNING | If references/ contains files with step-by-step procedures, they should be in workflows/ instead | Move procedure files from references/ to workflows/ |
| B10 | WARNING | Specificity matches fragility: a fragile operation has exact steps; a judgment procedure states outcome, constraints, reason, and checks | Fragile: "Do X. Then Y." Judgment: outcome + constraints + how to verify, numbered only where order matters |
| B11 | WARNING | Reference files over ~100 lines start with a Contents list right after the title, and every anchor in it resolves | Add the list so the agent sees the full scope when previewing |
| B12 | WARNING | SKILL.md follows progressive disclosure: entry point with overview and routing, not full content. Multi-procedure skills (2+ independent procedures) keep SKILL.md concise. | Extract detailed content to sub-files, keep SKILL.md as concise entry point |
| B13 | WARNING | Broad knowledge skills list related knowledge in a "Related Knowledge" section; sections follow the class skeleton, with the scope stated near the top | Add `## Related Knowledge` listing the knowledge skills that complement this role; reorder to the class skeleton |
| B14 | WARNING | No pointer into another file by item or step number ("rule 6", "step 2 items 3-4") | Link the heading and name the rule: `development`: one writer per state |
| B15 | WARNING | Framework-specific content lives in separate reference files with explicit framework names, not inline in SKILL.md | Extract framework content to `references/<framework-name>.md` and link from SKILL.md |
| B16 | WARNING | Every reference is linked from SKILL.md or its workflow; a reference may point to a sibling, but no step needs the sibling to be completed | Link the file from SKILL.md, or fold the needed part into the file that uses it |

### B: Detailed Checks

**B2: Line count**
```
Count lines in SKILL.md (excluding frontmatter).
Soft target: ≤ 500. Ceiling: ≤ 550. Flag if > 550.
Identify longest sections as extraction candidates.
```

**B3: File placement**
```
Glob for all files in skill directory (excluding SKILL.md).
Check each file is in the correct subdirectory:
  - *.md with step-by-step procedures → workflows/
  - *.md with docs/knowledge → references/
  - *.sh, *.py, *.js → scripts/
  - Templates, images → assets/
Any file NOT in a subdirectory is misplaced.
```

**B4: Orphan check**
```
For each file in workflows/, references/, scripts/:
  Search SKILL.md for filename reference (link or Read instruction).
  If not found → orphaned file.
```

**B7: Progressive disclosure -- extraction check**
Count lines in each `##` section of SKILL.md. Flag procedures > 60 lines ("Extract to workflows/"), knowledge > 60 lines ("Extract to references/"). For skills with 2+ independent procedures, each should be in a separate `workflows/` file with SKILL.md as router.

**B8-B9: Content placement validation**
Workflows/ must contain procedural content (numbered steps, imperative). References/ must contain knowledge (tables, decision trees, advisory). Flag misplacements. Procedure signals: numbered steps, "Step N:", checklists. Knowledge signals: tables, "when X, prefer Y", pattern catalogs.

**B10: Specificity check**
Flag advisory wording in a fragile operation (destructive command, auth flow, compliance step) and exact step scripts for judgment work (review, design critique, audit), where outcome, constraints, reason, and verification work better. Reference material stays advisory.

**B11: Reference file Contents check**
Reference files over ~100 lines have a Contents list of `##` section anchors right after the title.

**B12: Progressive disclosure check**
SKILL.md must be an entry point, not full content. Flag inline procedures/references > 60 lines. Multi-procedure skills (2+ procedures): keep SKILL.md concise with routing table. Flag > 50% content overlap between SKILL.md and sub-files.

**B13: Related Knowledge section check**
Broad / cross-cutting knowledge skills should have a "## Related Knowledge" section listing siblings users may also want.

**B14: Pointer check**
Search for `rule \d`, `item \d`, `step \d` and `#\d` used to point into another file. The link target names the heading; the text names the rule.

**B15: Framework refs as extensions check**
Framework-specific content > 10 lines in SKILL.md must be extracted to `references/<framework-name>.md`. SKILL.md covers core technology only.

**B16: One-level references check**
Search each reference for links to siblings. A pointer is fine; flag a step that cannot be finished without reading the sibling, since an agent that reads only the head of a file misses it.

---

## Category C: Content Quality

| ID | Severity | Check | Fix |
|----|----------|-------|-----|
| C1 | WARNING | No filler phrases present | Remove: "It's important to", "Please note that", "Make sure to", "Keep in mind that", "Remember to", "You should", "It is recommended" |
| C2 | WARNING | Code examples use real patterns (not placeholder `foo/bar`) | Replace with actual project paths/commands |
| C3 | WARNING | Ordered procedure steps are numbered, not bulleted; judgment work is exempt (B10) | Convert bullet procedures to numbered steps |
| C4 | WARNING | Decision points use explicit if/then or options | Add "If X → do Y. If Z → do W." structure |
| C5 | WARNING | Commands that fail in non-obvious ways list the failure and the fix | Add the failure and its fix; skip causes the model already knows |
| C11 | WARNING | Code naming patterns use rule + examples, not `<Placeholder>` or `{Placeholder}` templates | Extract naming convention to `## Naming` section with rule + `e.g.,` examples. Use concrete names in code blocks. See best-practices.md "Code Pattern Notation". |
| C12 | WARNING | Emphasis words (caps, MUST, NEVER, ALWAYS, CRITICAL, IMPORTANT) appear only on a contract or safety boundary and name the failure they prevent | Rewrite at normal volume and add the reason |
| C6 | SUGGESTION | Tables used for structured data instead of paragraphs | Convert repeated key-value content to tables |
| C7 | SUGGESTION | Examples show real use cases, not abstract ones | Replace abstract examples with concrete codebase examples |
| C8 | SUGGESTION | Any `allowed-tools` grant matches the workflow's intended approval UX and trust boundary | Keep intentional grants; narrow accidental or unnecessarily broad pre-approvals |
| C9 | SUGGESTION | Sections follow logical order (Purpose → How → Validate) | Reorder sections |
| C10 | SUGGESTION | Material, non-inferable decision points explicitly request user input | Add a concise question only where choosing without the user would materially change scope, permissions, cost, or public behavior |
| C15 | SUGGESTION | Hard rules state a reason; defaults list their known exceptions | Write "Default X. Exception: Y, because Z." |
| C13 | WARNING | SKILL.md teaches patterns, not products. One or two de-facto standards named as examples is allowed; vendor enumeration (3+ competitors listed in decision trees, comparison tables, or "popular X" lists) belongs in references/. Decision trees must be structured primarily by **pattern or constraint**, not by product. | Move vendor enumeration and product-first decision trees to `references/<topic>-providers.md`. Keep SKILL.md structured by pattern/use-case. |
| C14 | WARNING | Skills comparing tools or vendors lead with a decision tree, not a feature comparison table | Replace feature comparison tables with a decision tree (If X → use Y. If Z → use W.) at the top of the comparison section |

### C: Detailed Checks

**C1: Filler phrase scan**
Search (case-insensitive) for: "it's important to", "please note that", "make sure to", "keep in mind", "remember to", "you should always", "it is recommended", "it's worth noting", "as mentioned", "note that", "be sure to".

**C3: Procedure format**
Sections titled "Workflow", "Steps", or "Procedure" must use numbered steps (`1.`, `2.`), not bullets.

**C5: Error handling check**
If SKILL.md has a `## Commands` or `## Run` section, each command with a non-obvious failure lists the error and the fix. N/A otherwise.

**C10: Decision point interaction check**
Scan procedures for decision points ("If A/B", "Choose between", "Depends on"). Routine, reversible choices should be inferred from context. Material choices that cannot be inferred must explicitly request user input.

**C11: Code naming pattern notation**
Search for `<Placeholder>` or `{Placeholder}` in naming conventions. Flag: use rule + examples format instead. Deduplicate naming conventions into `## Naming` section.

**C12: Emphasis check**
Search for MUST, NEVER, ALWAYS, CRITICAL, IMPORTANT in caps. Each hit needs an adjacent reason and a real boundary, or is rewritten at normal volume. Current models over-apply stacked emphasis. Placing the few hard constraints early is advice, not a check.

**C13: Technology agnosticity check (A+B criteria)**

**Criterion A (count):** In SKILL.md, naming a single de-facto standard as an example is allowed (Redis for in-memory cache, Kafka for streaming, S3 for object storage). Enumerating 3+ competing vendors inline (e.g., "Elasticsearch, OpenSearch, Meilisearch, Typesense, Algolia") is vendor lock-in — move to `references/`.

**Criterion B (structure):** Decision trees in SKILL.md must branch primarily on **patterns / use-cases / constraints**, not on products. "If you need full-text search on a relational DB → pgvector / tsvector path" is fine. "Provider Selection: choose between AWS S3, GCS, Azure Blob, Cloudflare R2, Backblaze B2..." as the first axis is not — invert to pattern-first, list providers in `references/`.

Flag when either criterion is violated. Allowed patterns:
- Redirect ("For Redis data structures, see `references/redis-patterns.md`") — OK.
- Single standard as example ("e.g., Kafka") — OK.
- Comparison table of 3+ products in SKILL.md — move to references/.
- Decision tree with product names as the first branching axis — restructure by pattern.

**C14: Decision tree presence check**
If SKILL.md compares tools/vendors, a decision tree must precede or replace feature comparison tables. Format: "If X, use Y. If Z, use W." Tables can follow as supplementary detail.

---

## Category D: Anti-Patterns

| ID | Severity | Check | Fix |
|----|----------|-------|-----|
| D1 | WARNING | No TODO/FIXME/HACK markers in content | Resolve or remove markers |
| D2 | WARNING | No time-sensitive information (dates, versions that will go stale) | Remove or make evergreen |
| D3 | WARNING | No duplicate content between SKILL.md and sub-files | Remove duplication — keep in one place only |
| D4 | WARNING | Not just a wrapper around a single command | Add value: error handling, validation, context. Or delete the skill. |
| D7 | WARNING | No auxiliary files: README.md, CHANGELOG.md, INSTALLATION_GUIDE.md, QUICK_REFERENCE.md | Delete — all documentation goes in SKILL.md or references/. Skills are for agents, not humans. |
| D8 | WARNING | No dated scaffolding written for older models (see D8 below); each unconditional rule names its reason | Delete the pattern, or rewrite it as a stated outcome with its reason |
| D9 | SUGGESTION | A rule that patches one model's behavior says so, so a model change can re-test it; skills are re-audited against D8 when the target model changes | Name the model and the failure in the change description, and re-run D8 at each model change |
| D5 | SUGGESTION | No excessive markdown formatting (triple-nested lists, etc.) | Simplify to max 2 levels of nesting |
| D6 | SUGGESTION | No commented-out sections or dead content | Remove dead content |

### D: Detailed Checks

**D1: Marker scan** -- search for: TODO, FIXME, HACK, XXX, TEMP, WIP

**D2: Stale content scan**
```
Search for: year patterns (202\d), "latest version", "currently", "as of", specific calendar dates.
Evaluate whether the content will go stale. Volatile data (dates, fines, enforcement trends) belongs in references/, not core SKILL.md.
```

**D8: Dated-pattern scan**
Flag each of these unless it names the failure it prevents on the target model:
- Boosters and pressure: "be thorough", "do not be lazy", stacks of caps, "try to" or "if possible" on a real requirement, trait claims ("you tend to over-X"), "be extra careful" with no named risk.
- Reasoning scaffolds: "think step by step", scratchpad or brainstorm tags, quote-first extraction scaffolds, ROLE → CONTEXT → RULES → EXAMPLES boilerplate. Current models reason natively.
- Workarounds for a named model version, and unconditional prohibitions in runs of three or more with no reason.
- Generic "double-check your work" lines; step scripts for judgment work (see B10).
A rule's reason is context: keep it. A line you cannot tie to a failure on the target model is suspect; flag it with low confidence rather than delete on sight.

**D3: Duplication check**
```
For each sub-file (workflows/, references/):
  Compare section headers with SKILL.md sections.
  Flag sections with same header or > 50% content overlap.
```

**D7: Auxiliary file check**
```
Glob skill directory for:
  README.md, CHANGELOG.md, INSTALLATION_GUIDE.md, QUICK_REFERENCE.md,
  CONTRIBUTING.md, SETUP.md, any *.txt files
If found → flag: "Auxiliary file not allowed in skill directory"
Fix: Delete the file. Move any useful content to SKILL.md or references/.
Skills are consumed by agents, not humans — no need for human-oriented docs.
```

**D4: Thin wrapper check**
```
If SKILL.md has < 30 lines of actual content (excluding frontmatter, headers, blank lines):
  AND the content is essentially "run this command":
  Flag as thin wrapper — either add value or reconsider.
```

---

## Category E: Deployment

| ID | Severity | Check | Fix |
|----|----------|-------|-----|
| E1 | CRITICAL | Kit only: the skill is exposed by every plugin package | Verify `skills/<name>/SKILL.md` exists, Claude's root skill discovery can include it, and `.codex-plugin/plugin.json` exposes `./skills/`. |

### E: Detailed Checks

**E1: Package exposure check**
```
Check that skills/<skill-name>/SKILL.md exists.
Check that the Claude plugin uses root skills/ discovery or declares that directory.
Check that .codex-plugin/plugin.json exposes ./skills/.
If any check fails, the installed plugin cannot load the skill consistently.
```

---

## Behavior check for a change

The checks above read files; they cannot show whether a change alters what agents do. A change to a skill or rule that loads into every task of its kind (code practice, review, a profile default) is accepted after a paired run on real tasks:

- **Arms:** the same tasks on the same model, effort, and settings without the skill, with the current version, and with the changed version; run all arms in the same week.
- **Tasks:** 20 to 30 from real use (logs or past sessions), plus the hardest known failures; at least one the change should improve and one it could break. Fewer than that cannot separate a change from noise. Run full-length tasks: a limit may only take effect late in a long run.
- **Runs:** repeat the unchanged version a few times to measure its variance; a difference smaller than that is no result.
- **Cost:** add up every call, sub-agents and retries included, and divide by completed tasks, not attempts.
- **One finding at a time:** a fix that adds text and one that cuts it are each measured alone, so a regression points to its cause.
- **Removals:** to test removing a rule, add a task that reproduces the failure the rule guarded against; a task set the agent nearly always passes cannot show the removal is safe.
- **Scorer:** one that runs code where the output is code (hidden tests, injected bugs the new tests must catch), not a reading of the transcript.
- **Gains:** before quoting one, change something the eval holds fixed (the data or the grader) and read the transcripts to see how the score was reached.

Report the numbers with the change. A change can raise one score and lower another: a rule that made agents add tests wherever logic needed one also made each test catch fewer injected bugs. Keep the tasks as files only when an executable harness runs them; otherwise list tasks and results in the change description.

---

**Report format**: [Generate Report in verify.md](../workflows/verify.md#step-5-generate-report). Single source of truth — do not duplicate here.
