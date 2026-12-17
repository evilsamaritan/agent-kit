# Make a Change

Use this workflow to build a feature, fix a bug, refactor, or migrate code. Each step names what to establish before moving on; a routine change passes through them in minutes.

## Contents

- [1. Read the request and the code](#1-read-the-request-and-the-code)
- [Fix: reproduce before changing](#fix-reproduce-before-changing)
- [2. Name owners, families, and assumptions](#2-name-owners-families-and-assumptions)
- [3. Choose the response](#3-choose-the-response)
- [4. Implement](#4-implement)
- [5. Verify](#5-verify)
- [6. Report](#6-report)

## 1. Read the request and the code

1. State the outcome and how it will be verified.
2. Follow the affected call and data paths in code: entry point, owner of the state and rules, consumers, recovery paths. Folder names and file names are hints, not evidence.
3. Apply [before writing](../references/readability.md#before-writing). Check the existing operation with a real example and a boundary case. Reuse it when the contracts match.

Pick the mode:

| Mode | Trigger | Output |
|---|---|---|
| Build | new behavior | code and tests at the owner |
| Fix | a defect report, failing check, or trace | a reproduction, the cause corrected at its owner, a regression check, a note on siblings |
| Refactor | structure changes, behavior does not | restructure what the change writes with the [move procedure](../references/moves.md); a separate design problem goes to [refactoring](../../refactoring/SKILL.md) |
| Migrate | a contract or dependency changes upstream | reversible steps with breaking points marked |

### Fix: reproduce before changing

A fix without a reproduction is a guess. Before editing:

1. **Reproduce reliably.** Turn the report into a command, test, or script that fails the same way every run. For an intermittent failure, find what varies — timing, order, data, environment — and pin it until the failure is deterministic or its rate is measured.
2. **Minimize.** Remove input, steps, and configuration until each remaining part is needed for the failure.
3. **Bisect when the cause is unknown.** By commit when it used to work, by input or configuration when it never did. Instrument (logs, assertions, a debugger) at the boundary where correct state first becomes wrong.
4. **State a falsifiable hypothesis** — "the cache is read before the owner writes it" — and the observation that would disprove it. Test it before changing code.
5. **Turn the reproduction into the regression check** at the owner of the corrected behavior; it fails before the fix and passes after.

If the failure cannot be reproduced, report what was tried and the evidence gathered; do not ship a speculative fix as a confirmed one.

## 2. Name owners, families, and assumptions

Before the first edit, write down — in the plan or the working notes:

- the owner of each operation and each piece of state the change touches;
- every family the change branches on or adds a member to, and whether it is open or closed (decision tree in SKILL.md), with the evidence;
- assumptions that would change the structure if wrong, such as "the set of providers grows" or "one session per user".

**G1 — home before writing.** Write the placement table before the first edit when the change adds a file, a folder, an exported declaration, or a declaration whose concept differs from its file's. For one private declaration in its obvious home, name the home in one sentence. A change that adds none of these skips the table. The table looks like this:

```text
| Declaration        | Concept       | Home                                   | Why                                         |
| Refund             | refund        | src/refunds/refund.ts (new folder)     | describes a refund; orders only start one   |
| approveRefund      | refund        | src/refunds/refund.ts                  | operation on the refund's state             |
| REFUND_WINDOW_DAYS | refund policy | src/refunds/refundPolicy.ts (new file) | a rule of refunds, not of orders            |
| startRefund        | order         | src/orders/order.ts (existing file)    | the order's operation that creates a refund |
```

The home is an existing file, a new file, or a new folder. Choose it by running the [container check](../references/organization.md#container-check) on the candidate: if writing there would fail a test, the home is a new file or folder, and creating it is the first step.

Ask about an assumption only when it changes scope, a public contract, or a hard-to-reverse decision and the code cannot answer it. Otherwise proceed and report it. When the requirements conflict or are missing and the code cannot settle them, use [grill-me](../../grill-me/SKILL.md) before the first edit.

## 3. Choose the response

Respond by the [proportion table](../SKILL.md#proportion); the cues for each row and the option format are in [proportion.md](../references/proportion.md). A restructuring step follows the [move procedure](../references/moves.md); how far it goes is in [how far a change restructures](../references/organization.md#how-far-a-change-restructures).

## 4. Implement

- Follow the core rules in everything the change adds or modifies.
- For a new member of a family, put its behavior, presentation data, and codec with the member and add one registration. For a new operation over an open family, add it to each member or to a named capability; for a closed family, add an exhaustive dispatch with no default.
- Follow local conventions; do not copy a local pattern that breaks a core rule — note it for the report.
- Keep the diff to the task. Cleanup the task does not need is proposed, not done.

**G2 — container check after each portion.** Write in portions: one concept's declarations, one function, one file. After each portion, before the next, run the [container check](../references/organization.md#container-check) on the file and the folder you just wrote into — list the declarations, group them by the concept they name, read the folder's files against its phrase. Note a line only when the check finds a new concept or role:

```text
G2 src/orders/order.ts: refund types appeared → restructure into src/refunds/refund.ts
```

When the line says restructure, do it now: a separate behavior-preserving step, checks green, then continue the feature. Appending to the file that happens to be open is the default failure this gate exists for.

## 5. Verify

- Run what can be run: tests, type checks, linters, and the changed behavior itself the way its consumer meets it. The zone skill says how in its environment.
- New logic gets a test that fails when it breaks, and each new or changed test is watched failing once (break the behavior, run the test, restore): [test rubric](../../testing/SKILL.md#ai-generated-tests--review-rubric). In a fix, the reproduction is this check.
- If a family changed, run an [extension trace](trace.md).
- Read the finished change as a caller using [after writing](../references/readability.md#after-writing). Simplify what you just wrote, recheck affected behavior and review the result against the core rules.
- For each pattern, cache, or layer the change adds, check its [failure signals](../references/collaboration.md#pattern-failure-signals) and the [anti-pattern table](../../refactoring/references/smells.md#when-several-smells-form-an-anti-pattern).
- **G3 — container evidence.** For every folder that gained a file and every file that gained a declaration: the folder's files and phrase, the file's top-level declarations grouped by concept and its one-line description. For other touched containers, one line: "unchanged structure". Gather them from the code as it is now (listing, outline, search), not from the plan. A failure is fixed before reporting, or reported as a known violation with its reason.

## 6. Report

1. What changed and why, in one or two sentences.
2. Files touched, each with a word on the change.
3. The placement table (G1), when the change added declarations, and the container evidence (G3).
4. Verification run, and what could not be run.
5. Assumptions, local core-rule violations found but not fixed, follow-ups.
6. Not built on purpose: each option or variant left out, one line with the trigger that would justify it (`Not built: pause and resume — add when the countdown must survive navigation`).
