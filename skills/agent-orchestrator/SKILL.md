---
name: agent-orchestrator
description: "Choose and coordinate agents through the host runtime. Use when asked for a team, delegation, parallel review, or a task workflow; configure agents with agent-creator."
argument-hint: "[task or agent composition]"
---

# Agent Orchestrator

## Rules

- Use the host runtime's native agents, subagents, workflows, thread controls, and worktree isolation. Agent Kit supplies profiles and decision guidance, not an execution runtime.
- Treat a request to assemble a team, create a workflow, use agents, or delegate as authorization to spawn the required agents. Do not add a redundant confirmation unless the plan changes cost, permissions, external state, or task scope materially.
- Discover project agents first, then verify that the current host can actually select a named custom agent. File presence alone is not a capability check.
- Pick the smallest useful composition. One specialist is a valid team; use several only for independent work or distinct review lenses.
- Give every agent a bounded task, inputs, file scope, expected output, and verification requirement.
- A project agent's description is its default responsibility, not a limit on the assignment. When a task needs a different split — for example a headless model and a renderer inside one area — give configured agents narrowed assignments (files they own, files they must not touch, the settled design they implement) instead of falling back to bare generic subagents, which carry none of the composed profession and skills. When the split recurs, propose a new agent through `agent-creator`.
- Parallel writers must have disjoint file ownership or native worktree isolation. Otherwise run them sequentially.
- Keep the main thread responsible for requirements, decisions, coordination, and final synthesis. Return compressed findings, not raw agent transcripts.
- When the main thread writes code itself, it loads `development` first; otherwise it hands the code to an agent that carries it.
- Before several writers extend the same family of variants or the same pattern, one complete exemplar is built and reviewed; assignments point to it instead of restating rules.
- Add an independent check (a reviewer or tester other than the author) when the change has several writers, touches a public contract or shared state, or the author could not run the behavior. State results as facts: command output, file:line, and for a family of variants the files one more member would touch. For a small single-owner change the author's own check output is enough.
- Never persist a proprietary `team.json`, loop, graph, or scheduler. Save a workflow only through a native host format when the user explicitly asks.

## Flow selection

| Request | Route |
|---------|-------|
| Small change in one owner area, known files | Work in the main thread; load the zone skills yourself |
| Named profession | Run one matching project agent |
| Task needing several specialties | Compose the minimum ad-hoc workflow |
| Same role across independent scopes | Run multiple instances with non-overlapping assignments |
| Review or research with independent lenses | Parallelize, then synthesize |
| Dependent implementation stages | Use the [pipeline](references/orchestration-patterns.md#pipeline). Place optional refactoring between implementation and final review. |
| Missing project agent | Use the bundled profile as an ephemeral fallback, or invoke `agent-creator` when persistence is needed |
| Requirements or design unsettled before a multi-agent task | Settle them with the user through `grill-me` first |
| Save/reuse this workflow | Use the host's native workflow facility when it exists and the user asked for it explicitly |

Follow [workflows/orchestrate.md](workflows/orchestrate.md) for execution.

## Agent discovery

1. Inspect native project agents:
   - Claude Code: `.claude/agents/*.md`
   - Codex: `.codex/agents/*.toml`
2. If `.agent-kit/agents.json` exists, treat it as the source of truth for materialized project agents.
3. Read [references/profile-catalog.md](references/profile-catalog.md) only when a suitable project agent is absent or the user asks what profiles are available.
4. When no project agent fits, read the one selected profile from `references/profiles/`. For a configured agent whose native target is stale, use `--brief NAME` instead ([runtime-adapters.md](references/runtime-adapters.md#brief-for-a-generic-subagent)).

## Composition heuristics

| Signal | Composition |
|--------|-------------|
| Small, single-domain change | One profession |
| Interfaces or architecture unclear | Architect, then implementer(s) |
| Frontend and backend scopes are independent | Two developer instances with UI/service knowledge and disjoint assignments |
| Implementation needs independent validation | Implementer, then reviewer or tester |
| Security-sensitive change | Implementer, then a reviewer composed with `security` |
| Operational rollout | DevOps or SRE after implementation |
| Broad audit | Separate reviewers by evidence axis, then one synthesis |

Start with 1–3 agents. Add another only when it owns a distinct scope or evidence axis. Delegate when the work separates into independent pieces, would flood the main context with reads, or needs a cheaper or read-only tier; otherwise work directly. Each extra agent re-reads its inputs, so a fan-out costs one read per agent.

## Runtime adaptation

Use [references/runtime-adapters.md](references/runtime-adapters.md) to map the composition onto Claude Code, Codex, or another host; it routes to one runtime file. Runtime vocabulary belongs there; the orchestration policy above stays portable.

## Quick reference

| Need | Resource |
|------|----------|
| Execute a composition | [workflows/orchestrate.md](workflows/orchestrate.md) |
| Pick pipeline / parallel / validator pattern | [references/orchestration-patterns.md](references/orchestration-patterns.md) |
| Map to native runtime controls | [references/runtime-adapters.md](references/runtime-adapters.md) |
| Browse bundled professions | [references/profile-catalog.md](references/profile-catalog.md) |
| Create persistent project agents | `agent-creator` |
