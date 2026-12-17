# Calibrating a finding

A useful finding tells a maintainer what to reproduce, which contract it violates and what evidence could overturn
it. Verify the disputed premise first. Keep the assigned severity scale.

## Test the claim

| Initial concern | Evidence to seek | Disposition |
|---|---|---|
| A call looks wrong, or looks right only because it reads naturally | Its declaration in the installed version, checked as in the [dependency row](risk-checks.md#inputs-identity-and-state). | Report a mismatch with the real declaration and the affected call. Neither an unfamiliar idiom nor a fluent name is evidence. |
| A guard seems redundant | Check all upstream entries, persisted versions, external input and asynchronous changes between validation and use. | If the contract excludes the input, consider a simplification. If removing it exposes a supported input, preserve the guard. |
| A visible regression is attributed to the change | Run or trace the same scenario on both sides. Check removed lines, moved defaults, fallback paths and the first newly reachable step. | Separate introduced, newly exposed and pre-existing behavior. If the base is unavailable, state that attribution is unknown. |
| A permission or validation step disappeared | Trace the same identity, data and operation to the enforced boundary. Check an allowed and a denied case with isolated fixtures. | An equivalent enforced boundary can disprove the concern. A hidden control alone cannot. |
| Two operations might race | Establish a reachable overlap, the order that fails, and the missing guarantee at the observer. | If admission prevents overlap or the observer rejects stale completions, failures included, drop that scenario. A check on successful results alone still lets a stale failure, cleanup or pending flag through. Check independent keys separately. |
| A change looks slow | Count reachable work, then measure comparable inputs including cold and warm runs where relevant. | Report an extra round trip if proved. State a latency regression only with supporting evidence. |
| A test was updated alongside the implementation | Substitute a plausible wrong result. Trace what the assertion observes and which production steps the test doubles bypass. | If the wrong result passes, name the risk the suite misses and the nearest stable assertion. |
| A limit is marked in the code, or a design was kept for a recorded reason | Read the mark or record: the limit and the trigger that ends it ([marking a kept limit](../../development/references/proportion.md#marking-a-kept-limit-or-decision)). Check whether the expected size, load or deployment already meets the trigger. | Not a finding while the trigger is unmet; note it once under limits. Report it when the trigger is met, the mark names no trigger, or new evidence contradicts the recorded reason. |

## Decisions under uncertainty

- A reproduced failure or a complete trace from reachable input to an observable contradiction supports a finding.
  Distinguish the two. A trace should identify the exact line where the old guarantee is lost.
- An unresolved assumption that controls the conclusion belongs in gaps. State the smallest observation that
  decides it. Seek that observation now when possible. A missing test alone does not establish a product defect.
- An observed violation of a binding rule cites its source, affected declaration and required correction.
  A maintenance concern needs a specific change or reader harmed. Keep independent design work in
  [refactoring](../../refactoring/SKILL.md).
- Collapse duplicate symptoms when one correction removes them all. Keep separate cases if a single fix can
  leave one broken. After a later edit, revisit all conclusions that depended on the changed premise.

## Distinguishing examples

**A call that reads right.** A new query calls `findManyWhere({ status: "active" })` on a database client that
a test helper types as `any`. The type check passes and the name reads naturally. The installed major exposes
`findMany({ where: { status: "active" } })`, so the call throws on first use. Only the declaration in the
installed version settles it.

**An answer to a neighbouring question.** The request asks for users active in the last 30 days. The change
filters on `createdAt`, and the test seeds users whose creation and last activity coincide. Trace the request's
noun to the field the code reads, and add a case where the two differ.

**A boundary moved.** An export helper used to validate an identifier before scheduling work. The new caller
validates before invoking the helper. Check scheduled jobs and direct calls too. One supported caller that now
bypasses validation establishes a defect. If the caller is the only public entry, the moved validation may be safe.

**A test stayed green.** A retry test replaces the operation with immediate success and asserts that setup ran
twice. Removing the second user-visible result can leave it green. Use a deferred failure followed by success
and check the result, pending state and number of committed effects. Count internal calls only where the number
is contractually significant. For more cases see [test patterns](../../testing/references/testing-patterns.md).

**A shared helper was proposed.** Two callers normalize names identically today. One produces a public label and
the other produces a stable lookup key. Localization should change only the label. A shared normalization policy
would couple two independent contracts. Keep them separate unless a common invariant can be named and checked.
