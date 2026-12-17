# Configure Project Agents

## Step 1: Inspect the project

1. Detect the stack, project boundaries, and existing Agent Kit config.
2. Read `.agent-kit/agents.json` when present.
3. Inspect existing `.claude/agents/` and `.codex/agents/` files. Distinguish Agent Kit generated files from user-owned files by the generated marker.
4. Resolve the materializer from this skill's installed directory.

## Step 2: Select profiles and skills

For each requested project agent:

1. Pick one bundled profession profile from `../../agent-orchestrator/references/profile-catalog.md`.
2. Start from its default skills; the profile's required skills are added automatically.
3. Replace the list with the smallest exact set matching the project stack and the agent's routine responsibilities.
4. Keep profile default effort and access. Leave models inherited unless the request or project constraints need a specific alias or ID; preserve a model the project already pinned.
5. Use a profession name or meaningful responsibility such as `frontend-developer`. Add a subsystem prefix only for an actual split; do not derive names from the list of skills. Preserve existing names. Read `../references/project-agent-recipes.md` for starting recipes.
6. Place project-specific text where it belongs (`../references/project-config.md`, "Project text"): always-on rules for one agent go in its `instructions`; shared or long knowledge goes in a project skill listed in `skills`. When migrating hand-written agents, move their rules this way instead of leaving them in the native file.
7. Set `delegation_hint: false` (top level, or per agent) when the project routes delegation through its own workflow or hooks that name agent types; otherwise keep the default so the host prefers the composed agents.

If a required knowledge skill does not exist, invoke `skill-creator` first. If no profession profile fits, use [maintain-profile.md](maintain-profile.md) only when working in the Agent Kit source repository; otherwise explain that the library needs a new profile rather than inventing a project-only profession body.

## Step 3: Update the project source

Create or update `.agent-kit/agents.json` using [../references/project-config.md](../references/project-config.md).

- **Create:** append a unique agent entry.
- **Update:** change the matching entry without rewriting unrelated entries.
- **Delete:** remove the matching entry; do not delete native files by hand.
- **Sync:** leave the config unchanged.

Omitted `runtimes` means `claude` and `codex`.

## Step 4: Materialize native agents

Run the installed `scripts/materialize-agents.mjs` with `--project-root` pointing at the consuming project. For a sync after an Agent Kit upgrade, run `--dry-run` first and report its semantic diff: changed profile behavior, settings, skills, and skill sources. Routine authorized refreshes proceed; a diff that widens tools/sandbox or pins a costlier model is a material change to confirm. Use `--prune` after deletion or a runtime list change so obsolete generated targets are removed safely.

The expected outputs are:

```text
.claude/agents/<name>.md
.codex/agents/<name>.toml
```

Do not manually patch an output to fix generation. Change `.agent-kit/agents.json`, the reusable profile, or the materializer.

## Step 5: Verify

1. Run the materializer with `--check`; it passes only when every target equals the renderer's output for the current config, so the file-content checks of [verify.md](verify.md) are not repeated by hand.
2. Confirm user-owned native agent files remain unchanged (`git status`).
3. If `.claude/agents/` did not exist before this run, tell the user the new Claude agents become selectable after the session restarts; a running session does not watch a newly created agents directory.

Report the project composition, generated targets, overrides, the `--dry-run` sync diff, and the `--check` result.

## Migrate from an older Agent Kit

For a project on Agent Kit 3.x (plugin agents, `frontend` and `backend` profiles, no `agents.json`), follow [migration-from-3x.md](../references/migration-from-3x.md).
