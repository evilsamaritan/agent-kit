---
name: refactoring
description: "Find design problems and code smells, plan improvements, simplify code or verify a refactor without changing behavior. Use when deciding what to extract, inline, move, rename, split, combine, deduplicate or leave alone; its review mode assesses the design of existing code, not defects; the structure of one diff is development critique. Not where new files and folders go (development organize). Use review for bugs and development for ordinary implementation."
argument-hint: "[review|plan|apply|verify] [target]"
---

# Refactoring

## Scope and boundaries

Start with a change someone struggles to make, a surprising call site or a concrete symptom in existing code.
Find the smallest transformation that removes its cause while preserving the contract. A sound result can be to
keep the code.

Use the requested scope and permissions. Review, plan and verify are read-only with respect to the source.
Apply edits only for an implementation request. Keep behavior changes separate, including fixes discovered
during cleanup. A request to simplify code grants no permission to change public behavior or Git history.

[Development](../development/SKILL.md) owns placement, ownership, extension rules and how far a change goes.
This skill connects symptoms to alternative transformations and tests their equivalence. If a fix requires a new
agreement between modules, use [architecture](../architecture/SKILL.md) to settle that decision first.

A structural review can precede the final defect review or run between tasks, even when tests pass. Use the same
[readability checks](../development/references/readability.md) as the author. For a joint review, link a defect to
its design cause once. Route behavior changes to [review](../review/SKILL.md) for diagnosis and keep them separate
from the refactor.

## Decision tree

| Request | Where to start | Result |
|---|---|---|
| Check code you just wrote | Read the diff against the [cues](references/smells.md#cues-in-a-diff) and follow each match to its row. | A question per match settled by its evidence, often with nothing to change. |
| Review or find smells | Trace the feature, then use the [diagnostic table](references/smells.md) for likely causes and counterexamples. | Supported findings by cause, or a scoped clean result. |
| Plan a refactor | Check the diagnosis against the code. Compare the current design with the least disruptive [technique](references/techniques.md) and its inverse. | Ordered steps with affected callers, risk, expected simplification and checks. |
| Apply a refactor | Establish a baseline for the agreed behavior. Use the same diagnosis and selection, then work in small steps. | Changed code, obsolete path removed, evidence of preserved behavior. |
| Verify a refactor | Start with the original complaint and the old and new consumers. Use [equivalence checks](references/equivalence.md). | For each claim, say what was resolved, what remains, what regressed or what could not be verified. |

Infer the mode from the request. A named technique is a proposed means. If the task specifies a particular
transformation, honor it within the contract and flag any material conflict.

## Workflow

1. **Establish the behavior.** Trace a representative input from its trigger to the result someone observes.
   Trace a boundary or failure case back from the consumer to the decision that produced it. Include timing,
   identity and side effects when observable. Identify the source of the contract and the evidence for today's
   behavior separately.
2. **Locate the cause.** Name the kind of decision involved (when to load, retry, cache or expire; how to format;
   who may act; which value wins) and find every place in scope that makes it, under any name or shape. Search for
   what the decision must touch (the platform call, timer, storage or configuration key, client, error type or
   constant), not only for one function's name, and confirm the search finds the instance you already know. Check
   callers, boundary adapters, registration, tests and a comparable sibling
   ([finding siblings](../architecture/references/root-cause-analysis.md#finding-siblings)). Ask what would make the
   apparent problem harmless. Show a reachable bad outcome or a named change whose cost the structure increases.
   One policy implemented in several places is such a cost: the next change to it must find and edit every copy.
3. **Choose a move.** Compare leaving it alone, a local simplification and a broader move only when needed.
   For competing state or effect owners, compare [lifetimes](../development/references/state-and-effects.md).
   If a pattern is proposed, check [simpler alternatives](references/alternatives.md) first.
   Name the decision, branch, dependency or opportunity for misuse each would remove. Try a change that should
   propagate and another that should stay local. Reject a design that forces the second change to spread.
   Keep separate copies of one policy only for a difference you can name in trigger, key, lifetime or failure owner.
   Record a decision to keep code when a later pass would not see the reason, such as a seam kept for a committed
   second provider or two similar rules kept apart because their policies diverge ([marking a kept
   limit](../development/references/proportion.md#marking-a-kept-limit-or-decision)).
4. **Protect the behavior.** Choose a check that distinguishes a plausible wrong rewrite from the required result.
   Use an existing check if it covers that distinction. In apply mode, run it before changing code or capture
   behavior at the public boundary first. Isolate pre-existing failures. For uncertain public behavior that
   materially changes the choice, ask with the options and consequences.
5. **Apply only in apply mode.** Order steps by dependency. With no stronger dependency, remove dead paths first,
   then merge duplicates, then split long units, then move behavior to its owner, and change variant families or
   hierarchies last; each step shrinks what the next one has to read. Keep each step independently checkable.
   Follow the [mechanics of frequent moves](references/techniques.md#mechanics-of-frequent-moves) and the
   [move procedure](../development/references/moves.md) for relocations. Migrate consumers and remove the old
   decision within scope. After moves that add or remove files, run the
   [container check](../development/references/organization.md#container-check). Run the distinguishing check after every step. If behavior diverges, undo or isolate the
   first divergent step and correct it before expanding the change.
6. **Verify both claims.** Compare observable results and repeat the original maintenance task against the new
   design. Search for the old route by behavior as well as by name. Recheck the affected paths with
   [review](../review/SKILL.md) after standalone edits. In a pipeline, pass this evidence to the final reviewer for that check.

## Context adaptation

- **Small local change.** A call site, a counterexample and one focused check can suffice. Skip unused tables, not
  the search in step 2: one search by kind of decision and a comparison of its hits is cheap, and a copy it misses
  is the cost the pass exists to find.
- **No named complaint.** Rank the scope by recent change before reading, with Git:
  `git log --since='6 months ago' --name-only --format= -- <scope> | sort | uniq -c | sort -rn | head -20`.
  Start with files that change often and appear in fixes; a structural cost in code nobody changes rarely pays
  back. List what the ranking left out.
- **Several symptoms.** Group them only if fixing the same decision removes them together. Order findings by
  actual impact. Distinguish a required correction from an optional simplification and a justified exception.
- **Large or changing scope.** Identify the revision or working tree, cover one behavior at a time and record
  unexamined areas. Recheck affected claims if the source moved. Follow dependencies without expanding edit scope.
- **Generated or unfamiliar code.** Check actual exports, defaults and one real caller. Check how a copied pattern's
  lifetime and inputs differ here. Change the generator when it owns the problem.

## Validation

For a finding, cite the locations, the failed scenario or costly change, the alternative and a check that would
settle it. Use the caller's reporting format. Distinguish observations, static deductions and untested risks.
A clean result names the kinds of decision searched and the search patterns used.
For an implementation, state the old and new places a maintainer would edit and the checks actually run.
A missing baseline limits the claim of equivalence.

## Anti-Patterns

- Treating a smell name, size threshold, pattern count or resemblance to generated code as a verdict.
- Searching for a decision only by one function's name, or only in a deep pass, and missing its other
  implementations.
- Keeping several copies of one policy because none of them is wrong yet. The next change to the policy pays for
  each copy.
- Splitting a long routine and leaving its policy scattered among the same callers.
- Sharing code that needs a growing list of caller flags to preserve independent behavior.
- Extracting a block that needs most of the caller's locals or returns several of them. Split temporaries or form
  the missing value first, or keep the block.
- A parameter object that only carries fields while callers keep computing with them. Move that computation into
  it (`range.contains(date)`).
- Leaving a new smell behind: a long parameter list after an extraction, a middle man after hiding delegates, a
  flag after merging two functions. Read the result against the [cues](references/smells.md#cues-in-a-diff).
- Updating the expected result to match a rewrite before checking why the old result changed.

## Related Knowledge

- [Development](../development/SKILL.md) covers everyday code changes and organization.
- [Architecture](../architecture/SKILL.md) covers ownership across modules and compatibility decisions.
- [Testing](../testing/SKILL.md) covers test design and isolation. [Performance](../performance/SKILL.md) covers measurement.

## References

- [Code smells](references/smells.md) gives cues to spot in a diff, pairs each signal with evidence for and against
  acting, and names anti-patterns with a first move.
- [Techniques](references/techniques.md) gives the steps of frequent moves and covers functions, placement, data,
  conditions, interfaces and generalization.
- [Alternatives](references/alternatives.md) starts from a signal in code and tests whether a design pattern, type or
  functional transformation earns its cost, with worked choices where the simpler shape wins.
- [Equivalence](references/equivalence.md) gives comparison methods and worked examples.
