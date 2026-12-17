# ADR 0001: Portable generated agent targets

- Status: accepted, 6 October 2026, Agent Kit 4.0.0-rc.2. Decision 4's portability report and its tests were removed in 4.0.0-rc.3; the stable locators, the fingerprint-only metadata and the exact `--check` remain. Evidence for hosts the kit no longer supports was removed in 5.0.0.
- Supersedes: the rc.1 "local materialization" design (absolute plugin-cache paths in targets) and its commit advice.

## Context

Whether a project commits its generated agents or keeps them out of git is the project user's decision. Agent Kit does not make it for them: it adds no generated agent and no `.agent-kit/` path to `.gitignore`, `.git/info/exclude`, or any other ignore list. The default outcome is therefore that the files end up in the repository, so they must be correct to commit by default.

4.0.0-rc.1 rendered every library skill as an absolute, versioned plugin-cache path, for example `"/Users/<user>/.claude/plugins/cache/agent-kit/agent-kit/4.0.0-rc.1/skills/architecture/SKILL.md"`. It appeared in the Claude "Selected knowledge sources" list, in Codex `developer_instructions`, and in every Codex `[[skills.config]] path`. Codex targets also carried absolute project-skill paths, and the metadata recorded the kit version. A committed target therefore leaked the home directory and user name, pointed at paths that do not exist for a teammate, failed `--check` on every other machine, and changed on every kit upgrade even when the agent did not.

## What each host resolves

The evidence below is static: code in the installed host builds, upstream source at the matching tag, and the official docs. No host session was started and no model was called.

### Claude Code 2.1.288 (same logic in 2.1.286)

Source: the bundled binary `…/Claude/claude-code/2.1.288/<build>/claude.app/Contents/MacOS/claude` (embedded JS, read with `strings -n 8`).

- An agent's frontmatter `skills:` entry is resolved against the global skill registry, which includes project and user skills, plugin skills, plugin commands, and bundled skills. Resolver: `function Ul(e,s,n){let r=ks(e,s);if(r)return r;…h=ot(n.agentType,":");if(h){let b=ks(`${h}:${e}`,g)…}let T=`:${e}`;return g.find((b)=>b.name.endsWith(T))}`. To reproduce: `grep -oE 'function Ul\(e,s,n\)\{.{0,260}'`.
- Plugin skills are registered as `<plugin>:<skill>`, with the frontmatter name as an alias. A qualified id such as `agent-kit:architecture` matches exactly.
- A bare name is resolved in this order: an exact project or user skill name, then an alias, then the first `:<name>` suffix match. The first match wins and nothing checks for ambiguity, so a bare `architecture` can preload a different plugin's skill.
- An unresolved entry is skipped and the agent still starts: `Warning: Skill '${we}' specified in frontmatter was not found`. The docs say the same: "Claude Code skips it and logs a warning to the debug log" ([sub-agents](https://code.claude.com/docs/en/sub-agents)).
- A preloaded or invoked skill arrives as its body plus `Base directory for this skill: <absolute dir>`, so the agent can locate the skill's references without a path in the target.
- The Skill tool searches the same registry. A qualified id matches exactly. An ambiguous bare name gets an answer like `Did you mean … Invoke it by that full name`.
- Project agent bodies are not substituted: `${CLAUDE_PLUGIN_ROOT}`, `${CLAUDE_PROJECT_DIR}`, `~`, and `$HOME` stay literal. Those variables apply only inside plugin components.

### Codex 0.159.2

Source: openai/codex tag `rust-v0.159.2` (`ff6aec9`). The installed binary contains the same error strings, and `main` has the same role logic.

- `[[skills.config]]` (`codex-rs/config/src/skills_config.rs`) only enables or disables skills that were already discovered; it never adds one. Discovery comes from skill roots: `.codex/skills`, `.agents/skills` from the project root down to the working directory, user roots, and plugin roots (`ext/skills/src/host_roots.rs`).
- Since 0.157.0 (PR #39299), a role file, which is what a custom agent TOML is, keeps only the entries that disable a skill: `skills.config.retain(|skill| !skill.enabled);` (`core/src/agent/role.rs`). Every `enabled = true` entry Agent Kit wrote was dropped.
- `path` is an `AbsolutePathBuf`. `~` expands, and a relative path resolves against the agent file's own directory. Neither matters here, because enabling entries are discarded anyway.
- Plugin skills are namespaced: "a skill named `search` beneath a plugin named `sample` is exposed as `sample:search`" (`ext/skills/src/loader/namespace.rs`). The prompt lists each skill as `- name: description (file: path)`, and the model reads the `SKILL.md` itself.
- A spawned custom agent receives the parent's skill catalog: the role config is the parent config plus a role layer.
- Related finding: a role file also cannot set `sandbox_mode` or `mcp_servers` (`core/src/agent/role_tests.rs`: "role must not control {key}").

## Decision

1. **Stable locators instead of paths.** Every selected skill is written in the form the host resolves inside each user's own installation:

   | Skill | Claude Code | Codex |
   |---|---|---|
   | Agent Kit library | `agent-kit:<skill>` | `agent-kit:<skill>` |
   | Project skill in a root the host discovers | `<skill>` (`.claude/skills`) | `<skill>` (`.agents/skills`) |
   | Other project skill | project-relative path | project-relative path |

   Claude `skills:` lists only ids. A path-only project skill is not preloaded under a guessed name; the body tells the agent to read it from its path.
2. **No `[[skills.config]]` in Codex targets.** The entries had no effect, and they were the only thing forcing a path into the TOML. `developer_instructions` names each skill by its catalog name. No per-machine link or sync step is needed for any host.
3. **No kit version in targets.** `agent-kit-metadata` keeps one value, `inputs`: a fingerprint of the resolved composition for that runtime (identity, body, exact skills, the runtime's settings, and the source locators). It changes only when the composition does. The materializer reports which kit version it ran with; the file does not store it. A kit upgrade rewrites a committed target only when its content changes.
4. **`--check` is exact.** It passes exactly when regenerating would write nothing. (The rc.2 `not portable` report was removed in rc.3: stable locators leave no machine path to report.)
5. **Committing is the project's choice.** Agent Kit writes no ignore entries and no host settings. The docs describe committing (portable by default) and ignoring (a one-line entry the user adds) as equal options. The requirement on each collaborator does not change: Agent Kit must be installed and enabled in the host they use, the same requirement as using its skills at all. A team that wants Claude Code to prompt collaborators to install it can commit `enabledPlugins` and `extraKnownMarketplaces` in `.claude/settings.json` itself.

## Rejected alternatives

- **Keep absolute paths and call targets local materializations (the rc.1 design).** It leaks the home directory and user name, fails on every machine but one, churns on every upgrade, and contradicts the principle above.
- **`~`-relative paths.** No user name appears, but the path still names a home-directory plugin cache and a versioned directory. Claude leaves `~` literal in agent bodies, and Codex drops the entry anyway.
- **A project-relative library link (`.agent-kit/library/skills/<name>`) created by a `link`/`sync` command.** The link is per machine and tied to one installed version. Keeping it out of commits would need an ignore entry that Agent Kit must not write, or a self-ignoring directory that hides tool state inside a tracked path. Codex would read it only under a discovered root, where it would duplicate the plugin's skills under bare names. Both hosts already resolve plugin skills by a stable name, so the link adds a step and a failure mode without a benefit.
- **Copying skills into the project.** This breaks "never copy profile or skill sources", and the copies drift from the library.
- **Bare names in Claude `skills:`.** The resolver falls back to an alias or suffix match without an ambiguity check, so a bare name can bind another plugin's skill. A qualified id is an exact match and cannot be shadowed.
- **`${CLAUDE_PLUGIN_ROOT}` in project agents.** It is substituted only inside plugin components; in a project agent it stays literal text.
- **Record the kit version but skip provenance-only rewrites.** The bytes would depend on history: two machines could hold different files for the same recipe and version. In a committed file the version is churn that git history already answers.
- **Write ignore entries or host plugin settings by default.** That decides for the project user.

## Consequences

- The same `agents.json` and kit version produce byte-identical targets on any machine. A fresh clone passes `--check` with no link step, and CI can run `materialize-agents.mjs --check` against committed targets with a kit checkout of the version the team uses.
- Collaborators on different kit versions see drift exactly when the agents' content differs. Pinning one kit version per project avoids that.
- Moving from rc.1 rewrites every target once, for the locators and the metadata. `--dry-run` lists each `source for <skill>: <old path> → <identifier>` and `metadata: kit version … no longer recorded`.
- When a host lacks the plugin, it now fails softly. Claude skips an unresolved `agent-kit:` id with only a debug-log warning. Codex leaves the skill out of the catalog, and its prompt tells the model to say so. Each body names its skills so the agent can report a missing one.
- `--brief` still prints local library paths. It is ephemeral output for the current session and is never written to the project.
- A skill whose frontmatter sets `disable-model-invocation: true` cannot be loaded by a project agent. The materializer prints a note when one is selected.
- Not changed here: Codex 0.157+ ignores `sandbox_mode` in role files, so `access` reaches a Codex child only through the parent session.
