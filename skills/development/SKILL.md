---
name: development
description: "Write and change code in any stack: ownership, variant families, dependencies, state and async lifetime, errors, names, and where code lives. Use when implementing a feature, fixing a bug at its cause, adding a type, kind or provider, reorganizing files and folders, or critiquing the structure of a diff. Use review for defects and refactoring for smells and behavior-preserving restructuring of existing code."
argument-hint: "[change|critique|trace|organize] [target]"
---

# Development

How to write and change code in any stack so that the next change stays local. Zone skills (`frontend`, `backend`, `mobile`, `gamedev`, …) own their environment; language skills own the idioms that express these rules; `architecture` owns boundaries between modules and systems. This skill owns the practice inside a module, and the core rules below apply wherever code is written.

## Flow selection

When invoked with an argument, `change`, `critique`, `trace`, or `organize` selects the workflow and the remaining text is the target. Otherwise pick the route from the intent.

| Intent | Route |
|---|---|
| `change` — build, fix (reproduce first) or migrate code | [change.md](workflows/change.md) |
| Diagnose code smells, compare simplifications or perform a behavior-preserving refactor that is the task itself (a restructuring done to make a requested change stays in `change`) | [refactoring](../refactoring/SKILL.md) |
| Find bugs, regressions or missing failure coverage | [review](../review/SKILL.md) |
| `critique` — judge the structure of one diff or proposed fix | [critique.md](workflows/critique.md) |
| `trace` — check whether a family of variants is open by tracing one more member | [trace.md](workflows/trace.md) |
| `organize` — audit how existing code is laid out and plan its reorganization | [organize.md](workflows/organize.md) |
| Question about a principle, pattern, organization, or structural check | the matching reference below |

## Scope and boundaries

| Question | Owner |
|---|---|
| Where a piece of knowledge lives inside a module: which unit, which file, which folder; units, variation, dependencies, state, async lifetime, errors, names; fitting a change into existing code | this skill |
| Boundaries between modules or services, data ownership across them, application styles, ADRs, architecture views | `architecture` |
| Environment and constraints of a zone: browser rendering, request lifecycle, game loop, OS lifecycle | the zone skill |
| How a rule is written in a language: unions, sealed types, traits, interfaces, error types | the language skill |
| Test strategy, fixtures, flaky tests | `testing` |
| Measured latency, throughput, memory | `performance` |
| Threats and controls | `security` |

## Core rules

These hold in code that a change adds or modifies; for rule 7, code that adds or extends a declaration (an edit inside an existing body is not extending it: [how far a change restructures](references/organization.md#how-far-a-change-restructures)). A violation there is a defect, whatever the local convention. A rule yields only to a recorded exception: the rule, the reason and the condition that ends it, marked where it applies ([marking a kept limit](references/proportion.md#marking-a-kept-limit-or-decision)). A recorded exception is a note in review, not a blocker.

1. **Knowledge about a variant of an open family lives with that variant.** Outside construction and decoding, code does not branch on a variant's type to decide what the variant means, does, shows, or saves.
2. **Dispatch over a family is exhaustive or polymorphic.** No silent default: no `else return null`, no fallback value, no `default:` that hides a member the code forgot.
3. **Every piece of mutable state and every invariant has one writer.** Other code asks the owner — a query, an operation, a published fact — and keeps no copy to maintain.
4. **Dependencies arrive explicitly.** Domain code does not reach for globals, singletons, or a service locator; time, randomness, and identity generation are dependencies too.
5. **Async work belongs to an owner.** After work resumes, only a current owner can accept the outcome. Verify the guarantee in the framework or enforce it at acceptance. Ending an owner cancels or detaches its work and releases its resources on every path.
6. **Errors are not swallowed.** They are handled where a decision can be made and translated at boundaries; there are no fallbacks for states the contract excludes.
7. **Every folder and file holds one concept, and every declaration lives with the concept it describes.** A folder passes "everything in `X/` is about …"; a file's description needs no "and", and its name names the concept; a type, constant, or error code sits with its concept, not with its first consumer; a concept has one home, never split across trees or duplicated; a concept with a role that has its own reason to change or its own dependencies (persistence, a wire format, presentation) is a folder with a root file named after the concept and a file for that role.

Definitions the rules depend on:

- **Variant family** — types or kinds the code treats as alternatives of one concept, each carrying its own behavior or presentation: payment methods, notification channels, document types, widgets, importers, entity kinds.
- **Closed family** — a set fixed by something checkable; the criteria are in the tree below. Declaring a union of domain kinds does not close a family; it only lists today's members. A save or wire format that lists kinds is closed (its codec dispatches exhaustively by tag), while the family of domain objects it stores stays open.
- **Construction and decoding** — the factory, registry, or composition root that creates variants, and the codec that selects a decoder by tag. These are the only places that name every member of an open family.
- **Concept** — something the code base talks about under one name the team would use: an entity (order, document), a capability (pricing, retry), a named mechanism (codec, schedule). Who uses the code ("what the API needs"), what kind of syntax it is ("types", "helpers"), or when it was written ("misc", "new") is not a concept.
- **Container** — a file or folder that code is written into; the gates check containers, not only lines.
- **"Lives with the variant"** prescribes ownership, not a style: a method on the class, a per-kind module registered once, a codec per kind, a component and its system in ECS. Language skills show the idioms.

Existing violations outside the change are findings, not work items. When a change extends the same dispatch or the same state, first move the knowledge to its owner as a separate, behavior-preserving step, then add the change ([moves.md](references/moves.md)). When it adds to a file or folder that already mixes concepts, the new piece gets a home of its own; the rest of the container is a finding, not part of the change ([how far a change restructures](references/organization.md#how-far-a-change-restructures)).

## Gates

Placing each piece by the easy question (the open file, the first consumer, the same kind of syntax) is reasonable every time and decays the tree anyway. Four moments put the concept question back into every change. Each leaves evidence in the working notes, the report, or the review; compute it from the code with the stack's own means (listings, outlines, searches). Organization is judged, not detected.

| Gate | When | What |
|---|---|---|
| **G1 — home before writing** | the change adds a file, a folder, an exported declaration, or a declaration whose concept differs from its file's | a placement table before the first edit: declaration → concept → home → why. For one private declaration in its obvious home, name the home in one sentence |
| **G2 — container check** | after each portion written | read the file's declarations and the folder against the [container check](references/organization.md#container-check). A new concept, or a role that [gets its own file](references/organization.md#when-a-role-gets-its-own-file), in what you just wrote → restructure first as a separate behavior-preserving step, then continue |
| **G3 — container evidence** | before reporting | for each folder that gained a file and each file that gained a declaration: its phrase or description and its declarations by concept; one line "unchanged structure" for the rest |
| **G4 — neighbors** | reviewing structure | the reviewer collects the same evidence from the code. Under the default structural scale a new or extended violation of the one-concept-per-container rule blocks the change; older failures are notes. Honor an assigned scope and severity scale |

Procedures: [change.md](workflows/change.md) (G1–G3) and [critique.md](workflows/critique.md) (G4).

## Decision trees

### Where does this knowledge belong?

```text
Is it a decision about one variant (what it does, shows, saves, validates)?
├─ yes → the variant
Is it a rule or invariant over some state?
├─ yes → the single writer of that state
Is it a policy that varies independently of the operation (retry, pricing, ranking)?
├─ yes → a function or strategy passed in, selected at assembly
Is it I/O, transport, storage, time, randomness?
├─ yes → a mechanism passed in at the edge
Is it which members exist and how they connect?
└─ yes → the composition root; no policy there
```

### Is the family open or closed?

```text
Do the variants differ only in values?
├─ yes → data definitions run by one algorithm; no types, no branches
Is the set fixed by a versioned protocol or format with one owner?
├─ yes → closed: exhaustive dispatch at that owner
Is it fixed by a standard or a type whose meaning fixes its cases (Result, Option, AST)?
├─ yes → closed: exhaustive dispatch wherever it is consumed
Is it the state set of a state machine?
├─ yes → closed: the machine owns the transitions
Does a requirement say the set will not grow?
├─ yes → closed: exhaustive dispatch; cite the requirement where the dispatch is
└─ no  → open: each variant owns its knowledge; only construction and decoding name the members
```

"We support five channels" describes today; "the set of channels is fixed" is a requirement. When the specification is silent and a new member is a plausible request, treat the family as open and state the assumption. Where a new declaration goes: [the placement tree](references/organization.md#where-a-new-declaration-goes).

## Practice

Apply the [readability checks](references/readability.md) before introducing new structure and again on the finished change. Resolve the project's rules and references by the behavior being changed, and trace interactions through the actual consumer. Each item is the short form of a reference.

- **Placement is not abstraction.** Moving knowledge to its owner costs nothing and is always allowed. YAGNI applies to mechanisms: a registry, plugin API, DI container, configuration switch or generic framework needs variation that exists or is committed. Count branches by family, not by switch: the second operation that branches on the same family means the knowledge belongs to the variants. Depth: [variation.md](references/variation.md), [principles.md](references/principles.md).
- **Decide, remember, act.** Keep policy, state and mechanism apart. A unit has one reason to change and a name without "and"; wiring code contains no decisions; every unit of one kind is built in one form. Pass in what varies, has a lifecycle, performs I/O or must be controlled by tests; import stable pure helpers directly. Depth: [units.md](references/units.md).
- **State and lifetime.** One state value with explicit transitions instead of several booleans; operations (`submitOrder`) instead of open mutation. Every resource and piece of async work has an owner whose end cancels and releases it; partial startup releases what it acquired. For overlapping operations, shared resources or independent readers: [state-and-effects.md](references/state-and-effects.md).
- **Errors.** Validate at trust and semantic boundaries; inside, rely on the contract you checked. Translate errors where one model meets another, success and failure semantics included. Do not add retries, delays or guards where the real problem is ordering, lifecycle or ownership.
- **Patterns.** Start with direct calls and plain functions. Add a pattern (decorator, strategy, adapter, pipeline, state machine, command, events) only for a named force: what varies, who selects it, how order, errors and cancellation compose. Before adding a factory, strategy, observer, decorator, adapter or proxy, find it in refactoring's [alternatives](../refactoring/references/alternatives.md) and try the simpler shape it names; keep the pattern only when that shape fails for a case you can name. Placing a variant's knowledge with the variant, and registering each variant once at the composition root, needs no such case ([variation.md](references/variation.md)). Patterns that coordinate owners across modules belong to `architecture`. Depth: [collaboration.md](references/collaboration.md).
- **Organization.** Every placement, from a function in a class to a folder in a package, answers one question: which concept is this about? Group by concept first, kind second; buckets (`utils`, `helpers`, `common`, `misc`, `shared`, `types`) are not homes. Meaning splits a file or folder, never its size. Levels fixed by an adopted framework stay. Depth: [organization.md](references/organization.md).
- **Names.** Take names from the domain; one term, one meaning. `Manager`, `Helper`, `Utils` name a location, not a concept; two types of one concept are named by their roles; error codes, events and settings carry their family's marker. Comments default to none: [names.md](references/names.md), [comments](references/readability.md#comments).
- **Refactoring.** A relocation the task needs follows [the move procedure](references/moves.md). A larger design problem or a choice between transformations goes to [refactoring](../refactoring/SKILL.md). Author check on every change: read your diff against refactoring's [smell cues](../refactoring/references/smells.md#cues-in-a-diff) and act only on the evidence the matching row asks for.

### Proportion

Read the owner, the seam, the existing mechanisms and the consumers before the first line. Then respond by the table:

| Situation | Response |
|---|---|
| The change fits an existing seam and owner | Make it. |
| The owner exists but has no place for the change | Restructure first as a separate step, behavior preserved; then add the change. |
| The file or folder the change adds to already mixes concepts | Give the new piece a home of its own; report the rest of the container. |
| It changes another module's contract, state ownership, or a persisted format | Present options with cost now, cost later, reversibility; recommend one. |
| It is the second fix of the same kind | Find the shared cause first. |

Follow the codebase's conventions. A local pattern that breaks a core rule is not a convention to copy: name it in the report. A grab-bag folder or a file of several concepts is such a pattern; the shape of the existing tree is not a layout convention, a choice the project recorded is. Cues, weighing, workaround signs and the option format: [proportion.md](references/proportion.md).

## Verification

- Execute the changed behavior the way its consumer meets it; compiling is not verification. Zone skills say how in their environment.
- When a family gained a member or its dispatch changed, [trace one more member](workflows/trace.md). Distinguish required registration, assets and contract updates from consumer edits that repeat a variant's policy.
- When a core rule is broken a second time in a project, propose an executable check: a lint rule, a dependency rule, a compile-time completeness check ([checks.md](references/checks.md)). The one-concept-per-container rule is judged by the tests, not by a detector; a dependency rule can still guard a folder's boundary.
- Report which evidence was executed and which was reasoned.

## Context Adaptation

**New code:** name the owner of each operation and each family, and the home of each declaration, before writing. Build one member of a family completely — behavior, presentation, persistence, test — before adding the others; it is the pattern everyone copies.

**Feature in existing code:** find the owner and the seam first. If neither exists, that is the finding; apply the proportion table. The open file is not a home until the container check says so.

**Legacy code:** characterize behavior before moving it. Fix violations only where the change extends them; report the rest. When an area keeps decaying after cleanups, audit it with [organize.md](workflows/organize.md) and record the project's choices so the next change has rules to follow.

**Library or shared mechanism:** a small public contract, replaceable defaults built on that contract, explicit lifecycle, compatibility notes for every change ([variation.md](references/variation.md)).

**Prototype or spike:** mark throwaway code as such; code that stays follows the core rules.

**Tests:** the same ownership rules apply to fixtures and helpers; a test asserts behavior through the owner's contract, not through its internals.

## Anti-Patterns

- **Scattered variant knowledge** — sending, the settings form, the retry rule, and the audit export each branch on `channel`. Adding a channel edits every consumer; the compiler catches none of it. Fix: each channel owns its behavior, presentation data, and codec; consumers call the operation.
- **Silent default** — `else return null`, `?? defaultValue`, `default: break` in a dispatch over a family. A new member compiles and silently misbehaves.
- **Two type tests in one dispatch** — `kind ===` for some members and `instanceof` for others: two descriptions of one family.
- **Data-bag classes** — classes hold fields while a service, controller, or view decides what each class means. Object-oriented in form, procedural in substance.
- **Second writer** — a cache, component, or handler that updates state another unit owns.
- **Stale async effect** — a callback after an await writes into a disposed screen, request, job, or session.
- **Defensive noise** — fallbacks, retries, and validation for states the contract excludes, while the real boundary goes unchecked.
- **Placement by the easy question** — see the [smell catalog](references/organization.md#smell-catalog) for grab-bag folders, declarations at their consumer, by-kind trees and confetti.
- **Copying a defect** — reproducing a local pattern that breaks a core rule because "that's how the file does it".
- **False DRY** — merging code that looks alike but encodes different knowledge.
- **Principle as alibi** — answering a structural finding with a quoted principle instead of tracing the next change.

## Related Knowledge

A link into another skill applies when that skill is in your composition or available on demand; otherwise follow the sentence that carries the link.

- `architecture` — boundaries between modules and services, application styles, system design, ADRs, views
- `testing` — test strategy, test doubles, regression and property tests
- `performance` — profiling and measured optimization
- `security` — trust boundaries and threat-driven controls
- language skills (`javascript`, `kotlin`, `rust`, `go`, `python`, …) — idioms for closed and open families, errors, async cancellation
- zone skills (`frontend`, `backend`, `mobile`, `gamedev`, …) — the environment the code runs in and how to exercise it there

## References

Workflows:

- [change.md](workflows/change.md) — build, fix, refactor, migrate: from request to verified change, with gates G1–G3 and the reproduction method for bugs
- [critique.md](workflows/critique.md) — structural critique of one diff, merge request, or proposed fix, with gate G4
- [trace.md](workflows/trace.md) — trace one more member of a family and compare with the expected touches
- [organize.md](workflows/organize.md) — audit a tree: inventory, concept map, findings, target tree, move table, slices

References:

- [variation.md](references/variation.md) — open and closed families, conditionals or variants, knowledge with its owner, contrast pairs, extension points, defaults
- [units.md](references/units.md) — what a unit owns, state/policy/mechanism, dependencies, one form per kind of unit, wiring
- [collaboration.md](references/collaboration.md) — patterns between units: decorator, strategy, adapter, factory, state machine, pipeline, command, events
- [organization.md](references/organization.md) — the approach, the five tests, concept-first layout, when a role gets its own file, splitting by meaning, shared code, where a declaration goes, the container check, how far a change restructures, the smell catalog
- [names.md](references/names.md) — vocabulary, concept, role among siblings, family markers, file and folder names
- [proportion.md](references/proportion.md) — reading existing structure, fit or restructure or redesign, weighing, fix or cause, workaround signs, marking a kept limit, options
- [state-and-effects.md](references/state-and-effects.md) — state, delivery, concurrency, error outcomes and dependency lifetimes
- [readability.md](references/readability.md) — choosing the simplest complete implementation, reading it from the caller, comments
- [moves.md](references/moves.md) — when to restructure, its bounds, the moves and the temporary-bridge rule, porting
- [principles.md](references/principles.md) — SOLID, DRY, KISS/YAGNI, encapsulation, composition, invalid states, principle tensions
- [checks.md](references/checks.md) — making core rules executable: exhaustiveness, restricted dispatch, dependency rules
