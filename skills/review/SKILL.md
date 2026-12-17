---
name: review
description: "Find defects and regressions in a code change, proposed implementation or existing feature: bugs, broken contracts, missing failure coverage. Use when asked for a code review, a focused audit or a recheck of findings. Read-only. Send design assessment to development critique (one diff) or refactoring (existing code), and system design to architecture."
argument-hint: "[change|proposal|audit|verify] [target] [focus]"
---

# Code review

## Scope and boundaries

Determine what could go wrong for a consumer and what evidence supports that conclusion.
Keep the review read-only. Do not edit code, update baselines, post comments, approve remotely or perform Git
writes. Use safe checks within the available permissions. A separate request to implement fixes is a separate task.

Honor the assigned role, focus, severity scale and output format. Select only relevant material. A focused review
still needs the feature's intent and a trace through its callers.

## Decision tree

| Target | Compare | What qualifies |
|---|---|---|
| Change | Concrete base and candidate, including the requested local changes | A problem introduced, exposed or worsened by this change. Separate existing debt. |
| Proposal | Proposed behavior and placement against actual contracts and reusable code | A missing decision, incompatible assumption or failure scenario. Cite a proposal item and source evidence. |
| Audit | Named feature, package or dimension in a stated revision | A demonstrated problem in that scope. Include every in-scope occurrence of the same cause. |
| Verify | Original claims and scenarios against the latest requested implementation | Resolved, partial, still present, regressed or unverified, with fresh evidence for each. |

Use the request to infer the target. When no base is available, review the visible scope and qualify attribution.
Ask if different plausible targets would materially change the verdict. Never silently substitute a different revision.

## Workflow

1. **Reconstruct intent.** Identify the consumer, successful outcome, forbidden outcome and constraints. Read the
   relevant requirement, project rules and tests. Distinguish requirements from design proposals, examples and
   previous findings. For a broad audit, group files by behavior and cover one group at a time.
2. **Trace the actual path.** Read the full requested change and follow its entry points into unchanged dependencies.
   Walk a normal input forward through decisions, state, effects and output. Walk a failure or boundary case
   backward from an observable result to its owner. Resolve real imports, aliases, defaults, registrations and
   subscribers. Compare a sibling with the same job and one whose constraints differ, where available.
3. **Choose checks by risk.** Use [risk checks](references/risk-checks.md) for what the change can affect. Order
   by what a defect would cost: access control, isolation and input handling; writes, migrations and deletions;
   payments and other external effects; public contracts; calculations; failure handling; configuration, flags
   and shared utilities, whose small diffs reach every consumer; presentation. Four rows run on every change that
   contains their trigger, without waiting for suspicion: a name taken from a dependency, a changed condition or
   calculation, temporary or unfinished code, and a changed test. Agent-written code fails there while it compiles
   and reads well. Select the project's checks by what the code does. Trace interactions across those areas
   together. Structure or naming matters when it causes an error or violates a binding requirement; the core rules of
   [development](../development/SKILL.md#core-rules) are binding in code the change adds or modifies. For a structural
   assignment use [critique](../development/workflows/critique.md) for one diff, or `refactoring` in read-only mode
   for existing code when it is in your composition.
4. **Try to disprove each concern.** Use [calibration](references/calibration.md) when evidence conflicts. Construct the smallest concrete input or sequence that would expose it.
   At each limit the change sets or checks, try the value just below, at and just above it, and compare each
   result with the rule the code states (a constant's name, a doc comment, the spec), not only with the request's
   examples. Look for the strongest counterevidence in the caller, framework guarantee, enclosing boundary,
   consumer or test. Check the earlier behavior for a regression claim. Drop claims that no longer hold.
5. **Check the check.** Identify the assertion that would fail if this path broke. Trace how the test reaches the
   behavior and what its substitutes bypass. Run a focused check when permitted and useful. Say whether a result
   was observed, deduced from source or remains unknown. New logic that no assertion would catch breaking is a coverage gap: report the wrong result no test rejects, using the
   [test rubric](../testing/SKILL.md#ai-generated-tests--review-rubric). Check each claim the change makes
   against the diff and, when permitted, a run: a named test reaches the changed path, a case said to be handled
   is handled, a check said to pass was run. A false claim is a finding even when the code is correct.
6. **Consolidate.** Search the scope by meaning as well as spelling. Validate a negative search against a known
   example. Group symptoms that share a cause and correction. Retain separate findings for independent failures.
   If a file changed under review, reread affected paths before giving a verdict.

## Context adaptation

- For very small changes, report only the decision, supported findings and meaningful gaps.
- For a joint review, share the target, contract and verified trace with [refactoring](../refactoring/SKILL.md).
  Keep each bug once with its regression check. Attach a structural cause to that finding if it explains the bug.
  Keep independent improvements separate. Only a request for implementation authorizes changes.
- For code-generator output, review the generator or its input. For copied or ported code, list what differs
  between origin and destination: library or framework major, async and error conventions, identity, units,
  lifetime. Check each one the copy relies on: a callback-style call pasted into code that awaits promises, an
  option the installed major removed, a package that has a maintained successor.
- Hold agent-written code to the same evidence standard as handwritten code. Fluent names and a confident
  description are not evidence.
- When a change crosses a module contract, use [architecture](../architecture/SKILL.md) for the boundary decision.
  Keep a single review report even when several checks explain one issue.

## Validation and report

Use the project's verdict if defined. Otherwise request changes for a demonstrated blocking violation, comment for
a nonblocking concern or unresolved material gap, and approve only the scope actually checked. A verdict here is
a recommendation.

- Lead with the most consequential finding. Give its location, scenario, actual versus required outcome,
  impact, evidence, confidence, smallest correction and a distinguishing check. A concise sentence can cover several.
- Keep impact and confidence distinct. A reproducible failure or complete static trace can support a firm conclusion.
  A missing premise calls for a targeted check. Report unresolved material risks as gaps without asserting a defect.
- Record a justified exception once if it could invite a harmful rewrite. Ask a decision question only when evidence
  cannot resolve a material contract choice. Explain both outcomes and recommend one.
- If nothing qualifies, say so. Identify the reviewed scope, checks run and meaningful limits. Skip empty sections.

## Anti-Patterns

- Treating a previous review, a green suite or an author's explanation as proof.
- Inferring a race from a missing guard before establishing whether two operations can overlap.
- Equating the number of matches with severity or forcing a quota of findings.
- Recommending a broad redesign when one decision in one owner explains the failure.

## Related Knowledge

- [Development](../development/SKILL.md#core-rules) owns the core rules and the structure of a change; its [critique](../development/workflows/critique.md) workflow judges structure.
- [Refactoring](../refactoring/SKILL.md) owns smell diagnosis, transformation choices and equivalence checks.
- [Architecture review](../architecture/workflows/review.md) evaluates system and module design.

## References

- [Calibration](references/calibration.md) distinguishes a finding from a gap or an intentional constraint.
- [Risk checks](references/risk-checks.md) connect change signals to failure scenarios, counterevidence and specialist guidance.
