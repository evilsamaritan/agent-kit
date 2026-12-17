# Changelog

## 5.0.0

Agents write most of the code they review, so the checks for typical agent failures run by default instead of waiting for suspicion: a name from a dependency that does not exist as used, plausible logic that is wrong at a limit, a test that cannot fail, a claim the change does not keep, leftover scaffolding. Code work is split into three skills with one owner each, and every skill was audited against Anthropic's prompt-audit and harness-audit guidance.

### Breaking

- Kimi Code support is removed: no Kimi target, manifest, overlay or runtime reference. Drop `kimi` from `runtimes` in `.agent-kit/agents.json` and delete old `.kimi-code/agents/` files by hand; the materializer no longer manages them.
- Profile compositions changed; regenerate project agents. `developer` adds `refactoring`; `reviewer` requires `review`; `tester` requires `development`; `devops` adds `development`. A profile body names a skill outside its default composition only "when it is in your composition".
- Generated descriptions no longer tell the host to use the agent proactively; they say to prefer it to a generic subagent when delegating work in its area.
- `development/references/refactoring.md` is now `moves.md`, the one owner of moves and temporary bridges.
- `council` no longer declares `allowed-tools`; its HTML report is rendered by `skills/council/scripts/render-report.mjs` instead of being filled in by the model.

### New skills and rules

- New `review` skill: checks the final code for defects, regressions and gaps in failure coverage. The reviewer profile includes it by default.
  - Four risk-check rows run on every change that contains their trigger: a call, option or configuration key from a dependency is compared with its declaration in the installed version; a changed condition or calculation is tried below, at and above each limit; temporary or unfinished code is searched for; a changed test must reject a named wrong result.
  - The workflow orders checks by what a defect would cost, reports new logic that no assertion would catch, and checks each claim the change makes. A marked limit or recorded decision is not a finding until its trigger is met.
- New `refactoring` skill: diagnoses design problems, compares transformations and verifies behavior. It can run independently or before final review. Smells start with the cues an author can see in a diff; alternatives show worked choices where the simpler shape wins.
- `development` shares readability checks with structural reviewers, and the developer applies them before handoff even when the refactoring step is skipped. New references `state-and-effects` and `readability`. The change workflow asks for a test for new logic that names the wrong result it rejects, watches each new or changed test fail once, and reports what was not built on purpose. Before adding a factory, registry, strategy, observer or wrapper, the developer tries the simpler shape in refactoring's alternatives.
- Owner skills gain the concrete rules review points to:
  - `observability`: a failure is logged once, where it is handled; an expected outcome is not ERROR.
  - `testing`: choose the test double by what the test asserts; assertions such as `toBeDefined()` accept wrong results.
  - `reliability`: rules and an example for a fallback in code.
  - `javascript`: casts and suppressions that silence the type checker; mutating what the caller passed.
  - `i18n`: formatting with the runtime's defaults, keys built at runtime, sorting display text by code point.
  - `frontend`: per-user client state ends with the session. `react`: render output that differs between server and client.
  - `database`: writes that hold an invariant together share one transaction; row locks in one order. The review protocol reports a missing index, transaction or bound only when its condition holds.
  - `security`: XML parsers in the input-control tree.
  - `skill-creator`: a paired run before adopting a change to a skill that loads into every task of its kind.
- `architecture` and `agent-orchestrator` connect the design decision, implementation and independent review.
- `development` gains a rule for code comments (default none; only facts code and types cannot carry), and `review` treats a violation of development's core rules in added or modified code as a finding.

### Audit

Every skill, profile, script and repository file was audited (about 230 findings) and fixed slice by slice; the full diff was then checked for lost rules and broken examples.

- One owner per rule: a test that must fail when the code breaks lives in `testing`; marking a kept limit lives in `development`'s proportion reference; UI performance causes and fixes live in `frontend`, thresholds and measurement in `performance/references/web-vitals.md`; View Transitions CSS in `css`, the JS API in `web`; the one-writer rule in `frontend` for UI state. Others point to the owner by a link to a heading, never by a rule number.
- Routing: `council` sends code review to `review`; descriptions of `development`, `refactoring`, `review`, `testing`, `init`, `agent-creator`, `web`, `html`, `accessibility`, `backend`, `reliability`, `ci-cd` and `release-engineering` carry their tie-breaks; `init` reaches `payments`, `realtime`, `search`, `i18n`, `file-storage`, `networking`, `seo`, `feature-sliced-design` and `obsidian`, and names the deliberate gaps (infrastructure as code, git workflow, LLM applications).
- `skill-creator`: no rule asks for emphasis words; new checks for dated prompt patterns, pointers by item number, a Contents list in long references, and a re-audit when the target model changes (53 checks). A behavior check before adopting a skill change uses 20–30 real tasks and measures run-to-run variance.
- `agent-orchestrator`: a small change in one owner area is done in the main thread; an independent check is added by risk, not to every change. `agent-creator` states what preloading a skill costs and says not to add a second instance of a profile only to change model or effort.
- Corrected guidance: Kotlin `advanceTimeBy` tests need `runCurrent()`; Rust adds `.context()` at layer boundaries; the Redis lock uses milliseconds throughout; Kafka partitions are sized from measured per-partition throughput; GraphQL list nullability follows the source of the list; rate limiting runs coarse before authentication and per identity after it; `file-storage` allows a CDN in front of a private bucket for public assets; PodDisruptionBudgets apply from two replicas, with topology spread for replicas; example manifests and compose files follow their own security rules; a weak `toBeDefined()` template assertion is replaced.
- Volatile versions, dates and product status moved out of `SKILL.md` files into dated "Volatile facts" sections, or are marked unverified; nothing was rewritten from memory.
- Textbook material a capable model already knows was cut: the skills are about 1,300 lines shorter net while gaining the rules above. Decision rules, defaults with exceptions, gotchas and worked examples stay.

### Fixed

- Materializer: generated files with CRLF line endings are still recognized; a dangling symlink in an agents folder no longer aborts the run; malformed entries get a validation error instead of a crash; a passing `--check` no longer fails on a missing version header; `--prune` refuses to run with `--config`. New tests cover these, `--agent`, `--brief` and distinct descriptions.
- `validate-repository.sh` checks `#anchor` targets, skill names in routing text and the `CLAUDE.md` symlink, and warns about references over about 100 lines without a Contents list.
- `docs/decisions/` is tracked: ADR 0001 (portable generated targets) is brought up to date, and ADR 0002 records the code-practice ownership decision and the standing owner decisions.


## 4.0.0

The first stable 4.0 release: everything from rc.1 to rc.9, plus fixes to the organization rule after an independent review. Upgrading from 3.x: [Upgrading to 4.0](#upgrading-to-40); the release-candidate entries below list each change.

What 4.0 is:

- **Profiles, not a bundled team.** Nine profession profiles (architect, developer, devops, sre, tester, designer, reviewer, researcher, writer) and an exact skill composition per project agent in `.agent-kit/agents.json`. `materialize-agents.mjs` writes native Claude Code, Codex, and Kimi Code agents, with `--dry-run`, `--check`, and composition fingerprints.
- **One skill source for three hosts.** The Claude Code, Codex, and Kimi Code manifests expose the same `skills/` directory.
- **One owner for code practice.** `development` covers how code is written in any stack — variant families, single writers, explicit dependencies, async lifetime, errors, and where code lives — with gates the agent passes while it works. `architecture` covers boundaries between modules and systems; zone and language skills point to `development` instead of restating it.
- **A reviewed catalog.** Every skill was reviewed finding by finding. New skills: `python`, `grill-me`, `diagrams`, `gamedev`, `mobile`. A security review is the `reviewer` profile with the `security` skill.

### Changed since rc.9

Structure is decided by meaning only, never by counts or formatting.

- `development` has one condition for giving a role its own file: the role has its own reason to change or its own dependencies. Rule 7, the gates, the `developer` profile, `organize`, and `refactoring.md` point to it. Line, declaration, file, and consumer counts are gone from the rules; a grown file, a crowded folder, or a section banner only prompts the tests.
- Shared code stays with the concept whose knowledge it is, or becomes a concept of its own when it is a general mechanism, however many use it. Where layering forbids importing a sibling (as in feature-sliced design), knowledge two siblings need moves to the layer named for it when the second one needs it.
- The container check asks only about violations, so a sound container answers "no" throughout.
- How far a change restructures: new declarations go to their home, a declaration the change extends moves when it sits at the wrong concept, an edit inside an existing declaration does not reorganize its container, and reorganizing a whole file or folder is a change of its own. G4, the proportion guide, and the developer's completion criteria follow these bounds; older failures of the container are findings.
- `organize` orders slices by dependency: groups that depend on nothing still waiting to move go first.
- The placement decision tree follows the shared-code rule.
- `vue`: grouping by feature inside Nuxt's reserved directories respects each directory's discovery rules; nested plugins and middleware are not registered automatically. Nested shared code needs discovery configured for both the app and server contexts.
- `go`: packages are named for what they provide; a layered `handler/service/repository` layout is a recorded project choice, not the default.

## 4.0.0-rc.9

Where code lives becomes part of `development`: a core rule plus gates the agent passes while it works. Disorder comes from answering an easy question — which file is open, who uses this, what kind of syntax it is — instead of "which concept is this about"; the rule and the gates put that question back into every change.

### Added

- `development` core rule 7: every folder and file holds one concept, and every declaration lives with the concept it describes. Five tests: the folder phrase, a file description without "and", the declaration at its concept, one home per concept, roles as files once they outgrow a declaration or two.
- Gates G1–G4: a placement table before writing; a container check after each portion, restructuring first when a new concept or role appears; container evidence in the report; reviewers check the folders and files a diff wrote into, and a violation in added or modified code is a blocker. The agent gathers the evidence from the code with the stack's own means; there is no detector script.
- `references/organization.md`: the approach (five wrong placement questions and the one that holds), the tests, concept-first layout, roles as files, size signals, shared code, entry points, the container check, a smell catalog, examples from web, backend, mobile, game, library, data-pipeline, and CLI code.
- `references/names.md`: a name says the concept, its role among siblings, and its family; markers for error codes, events, commands, settings.
- `references/refactoring.md`: refactoring as a step inside a change — when, its bounds, the moves (verbatim moves, temporary re-exports, the Mikado method, one group per commit), porting.
- `workflows/organize.md` (`organize` route): audit a tree through inventory, concept map, findings, target tree, move table, and behavior-preserving slices.
- A third decision tree in `development`: where a new declaration goes.

### Changed

- `development` reorganized under its own rule, one word per file. References: `variation`, `units`, `collaboration` (was `patterns`), `organization`, `names`, `proportion` (was `change-integration`, without the refactoring part), `refactoring`, `principles`, `checks` (was `structural-checks`). `code-design.md` became `units.md`; its conditionals table moved to `variation.md` and names to `names.md`; the god-function contrast pair moved from `variation.md` to `units.md`. Workflows: `change`, `critique`, `trace` (was `extension-trace`), `organize`.
- `SKILL.md` Core practice has one subsection per reference, in the reference order; anti-patterns are grouped the same way.
- `units.md`: one form per kind of unit (data, transformation, owner, family member, assembly), recorded by the project; mixed forms are a finding.
- `developer`, `reviewer`, and `architect` profiles and the `implementer` and `reviewer` role-templates carry the gates in their own words.
- `vue` recommends a feature-first layout; Nuxt's reserved directories stay, grouped by feature inside.
- `architecture` module design: file count is weak evidence for a module boundary, while files and folders inside a module still follow `development`.

### Upgrade

- Regenerate project agents built from `developer`, `reviewer`, or `architect`; `materialize-agents.mjs --dry-run` reports the body change.
- `/development extension-trace` is now `/development trace`.
- Project skills that link into `development/references/` need the new file names.

## 4.0.0-rc.8

### Removed

- `playground`, including its HTML shell, templates, assets, and contract checks. Other skills no longer route work to it; their responsibilities are unchanged. Diagram authoring stays in `diagrams`.
- The materializer hint to rename `visualization` to `playground`.

### Upgrade

Drop `playground` or its former name `visualization` from project skill lists in `.agent-kit/agents.json`, then regenerate native targets. No replacement skill is required.

## 4.0.0-rc.7

Closes the gaps a project with hand-written, workflow-driven agents hit when migrating to `agents.json`.

### Added

- `researcher` profile: measurements, prototypes, and investigations that write only to a scratch directory, never the repository. Evidence discipline is in the body: every number with its command and verbatim output, at least three runs with their spread, negative results reported. Roles implementer and writer; default skills `performance` and `development` (`performance` required); effort high, access full. The language skill comes from the project.
- `instructions` on an `agents.json` entry: project-specific rules (gates, forbidden paths, report language and structure, documents to read first, a review stance) rendered after the profession body as `## Project instructions` in every runtime target and in `--brief`. A string or an array of strings. Part of the composition fingerprint; `--dry-run` reports `project instructions changed`. Project skills remain the home for shared or long knowledge; `project-config.md` says which text goes where.
- `delegation_hint` (top level and per agent): `false` keeps the description exactly as written and omits Kimi's default `whenToUse`, for projects that route delegation through their own workflow or hooks. Omitted means the rc.6 behavior.

### Changed

- `reviewer` profile states its stance, severity scale, and verdict words once as defaults a project assignment or `instructions` may replace; an adversarial stance or a blocker / high / medium / low scale no longer contradicts the persona. The default stance and scale are unchanged; `--dry-run` reports the body change.
- Claude `tools` and `disallowedTools` entries must be tool names or `mcp__<server>` patterns. A specifier such as `Bash(git commit:*)` or `Edit(docs/**)` is now a validation error: Claude Code documents that a `disallowedTools` specifier still removes the whole tool, and earlier materializer versions silently dropped `Bash` from `tools` while writing the pattern. Command and path rules belong in `permissions` of the project's Claude settings.
- Fingerprints of agents without the new fields are unchanged, so an upgrade rewrites a target only when its description, body, or composition changed.

### Not validated on purpose

- `effort` is not checked against the model: the levels a model supports are host knowledge that changes with releases, and Claude Code falls back to the highest level the active model supports at or below the one set. `haiku` with `xhigh` passes validation and runs at what the host allows.

### Upgrade

- Any `claude.disallowedTools` or `claude.tools` entry with a parenthesized specifier fails validation; replace it with the tool name and move the rule to Claude settings `permissions`.
- Reviewer agents regenerate with the reworded body. Run `materialize-agents.mjs --dry-run`, then regenerate.

## 4.0.0-rc.6

### Changed

- Generated agents compete with the host's generic subagents out of the box. Claude Code and Codex descriptions end with when to prefer the project agent (its profession and selected skills) over a generic subagent, including for a narrower task inside its area; Kimi Code agents get a default `whenToUse` that says to use them instead of the built-in `coder` or `explore`. A project `kimi.whenToUse` still wins. Regenerate targets; `--dry-run` reports the description change.

## 4.0.0-rc.5

### Changed

- Kimi Code agents start from Kimi's own `${base_prompt}` (operating and safety rules, AGENTS.md as reference data, the skill index, the working directory), then the profession body, the selected skills, and the handoff. Raw `${agents_md}` and `${skills}` sections are gone, so delegated Kimi agents keep the host's rules and the AGENTS.md framing. Regenerate Kimi targets; `--dry-run` reports a format-only change.
- `agent-orchestrator`: a project agent's description is its default responsibility, and an assignment narrows it (owned files, forbidden areas, the settled design to implement). Prefer configured agents with narrowed assignments over bare generic subagents, which carry none of the composed profession and skills; propose a new agent when a different split recurs.

## 4.0.0-rc.4

A full review of every skill, verified finding by finding, and the fixes it called for. Per-skill notes stay in the skills; this entry summarizes.

### Added

- `python` skill: version-first workflow, typing and data models, asyncio with structured concurrency, packaging decisions, variant families in Python.
- `grill-me` skill: a round-based interview that settles a plan's decisions with the user before work starts (idea from grill-me by Matt Pocock, MIT; written for Agent Kit).
- Missing depth as references inside existing skills: `auth` authorization and credential storage, `accessibility` native platforms, `reliability` recovery (RPO, RTO, restore drills), `file-storage` serving untrusted files, `payments` store billing and regulatory rails, `api-design` RPC patterns, `security` OWASP Top 10, `react` Next.js, `i18n` library and runtime references, `javascript` build tooling, `zig` build system and version notes, `go` version notes.

### Changed

- Code and configuration examples updated for current stable releases, including Zig, TypeScript, Go tooling, Vite, Biome, ESLint, Vitest, Kotlin, Rust, Kubernetes, CI providers, payment provider APIs, and OpenTelemetry.
- Unsafe examples fixed: authorization in server code, WebSocket authentication, row-level security, presigned uploads, container users, pod security, security headers.
- Contradictions with `development` removed across skills: silent defaults, catch-all error handling, second writers, consumer-side branching on variant types.
- One owner per topic, with the others pointing to it: retry policy (`reliability`), idempotency (`message-queues`), webhooks and cursors (`api-design`), Cache-Control policy (`caching`), header mechanics (`web`), probes and shutdown (`backend` code, `reliability` policy), migrations (`database`), supply chain and SAST/DAST (`security`), fuzzing (`testing`), Core Web Vitals (`performance`), outbox, saga, and CQRS (`architecture`), changelog production (`release-engineering`).
- Volatile facts (versions, support tables, release status) moved from SKILL.md into references; language skills start by determining the project's version.
- `frontend` covers UI structure, state ownership, rendering strategy, and UI verification; build tooling moved to `javascript`.
- `council` is host-neutral; `seo`, `payments`, and `zig` were reworked; descriptions sharpened across the catalog; references that only repeated SKILL.md were cut.
- Project recipes live in one place (`agent-creator`); `init` points to them.
- AGENTS.md: explicit list of meta skills, classes and section skeletons kept once in `skill-creator`, portable frontmatter fields separated from host extensions, profile overlays optional.
- Codex manifest `defaultPrompt` is a list of prompts.
- `materialize-agents.mjs`: `--agent` and `--brief` resolve skills only for the selected agent; `--brief` takes `--runtime` so a fallback brief resolves project skills the way the receiving host does.
- `tester` loads `development` for all test code, not only shared test mechanisms.

### Removed

- `hook-creator` and `update-config` (Claude Code only; Claude Code ships its own settings skill).
- The `security` profile: use `reviewer` with the `security` skill.
- `testing/references/multi-pass-review.md`, the playground maintainer gallery and its D2 renderer, superseded `frontend`, `docker`, and `init` references, and empty Codex profile overlays.
- Validator checks that guarded retired names and mandatory empty overlays.

### Upgrade

Agents built from the `security` profile fail validation: switch them to `profile: reviewer` with `security` in `skills` (agent-creator's migration instruction does this). Agents listing `hook-creator` or `update-config` must drop them. Run `materialize-agents.mjs --dry-run`, then regenerate.

## 4.0.0-rc.3

Code practice has one owner, and profiles carry the skills they cannot work without.

### Added

- `development` skill: how code is written in any stack — core rules for variant families, single writers, explicit dependencies, async lifetime, and errors; open versus closed families; placement versus mechanism; change integration; extension trace and structural checks. SOLID, DRY, KISS/YAGNI, composition, code-level patterns, and the diff critique moved here from `architecture`.
- Profile field `requires`: skills always added to every project composition. `developer` and `reviewer` require `development`, `architect` requires `architecture`, `tester` requires `testing`.
- Repository validation rejects principle vocabulary outside `development`.

### Changed

- `architecture` covers systems and modules: boundaries, data ownership, contracts between modules, styles, integration patterns (repository, saga, outbox), ADRs, and views. `/agent-kit:architecture critique` routes to the `development` critique workflow.
- `frontend`, `backend`, `mobile`, and `gamedev` keep their zones and point to `development` for code practice; `frontend` and `backend` gained a section on verifying a change in their environment. `gamedev` is engine- and language-neutral.
- Language skills show both shapes of a variant family: closed sets with exhaustive dispatch, open families with per-member behavior. The Rust architecture reference became `design-idioms.md`.
- `developer` and `reviewer` profiles are shorter: behavior, skills, collaboration. A violated core rule of `development` in added or modified code is a review blocker; pre-existing violations are notes.
- Role templates carry behavior only; craft rules come from the knowledge skills.
- `agent-orchestrator`: one reviewed exemplar before several writers extend the same family; assignments point to skills and the exemplar; verification by an agent other than the author, stated as facts.

### Removed

- The portability layer from rc.2: the `--portable` flag, leak checks and "not portable" reports, two-machine tests, and commit-or-ignore guidance. Targets still name skills by host identifier; whether a project commits them is its own choice.
- Migration scripts (`migrate-project.mjs`, `project-migrations.mjs`, legacy defaults). Migration is an `agent-creator` instruction: rewrite `agents.json`, regenerate, prune.
- Unused maintenance scripts `link-claude-md.sh` and `validate-codex-agent.mjs`.

### Upgrade

`--dry-run` shows `development` added to `developer` and `reviewer` agents; no `agents.json` edit is needed. Developer agents that listed `architecture` only for code practice can drop it. Scripts that still pass `--portable` must drop it: the flag is now rejected.

## 4.0.0-rc.2

Generated agents are portable and correct to commit.

### Changed

- Targets name library skills by host identifier (`agent-kit:<skill>` for Claude and Codex, the bare name for Kimi) and project skills by catalog name or project-relative path. No target contains an absolute path, home directory, user name, or kit version; two machines render byte-identical files.
- Claude `skills:` preloads library skills by qualified id instead of a bare name another plugin could match.
- Codex targets no longer write `[[skills.config]]`; role files keep only disabling entries, so the old entries had no effect.
- `agent-kit-metadata` records a fingerprint of the resolved composition instead of the kit version and raw inputs; a kit upgrade rewrites a target only when its content changes.
- `--check` passes exactly when regeneration would write nothing and reports non-portable content. `--check --portable` is deprecated and has no effect.
- Docs state that committing or ignoring generated targets is the project's choice; Agent Kit writes no ignore entries.
- Kimi renderer also rejects the 0.29.0 template variables `skills_section`, `windows_notes`, `role_additional`, and `additional_dirs_section` in profile text.

## 4.0.0-rc.1

Release candidate. Upgrade notes: [Upgrading to 4.0](#upgrading-to-40).

### Breaking

- Removed the bundled Claude plugin agents; project agents are generated from `.agent-kit/agents.json`.
- Replaced the `frontend` and `backend` profiles with `developer`; `migrate-project.mjs` converts project entries (removed in rc.3; ask agent-creator to migrate).
- Renamed the `visualization` skill to `playground`; `migrate-project.mjs` rewrites explicit skill lists (removed in rc.3; ask agent-creator to migrate).
- Profiles no longer pin models; generated agents inherit the host model unless the project pins one.

### Added

- Kimi Code support: `.kimi-plugin/plugin.json` and opt-in `.kimi-code/agents` targets.
- `developer` profile and responsibility-based recipes, including game and mobile.
- `diagrams`, `gamedev`, and `mobile` knowledge skills.
- `playground` forms and templates, a standalone page composition, host theme bridge, compiled-SVG figures, and a reproducible D2 gallery.
- Runtime format modules, provenance metadata in generated targets, `--dry-run` semantic diff, `--check --portable`, `--check --agent`, and `--brief`.
- Repository validation for unit tests, Kimi and manifest packaging, D2 examples, gallery drift, relative links, and instruction-file names.

### Changed

- Settings resolve in one order; a project's `access: read-only` now replaces write-capable library tools.
- Profession profiles separate durable duties from domain recipes; reviewers block only on evidence.
- Orchestrator runtime guidance split per host, including Workflow opt-in and Kimi swarm limits.
- Skill descriptions shortened to fit host listing budgets.

## Upgrading to 4.0

Agent Kit 4.0 ships profiles and skills, not a ready-made team. Project agents are generated from `.agent-kit/agents.json` for the runtimes a project uses: Claude Code, Codex, and Kimi Code.

| Change | What breaks | What to do |
|---|---|---|
| Bundled Claude agents removed | `agent-kit:architect`, `agent-kit:reviewer`, and the other plugin agents no longer exist | Create project agents with `agent-creator` or `init`; until then the orchestrator uses a generic subagent with the profile brief |
| `frontend` and `backend` profiles replaced by `developer` | `agents.json` entries with those profiles fail validation | Ask `agent-creator` to migrate the project, or set `profile: developer` and add the zone skills by hand |
| `visualization` / `playground` skill removed (rc.8) | explicit skill lists naming either fail validation | Drop them from `agents.json` and regenerate targets |
| Profiles pin no model | agents that relied on library defaults now inherit the host model | Review the `--dry-run` diff; pin `claude.model` or `codex.model` where a specific model matters |
| Portable generated targets (rc.2) | rc.1 targets with absolute plugin-cache paths fail `--check` | Regenerate once |
| `security` profile removed (rc.4) | agents with `profile: security` fail validation | Use `profile: reviewer` with the `security` skill |
| `hook-creator`, `update-config` removed (rc.4) | explicit skill lists naming them fail validation | Drop them; Claude Code's built-in settings skill covers hooks and settings |
| Code practice moved to `development` (rc.3) | links into `architecture` references for principles, variation, patterns, or critique | Use `development`; profiles that need it carry it through `requires` |
| `development` files renamed (rc.9) | links to `code-design.md`, `change-integration.md`, `patterns.md`, `structural-checks.md`; `/development extension-trace` | Use `units.md`, `proportion.md` and `refactoring.md`, `collaboration.md`, `checks.md`; `/development trace` |

From the project root, with `<agent-kit>` the installed library (Claude Code `~/.claude/plugins/cache/agent-kit/agent-kit/<version>/`, Codex `~/.codex/plugins/cache/agent-kit/agent-kit/<version>/`, Kimi Code `$KIMI_CODE_HOME/plugins/managed/<id>/`):

Ask `agent-creator` to migrate the project (its configure-project workflow: rewrite `.agent-kit/agents.json`, then regenerate), or edit the file by hand, then:

```bash
node <agent-kit>/skills/agent-creator/scripts/materialize-agents.mjs --project-root . --dry-run
node <agent-kit>/skills/agent-creator/scripts/materialize-agents.mjs --project-root . --prune
node <agent-kit>/skills/agent-creator/scripts/materialize-agents.mjs --project-root . --check
```

`--dry-run` lists per agent and runtime what changes: behavior, settings, skills, skill sources. User-owned agent files are never overwritten. Claude Code picks up a `.claude/agents/` directory created during a session after a restart. Whether generated targets are committed is the project's choice.

Known limitations, documented rather than verified in a live session: Claude skill-id resolution was read from the 2.1.288 build; Kimi custom agents load only on the v2 engine in 0.29.0 and have no model or effort fields; whether a Codex client applies a named custom agent's configuration depends on the client; engine and OS specifics in `gamedev` and `mobile` references are marked for verification; Mermaid, PlantUML, and Graphviz examples are syntax-reviewed only.

## 3.4.1

Earlier history is in the git log.
