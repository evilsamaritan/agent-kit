# Proving a refactor helped

## Select a comparison

| Risk | Before and after | Wrong rewrite the comparison should catch |
|---|---|---|
| Pure calculation | Run the same examples, limits, ties, missing inputs and invalid values through both versions. Compare exact outputs or a justified equivalence relation. | A new sort loses stable ordering or a default changes zero into absence. |
| Encapsulation or renaming | Exercise the public entry through a real consumer, including external keys, persisted values and registered names. | Internal references compile while a configuration still resolves the old key. |
| Stateful workflow | Compare ordered visible states and emitted work for the same input sequence. Include reset, replay and failure. | Final states match but an intermediate value triggers a second operation. |
| Deferred work | Control completion order, switch owner, stop and restart. Compare accepted results, pending work, failures, retries and cleanup. | A moved callback applies a stale result or leaves a waiter pending. |
| User interaction | Check rendered output, focus, layout, actions and recovery in affected states. | Removing a forwarding wrapper changes focus restoration or error containment. |
| Persistence or external effects | Use isolated fixtures and compare committed writes, failures, ordering, identity and duplicate handling. | A retry repeats an irreversible action. |

Choose the rows the transformation can affect. See [risk checks](../../review/references/risk-checks.md) for
specific failure paths. Prefer a check at the nearest stable consumer. Keep internal call counts out of expectations
unless multiplicity is itself part of the contract. For nondeterminism, control inputs or compare permitted outcomes.
If the old behavior is disputed, resolve the contract before pinning it as expected.

## Worked comparisons

### Moving initialization

A listener emits a notice only when a flag changes from false to true. The refactor moves the line that sets the
flag so it runs before listeners attach. Both versions end with the same flag. Compare the sequence rather than only
the snapshot.

```ts
store.subscribe(notifyOnPending); store.set({ pending: true })   // before: the listener sees false → true
store.set({ pending: true }); store.subscribe(notifyOnPending)   // after: no transition, no notice
```

| Input | Required observation |
|---|---|
| First start with a pending notice | Exactly one notice |
| Restart an observer after delivery | No duplicate |
| Start without a notice, then receive one | One notice after the transition |

Keep the transition if consumers require it. Alternatively represent pending delivery explicitly and verify all
three observations. Moving a dispatch out of a factory without considering subscription order can lose the notice.

### Combining similar operations

A report viewer replaces a pending preview when selection changes. An export continues after the viewer closes.
Both parse the same document. Trace rapid selection changes and closing the viewer during an export. Share the
parser if its format rules coincide. A common cancellation policy would change the export contract.

### Extracting a decision

A list, summary and quota calculation all check eligibility. An item being removed still appears in the audit list
and stops counting toward quota. Check a list containing only that item. If the summary counts quota, reuse the
quota answer there. Leave the audit list's inclusion rule separate. Now change the quota policy on paper.
Only its owner should change. Change the audit display order next. Quota behavior should remain untouched.

### Hoisting work out of a loop

Work that does not depend on the item moves out of the callback. It now runs once even for an empty list, so its
failure is no longer conditional. Check an empty list with a malformed input, not only a full one.

```ts
items.map((item) => item.price * parseRate(config.rate))   // before: never parses when items is empty
const rate = parseRate(config.rate)                         // after: throws on a malformed rate with no items
items.map((item) => item.price * rate)
```

## Completion evidence

- **Behavior:** give the baseline, the distinguishing scenario and the observed result. Say what could only be
  inspected. Without an executable baseline, limit claims to the evidence available.
- **Structure:** repeat the original maintenance task. Name which callers no longer know the rule, which old
  implementation disappeared and what remains necessarily separate. Include new indirection in the cost.
- **Tests:** once tests at the new entry cover the behavior, delete tests that pinned removed internals. Keep a
  second layer only where it catches a wrong result the entry tests cannot.
- **Scope:** separate incidental discoveries. If the cause survives under a new name or file, mark it unresolved.
