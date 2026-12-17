# ADR 0002: One owner for code practice

- Status: accepted, 24 October 2026, Agent Kit 4.0.0-rc.9; extended in 5.0.0 with `refactoring` and `review`.

## Context

A lead agent in a consuming project had read `architecture`, `javascript` and `react` and still spread knowledge about
object kinds across unrelated functions: chains of `kind ===` and `instanceof`, silent `else return null`, magic
fallback values. Asked why, it quoted the kit's own caveats. The knowledge was in the kit; the wording and the delivery
failed:

1. The rule looked for identical `switch` statements in several places. Different functions branching on the same
   family did not match it.
2. Placement was mixed with mechanism: the "cheapest seam" ladder and the warning against speculative extension
   points were applied to moving a method into its own class as if it were a registry or a plugin API.
3. Whether a family is open or closed was decided by eye, with no default; a list of kinds in a spec was taken as a
   closed family, and a save format was taken for the domain.
4. Caveats sat in the strongest places: the always-loaded profile body and the top of `architecture` said "may be the
   right design" and "not a defect by itself".
5. The check came at the end and from the author; the reviewer blocked only on an extension nobody had requested.
6. The practice was duplicated in a zone: `gamedev` stated it more firmly than the general skill; other zones did not
   state it at all.

## Decision

1. **One owner per piece of knowledge.** `development` owns how code is written in any stack. `architecture` owns
   boundaries between modules and systems. Zone skills own their environment and point to `development`; language
   skills show how a language expresses it. Since 5.0.0, `refactoring` owns smell diagnosis and behavior-preserving
   restructuring, and `review` owns defect review of a change. The validator rejects principle vocabulary outside
   `development`.
2. **Defaults with checkable exceptions.** Caveats are rewritten as "by default X; exception Y under a checkable
   condition", and the default sits where the agent reads first.
3. **The profession's defining skill is required.** A profile's `requires` skills are added to every composition, so a
   project cannot compose a developer without `development` (or, since 5.0.0, a reviewer without `review`, a tester
   without `development`).
4. **No detector scripts in the skill.** Projects differ, heuristics misjudge structure, and combinations explode. The
   skill gives concepts, rules and checks the agent computes while it works and shows as evidence; a one-off command
   is fine in the moment and stays in neither the skill nor the project.

## Standing owner decisions

Do not report these as defects in an audit:

- Lean kit: no scripts, flags, tests or docs that guard hypotheticals. Migrations are prompt instructions.
- The kit takes no stance on whether projects commit generated agents and never touches ignore files.
- Kept on purpose: `council`, `obsidian`, `zig`, and `init` as a separate skill. Deferred on purpose: infrastructure as
  code, git workflow and LLM-application skills.
- Ownership map: code practice → `development`; module and system structure, outbox, saga, CQRS → `architecture`;
  retry policy → `reliability`; idempotency pattern → `message-queues/references/idempotency-patterns.md`; webhooks and
  cursors → `api-design`; Cache-Control policy → `caching`, header grammar → `web`, CDN topology → `networking`;
  security headers: mechanics → `web`, threat-driven policy → `security`; probes and shutdown: code → `backend`, policy
  → `reliability`; migrations → `database`; supply chain and SAST/DAST → `security`; fuzzing → `testing`; Core Web
  Vitals thresholds and measurement → `performance`, UI causes and fixes → `frontend`; changelog production →
  `release-engineering`, wording → `documentation`; JavaScript build tooling →
  `javascript/references/build-tooling.md`; barrel files → `frontend`.

## Consequences

- An agent that writes or reviews code works by one practice whatever the zone; profiles set behavior and compose
  skills, skills hold the knowledge, nothing is written into the consuming project.
- Every rule change has one file to edit; other skills point to it by a link to a heading, never by a rule number.
