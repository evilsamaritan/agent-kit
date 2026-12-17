# Readability and simplicity

Use this before adding structure and when reading a finished change as a caller. Apply only the relevant tests.
These questions are shared by authors and structural reviewers. They need no extra report.

## Before writing

1. Name the smallest example that must work, an adjacent case that must keep working, and how to tell them apart.
   Follow the existing route from a caller to the owner. Check the project's rules and knowledge for each area the
   behavior crosses. A change to a reader can require a different writer, test fixture, configuration or registration.
2. Try removing a redundant step or changing an existing decision. Then check an existing project primitive,
   a built-in operation and installed dependencies. Verify the actual contract, including failure behavior.
   If none fits, write the smallest clear local solution. Justify a new dependency by the gap it closes.
   Typical miss: a count read from the repository skips the service above it that hides soft-deleted rows. Run a
   built-in on boundary inputs before it replaces local code: an address parser that accepts
   `@missing-local.com` is not a validator.
3. Read the intended call in its real context. Name the concept using the caller's vocabulary. Predict the result,
   effect, units and treatment of absence. Resolve a mismatch before building more code around the name.
4. For a new abstraction, identify the concrete distinction it hides and what changes independently. Apply
   [variation](variation.md) when behavior varies and [organization](organization.md) for placement.

## Compare complete solutions

- Check whether a configuration change, deleting a redundant step or using an existing operation satisfies the
  whole request. Include every affected consumer in the comparison. A short change that leaves adapters,
  duplicated validation or incompatible defaults at call sites can cost more than a change at the owner.
- Keep a value in its native representation until a real boundary needs conversion. Check precision, absence,
  units, ordering and public spelling on the way back. A nominal distinction is useful when it prevents a real
  mix-up. A chain of wrappers that always converts straight back needs a stronger reason.
- Remove a proposed module in thought. If several callers would regain the same difficult decision, the module
  earns its place. If one caller absorbs a direct expression and no contract moves, try it without the module.
  Compare changing the rule and replacing an implementation independently.
- Prefer the solution a reader can trace on both the normal and failure paths. Reject compressed expressions
  that hide short circuits, evaluation order, deferred work or cleanup. Keep meaningful intermediate names.
  Mark a material limit of a shortcut at the limit with the condition that ends it
  ([marking a kept limit](proportion.md#marking-a-kept-limit-or-decision)).

## After writing

| Read the change as a maintainer | Evidence to look for | Smallest useful response |
|---|---|---|
| Can I explain the normal path in order? | One operation crosses unrelated levels or a helper name hides a write. | Name the decision and put the steps in the order the reader needs. Preserve effect order. |
| Can I tell two siblings apart at the call site? | Names distinguish implementation details while hiding different outcomes. | Use the [domain distinction](names.md). Keep externally fixed terms at their boundary. |
| What if I remove this wrapper, option or intermediate value? | The caller stays equally simple and no invariant, lifetime, extension or boundary is lost. | Remove the redundant piece. Keep a single-use extraction that explains a real concept. |
| Did I add a cache, memo, pool or shortcut for speed? | No measurement shows the plain path is slow. | Remove it, or keep it with the measurement: it adds an invalidation, identity or lifetime rule ([performance](../../performance/SKILL.md)). |
| Where would I change this rule? | Several callers must agree, or changing one policy forces unrelated changes. | Consolidate that decision or split the independent ones. Compare actual callers first. |
| Does my diff show a [smell cue](../../refactoring/references/smells.md#cues-in-a-diff)? | A comment heading a block, a local reused for a second meaning, a flag argument, a kind test outside the decoder, a copied block with one edit. | Read the matching row. Act only on the evidence it lists. |
| What breaks if a step fails or is repeated? | A fallback hides failure, cleanup has no owner or more than one caller reports the same failure. | Trace the outcome to the observer and correct the responsible step. |
| Did I take a name from a dependency, loop a call per item, or leave unfinished code? | An import, option key or flag written from memory; a query inside a loop over loaded rows; a stub, debug output, commented-out code or skipped test. | Run the matching [risk-check rows](../../review/references/risk-checks.md#inputs-identity-and-state) on your own diff: dependency names, per-item work, [unfinished code](../../review/references/risk-checks.md#storage-and-visible-results). |
| Is the change complete? | A stale route, fixture, registration, configuration, test, document or consumer still describes the old contract. | Update affected sites within scope. Identify external work separately. |

Preserve validation, error handling, security, accessibility and observability. Removing a necessary boundary or
compressing several decisions into a clever expression makes the reader do more work. For a larger structural
problem, use [refactoring](../../refactoring/SKILL.md) to compare moves. Keep unrelated cleanup out of the change.

## Comments

Default to none. Keep a comment only for a fact that code and types cannot carry: an external constraint, an invariant, or a workaround with its removal condition. A comment never narrates the code, the task or the change history (`// added for ticket 42`). Delete commented-out code. A doc comment states caller-facing facts the signature lacks (units, special values, errors, side effects, ordering), not the types. A project comment policy overrides this default.
