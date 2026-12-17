# agent-kit v5.0.0

## Purpose

Reusable profession profiles, skills, and helpers — domain expertise packaged as context, not a custom agent runtime.

## Concept

Profession **profiles** are the stable base entity. A project agent is assembled from a profile plus an exact set of skills, then materialized into the current harness's native format.

- **Role-templates** — behavioral primitives ("how to think, how to structure work") in `skills/agent-creator/templates/*.md`: `architect`, `implementer`, `reviewer`, `operator`, `writer`. They are not runtime skills; `agent-creator` writes profile bodies from them.
- **Knowledge skills** — domain expertise, vendor-neutral (`database`, `caching`) or technology-specific (`react`, `rust`). Discovered by compatible runtimes or preloaded into Claude Code agents via `skills:` frontmatter.
- **Code practice** — `development` owns how code is written in any stack (ownership, variant families, dependencies, async lifetime, errors, names, where code lives); `refactoring` owns smell diagnosis and behavior-preserving restructuring; `review` owns defect review of a change; `architecture` owns boundaries between modules and systems. Zone skills (`frontend`, `backend`, `mobile`, `gamedev`, …) own their environment and point to `development` instead of restating it; language skills show how a language expresses it.

**Meta skills** — create and manage the rest: `agent-creator`, `agent-orchestrator`, `skill-creator`, `init`. Everything else is knowledge. `skills/` is flat: no subdirectories, no `category:` field.

**Base profession profiles:** `architect`, `developer`, `devops`, `sre`, `tester`, `designer`, `reviewer`, `researcher`, `writer`. A security review is the `reviewer` profile composed with the `security` skill.

## Rules

- Edit shared skills in `skills/`; the repository ships no project-local `.claude/` or `.agents/` configuration, and those directories are not package sources.
- Edit reusable professions in `profiles/<name>/`, never in `.claude/agents/` or `.codex/agents/`: those are generated targets and are overwritten.
- Run `scripts/generate-profiles.mjs` after touching a profile; `--check` fails when generated files drift.
- In consuming projects, edit `.agent-kit/agents.json` and run `skills/agent-creator/scripts/materialize-agents.mjs`; never copy profile or skill sources.
- One skill is one domain, with one owner per piece of knowledge. Code practice lives in `development`; the validator rejects principle vocabulary (SOLID, DRY, YAGNI, …) in other skills and profiles.
- One shared skill source: the Claude Code and Codex manifests both expose `skills/`. Never copy a runtime-specific variant of a skill.
- Packaging is runtime-specific: Claude metadata and the shared marketplace catalog live in `.claude-plugin/`, Codex metadata in `.codex-plugin/`.
- No instruction-file names inside the package: never name a skill, reference, or profile file `CLAUDE.md` or `AGENTS.md` (any case); hosts load those as directory instructions. `CLAUDE.md` at the repository root is a symlink to this file; edit `AGENTS.md`.
- Do not add `Co-Authored-By` to commit messages.
- Version on every meaningful commit: `node scripts/bump-version.mjs <semver>` updates the header of this file and the three manifests (`.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.codex-plugin/plugin.json`). Semver: patch for fixes, minor for new features or skills, major for breaking changes.
- A rule names its default, its known exception, and the failure it prevents. Reserve capitals and "never" for a hard boundary stated with its reason (`skill-creator` best-practices, Instruction Tone).

## Skill standard

`skill-creator` owns the standard: frontmatter fields, description writing, size targets, classes and section skeletons, the checklist. Read `skills/skill-creator/SKILL.md` and `references/best-practices.md` before authoring or changing a skill. Maintainer-level points:

- `SKILL.md` routes; `references/` and `workflows/` hold depth, loaded on demand. Do not duplicate content between them.
- `description` is the portable trigger and must work alone on every host. Claude-only fields (`when_to_use`, `allowed-tools`, `context`, `paths`, …) are optional extensions.
- Teach the pattern, not a product; framework-specific content goes in a separate, explicitly named reference.
- Volatile content (dates, prices, enforcement trends) belongs in references, not in `SKILL.md`.
- Use `scripts/` for checks that can be exact.
- Evaluation cases are kept only when an executable regression harness consumes them; otherwise they are unmaintained context.

## Role-template standard

Role-templates are plain markdown (no frontmatter, no directory), editorial guidance for writing profile bodies. They are not a build input: the generator never expands one, and editing one changes no existing profile. A profile's core `role:` names the templates it was written from, and the generator checks that each has one exact `## Role — <role>` section. A template is domain-agnostic (never names a technology), describes behavior only, stays under about 100 lines, and composes with other roles (a profile declares 1–3). Sections: Mental model, Operating modes, Hard rules, Output format, Anti-patterns.

## Profiles and project agents

A profile is `profiles/<name>/PROFILE.md` (runtime-neutral core and body) plus an optional overlay per runtime (`claude.yaml`, `codex.yaml`), created only when it sets something. `scripts/generate-profiles.mjs` writes the profile catalog and the orchestrator's profile references; it never registers runtime agents. One module per runtime in `scripts/profile-runtimes/` owns fields, resolution, target path, and rendering; adding a harness means adding a module to its registry. Generated targets are never edited by hand.

Profile fields, overlays, resolution order, model selection, delegation hint, project composition, and freshness checks: `skills/agent-creator/references/profile-template.md` and `references/project-config.md`. Profile bodies are assembled by `agent-creator` and set behavior; they do not branch by domain, because zone rules live in the zone skill that the composition selects.

## Repository structure

| Path | Purpose |
|------|---------|
| `profiles/<name>/` | Profession canon |
| `skills/` | Flat: knowledge skills and meta skills |
| `skills/agent-creator/` | Project materialization (`scripts/materialize-agents.mjs`), role-templates, profile maintenance |
| `skills/agent-orchestrator/` | Chooses and runs agents through host-native delegation; `references/profiles/` holds generated profession references |
| `.claude-plugin/` | Claude manifest and the repository marketplace catalog |
| `.codex-plugin/` | Codex manifest |
| `scripts/` | Generator, version bump, validators; `profile-runtimes/` format modules; `tests/` node:test suites |
| `docs/decisions/` | Decision records with their evidence; read before reopening a settled choice |

## Checks

`bash scripts/validate-repository.sh` is the gate: manifests and versions, skill frontmatter, relative links and `#anchors`, skill names in routing text, principle vocabulary, generated-profile drift, unit tests, and a temporary project materialization. A reference over about 100 lines without a Contents list is a warning, not a failure.

## Skills and project agents

Use `skill-creator` to create or verify a skill and `agent-creator` to configure project agents or maintain profiles; `agent-orchestrator` chooses instances and workflows at task time and `init` bootstraps a project. They live in `skills/skill-creator/`, `skills/agent-creator/`, `skills/agent-orchestrator/`, and `skills/init/`.
