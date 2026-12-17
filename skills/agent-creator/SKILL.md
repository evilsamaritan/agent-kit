---
name: agent-creator
description: "Create, update, sync, or verify project agents in .agent-kit/agents.json and the profession profiles. Use when asked to add or change an agent, pick its skills or effort, regenerate .claude or .codex agent files, or check them for drift; run agents with agent-orchestrator, first-time setup is init."
compatibility: Full Agent Kit plugin installation is required for bundled profiles and materializer dependencies.
argument-hint: "[create|update|delete|sync|verify] [agent or profile]"
---

# Agent Creator

## Rules

- A **profile** is the reusable profession stored by Agent Kit. A **project agent** is a configured instance of a profile rendered into a host runtime's native format.
- In a consuming project, edit only `.agent-kit/agents.json`, then run the materializer. Never hand-copy or hand-edit generated `.claude/agents/*.md`, or `.codex/agents/*.toml` files.
- In the Agent Kit repository, edit profile sources only under `profiles/<name>/`, then run `scripts/generate-profiles.mjs`. Never edit generated orchestrator profile references. The package contains no registered profession agents.
- Skills are the agent's exact project knowledge composition when `skills` is present in `.agent-kit/agents.json`. If omitted, the profile defaults apply. A profile's `requires` skills are always added (for example `developer` → development, `architect` → architecture; the catalog's Required column lists all).
- Use native runtime targets: Claude Markdown and Codex TOML custom agents. Do not create a shared pseudo-runtime, wrapper agent, or proprietary execution protocol.
- Preserve non-generated runtime files. The materializer refuses to overwrite them and prunes only files carrying the Agent Kit generated marker.
- Leave ignore files and host plugin settings alone: whether generated agents are committed is the project's choice, not Agent Kit's.
- Default to Claude and Codex project targets so the project can switch runtimes. Narrow `runtimes` only when the user explicitly wants one host.
- Ask before expanding access, selecting a materially more expensive model, or deleting a non-generated file. Routine profile/skill selection and regeneration are part of the requested operation.

## Model

```text
Agent Kit library                  Project source                    Native targets
profiles/developer/                 .agent-kit/agents.json            .claude/agents/backend-developer.md
skills/backend/          +        developer + backend + rust + database   →     .codex/agents/backend-developer.toml
role templates                                                     host-native subagent/workflow
```

Agent Kit remains the source of profession behavior and reusable skills. The project stores only its composition and optional overrides. Runtime files are derived artifacts.

## Flow selection

| Request | Workflow |
|---------|----------|
| Create, update, or delete project agents | [workflows/configure-project.md](workflows/configure-project.md) |
| Sync project runtime files after an Agent Kit update | [workflows/configure-project.md](workflows/configure-project.md), materialize existing config |
| Create or improve a reusable profession profile in this repository | [workflows/maintain-profile.md](workflows/maintain-profile.md) |
| Verify project agents or the profile library | [workflows/verify.md](workflows/verify.md) |

Route “choose a team”, “run agents”, or “make a workflow for this task” to `agent-orchestrator`. Route “create a skill for X” to `skill-creator`.

## Composition

### Profession profile

A profile supplies:

- persona and domain-adapted role behavior;
- default knowledge skills;
- default effort and access intent;
- no model: project agents inherit the host model unless the project pins one.

Read [references/profile-catalog.md](../agent-orchestrator/references/profile-catalog.md) to discover bundled profiles, then load only the selected `profiles/<name>.md` reference when project configuration needs its detail.

### Project skills

Choose the smallest exact set the project agent routinely needs. Start from profile defaults, then replace them when the stack calls for a different composition.

Use [project-agent-recipes.md](references/project-agent-recipes.md), the single source of compositions, for starting knowledge and responsibility descriptions. Names express ownership, not a stack concatenation. One developer can serve several domains; separate instances only for actual boundaries. Explicit skills replace defaults.

Every skill in `skills` is read in full into each spawn (Claude preloads it; Codex is told to read it), and `development` alone is over 20 KB. List a skill only when the agent needs it on most runs; other installed skills remain discoverable on demand. A recipe row is a ceiling, not a target: start from the first three skills and add one on a failure you can name.

`materialize-agents.mjs --brief <name> --runtime <host>` prints a generic-subagent brief for an agent already configured in `.agent-kit/agents.json` whose native target is stale or cannot be selected; it writes nothing. With no configured agent, pass the profile reference from `agent-orchestrator/references/profiles/` plus the exact skill ids to a generic subagent. A brief cannot enforce tool, sandbox, or model controls the host's spawn API lacks.

## Access

| access | Claude default tools | Codex `sandbox_mode` (intent) |
|--------|----------------------|-----------------------|
| `read-only` | read/search/web/skills | `read-only` |
| `edits` | read + file edits | `workspace-write` |
| `full` | read + edits + shell | `workspace-write` |

The current runtime session can impose stricter policy or override a child default. Codex's source ignores `sandbox_mode` in a custom-agent file, so a Codex child runs under the parent session's sandbox (see the orchestrator's Codex runtime reference). `access` is the intended default, not a way to bypass the host.

## Materializer

The deterministic script lives at [scripts/materialize-agents.mjs](scripts/materialize-agents.mjs). Resolve it from this skill's directory and run it with the project root:

```bash
node skills/agent-creator/scripts/materialize-agents.mjs --project-root /path/to/project --dry-run
node skills/agent-creator/scripts/materialize-agents.mjs --project-root /path/to/project
node skills/agent-creator/scripts/materialize-agents.mjs --project-root /path/to/project --check
node skills/agent-creator/scripts/materialize-agents.mjs --project-root /path/to/project --prune
```

`--dry-run` previews the semantic diff; `--check` passes only when regeneration would write nothing; `--agent NAME` limits a check or refresh to one agent. Targets name library skills by host identifier (`agent-kit:<skill>`), so they work wherever Agent Kit is installed and change after an upgrade only when an agent's content does.

When Agent Kit is installed as a plugin, run the script from its installed location rather than assuming the consuming project contains `skills/agent-creator/`. That location is only where the command runs; it never appears in a generated target.

To migrate a project from Agent Kit 3.x, follow [migration-from-3x.md](references/migration-from-3x.md). Several instances need distinct descriptions of responsibility.

## Validation

For a project, follow [workflows/verify.md](workflows/verify.md): `--check` is the gate, and any drift is a failure.

For the Agent Kit profile library:

1. Run `node scripts/generate-profiles.mjs`.
2. Run `node scripts/generate-profiles.mjs --check`.
3. Run `bash scripts/validate-repository.sh`.
4. Apply [references/verification-checklist.md](references/verification-checklist.md).

## References

- [references/project-config.md](references/project-config.md) — project composition schema
- [references/profile-template.md](references/profile-template.md) — reusable profile source format
- [references/verification-checklist.md](references/verification-checklist.md) — project and library checks
- [references/migration-from-3x.md](references/migration-from-3x.md) — moving a 3.x project to `agents.json`
- [templates/](templates/) — role behavior used when authoring profiles
