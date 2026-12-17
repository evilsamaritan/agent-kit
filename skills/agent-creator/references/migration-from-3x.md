# Migrate from Agent Kit 3.x

No script is needed; edit the project files directly. Reached from the materializer's error for a retired `frontend` or `backend` profile.

1. List the generated agents: files in `.claude/agents/` and `.codex/agents/` that carry the Agent Kit generated marker. Leave every other file alone.
2. Rewrite `.agent-kit/agents.json` against the current profiles and skills:
   - `frontend` and `backend` profiles become `developer`; keep the agent name and description, and give it the zone skills its work needs (`frontend`, `backend`, `mobile`, `gamedev`, plus the language). `development` comes with the profile.
   - When several entries now share a profile, give each a distinct one-line description of its responsibility; the materializer rejects same-profile instances without one.
   - A `security` profile entry becomes `reviewer` with `review` and `security` (plus `auth` or `compliance` when in scope); keep the agent name. The reviewer is read-only by default, so set `access` only if it must run commands.
   - Removed skills: drop `visualization`, `playground`, `hook-creator`, and `update-config`.
   - Keep explicit model, effort, access, and tool choices the project made; drop entries that only restated old library defaults.
   - `claude.disallowedTools` or `claude.tools` entries with a specifier (`Bash(git commit:*)`, `Edit(docs/**)`) are rejected, because the host reads them as the whole tool. Move command and path rules to `permissions` in the project's Claude settings and keep tool names in the lists.
   - Rules that used to be pasted into native agent files (gates, forbidden paths, report language, a review stance) go into the entry's `instructions`; longer shared material becomes a project skill.
   - Projects without `agents.json` (3.x used plugin agents): create one from the recipes.
3. Search project instructions, hooks, and scripts for `agent-kit:<profile>` agent references (3.x plugin agents) and for the removed `--portable` flag; point them at the project agent names and drop the flag.
4. Show the user the old and new `agents.json` side by side before writing it.
5. Run the materializer with `--dry-run`, then without it, then `--prune` to delete generated targets that are no longer configured, then `--check`.
