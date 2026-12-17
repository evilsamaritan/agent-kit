# State, effects and lifetime

Use this when an operation can outlive a caller, more than one component reads the same state, or an error crosses
an ownership boundary. For a local calculation, start with [units](units.md).

## Locate the decision

For a single operation identify who admits work, owns its result, can stop it and observes its failure. Check
where these answers change across scopes such as a process, request, session or resource. A change to one scope
can invalidate a value captured at another.

| What looks like state | Decide by | Design to compare |
|---|---|---|
| A fact needed after the initiating caller disappears | Who can change it, and how readers learn of that change | Store one authoritative value. Keep the write and the invariant together. |
| A derived answer | Can a reader reconstruct it from current facts without losing history? | Compute at the owner. Memoize only with the full set of inputs and a bounded lifetime. |
| An edit, snapshot or historical value | Should a later change to the source affect it? | Give intentional divergence an explicit start, reconciliation rule and end. |
| A cached external result | Which identity, parameters and freshness rules define the entry? | Decide whether stale data is usable during refresh. Handle invalidation and identity changes explicitly. |
| A resource such as a stream, connection or scheduled job | Who acquires it and who can still access it on shutdown? | Keep the handle with its owner. Expose status or operations to consumers. |
| An event or notification | Does a late subscriber need current truth, every occurrence or one pending delivery? | Choose a current value, ordered events or an acknowledged deliverable. Compare startup with resubscription. |

A value can occupy more than one row. A cached object may have an authoritative revision, a draft and a derived
display value. A single mutable record cannot express independent lifetimes without a policy for reconciliation.

## Choose concurrency by intent

| Intent per key | Mechanism to consider | Limit |
|---|---|---|
| Later input replaces earlier work | Cancel or detach old work and accept only the current result. | Detaching a reader does not undo a remote write. |
| Every input matters in order | Serialize and bound the queue. | Define what happens to later inputs after failure or shutdown. |
| Repeated input while busy should have no further effect | Guard admission and record the start before another input can enter. | Check synchronous reentry and whether a second caller still needs a result. |
| Several callers need the same pending result | Share the operation by its full key and settle each waiter. | One leaving subscriber may have no right to cancel the operation. |
| Work is independent | Allow bounded overlap. Keep acceptance, failure and cancellation local to each key. | A single current token can accidentally discard work on another key. |
| Concurrent writers refine one value | Use the owner's transaction, serialized updates or a conditional write with a checked revision. | Recompute against fresh inputs on conflict. Never replay a nonrepeatable effect inside the retry. |

Identify the actual exclusion or acceptance guarantee. A framework can already enforce it. If two completions
can still reach the owner, check freshness at the last point that can change observable state. Include stale
failures, cleanup, pending indicators and reports. A guard around successful results alone can miss all four.

Example for several callers that need the same pending result:
`if (!cache.has(key)) cache.set(key, await load(key))` lets two callers miss together, load twice, and lets the
slower, older answer overwrite the newer one. Store the pending operation before the first await and drop it on
failure, so the next caller retries instead of receiving a cached rejection:

```ts
function get(key: string): Promise<Item> {
  let pending = cache.get(key)
  if (!pending) {
    pending = load(key)
    cache.set(key, pending)
    pending.catch(() => { if (cache.get(key) === pending) cache.delete(key) })
  }
  return pending
}
```

## Settle the operation

- A valid empty result, business refusal, cancellation, timeout, invalid input and unexpected failure can require
  different caller actions. Collapse them only when their observable contracts agree. Translate errors at the
  boundary where the caller's choices change. Preserve the underlying cause without leaking sensitive details.
  Example: `try { return await users.find(id) } catch { return null }` turns a database outage into "user not
  found". The outage alerts nobody, and a caller that creates the user on `null` duplicates it. Return `null`
  only for the not-found refusal, rethrow the rest with its cause, and let the request boundary log it once and
  answer with a message that names no table or stack frame.
  A fallback is allowed only for a dependency the contract marks degradable, with the degraded state visible:
  [fallback in code](../../reliability/references/patterns.md#fallback-strategies).
- A timeout can leave the outcome unknown. Check whether the effect may already have committed before choosing
  retry, reconciliation or an explicit failure. Account for nested attempts and the whole deadline with
  [reliability](../../reliability/SKILL.md#timeouts-retries-deadlines).
- Decide which owner records an attempt and which records the terminal outcome. Keep correlation across them.
  Specify who wakes remaining waiters if setup fails halfway or cleanup itself fails. Pair acquisition with
  release even when work is rejected after cancellation.
- Construct a stable dependency once at its actual lifetime. Supply a changing input per operation or pass
  a way to resolve it at that time. A long-lived component holding the first request's identity breaks isolation
  even if construction uses dependency injection. Check two owners with different identities.

## Worked case

An editor saves revision A, then B. B succeeds before A fails. Rolling back to the snapshot before A would erase
B. First inspect whether the writer serializes saves and whether the server orders commits. If overlap is
impossible, preserve that guarantee when moving the code. Otherwise decide whether stale replies can simply be
ignored or whether the server might hold an older revision. The latter requires a write contract or reconciliation.
A local sequence number alone cannot settle it.

Check the same sequence on two different documents, with one closed before completion. Compare the rendered
draft, committed version, outstanding operations and failure reports. For structural changes use
[equivalence checks](../../refactoring/references/equivalence.md) and for defects use
[risk checks](../../review/references/risk-checks.md).
