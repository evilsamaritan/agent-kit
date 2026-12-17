# Choosing a transformation

Identify the decision or dependency to remove. Read the relevant group and consider both directions.
The operations below adapt the [refactoring catalog](https://refactoring.guru/refactoring/techniques) to functions,
records, modules and types. Use the simplest form the codebase supports. An operation that changes a supported
contract needs a separate decision and migration. A situation names a structure. A wrong result that is already
visible is a defect for [review](../../review/SKILL.md), fixed as a separate behavior change.

## Contents

- [Mechanics of frequent moves](#mechanics-of-frequent-moves): extract a function, give tangled locals one context,
  move a function, merge near-duplicates, replace a type switch, collapse a layer
- [Functions](#functions): extract, inline, split temporaries, one context per run, substitute an algorithm
- [Placement](#placement): move a function or field, extract or inline a unit, hide or remove delegation
- [Data](#data): encapsulate, value types, references and values, derived copies, categories and variants
- [Conditions](#conditions): decompose, consolidate, guard clauses, dispatch, neutral values, assertions
- [Interfaces](#interfaces): rename, parameters, query and command, construction, failure reporting
- [Generalization](#generalization): pull up, push down, shared steps, delegation instead of inheritance

## Mechanics of frequent moves

Each step leaves code that passes the distinguishing check. Run the check after every step, not only after the
risky ones. Undo a failing step instead of patching it.

### Extract a function

1. Name it by its answer or effect, not its steps: `monthlyRevenue`, not `loopAndSum`. A comment heading the block
   is often the name.
2. Locals the block only reads become parameters. A local it writes and the caller reads later becomes the result.
3. With two or more such results, split temporaries or replace one with a query first. If they stay tangled, give
   them one invocation context (next move). Do not return a tuple of the caller's locals.
4. Replace the block with the call inside the same guard.

### Give tangled locals one invocation context

When every step reads and writes the same locals, an extracted step would need them all as parameters. Create the
context per call; the locals become its fields and the steps extract without parameters. Two concurrent calls get
two contexts.

```ts
function price(order: Order) {
  return new PriceCalculation(order).compute()      // or a closure created per call
}
class PriceCalculation {
  private base = 0
  private discount = 0                              // were locals of price()
  constructor(private readonly order: Order) {}
  compute() { this.applyBase(); this.applyDiscount(); return this.base - this.discount }
}
```

### Move a function to the owner of its data

1. Move the data first, or together with every writer.
2. If only part of the function uses the other concept, extract that part first.
3. Copy it to the owner and adapt it to the owner's fields.
4. Migrate callers in the same step, then delete the old function. A temporary delegate only under the bridge condition in [moves](../../development/references/moves.md#the-moves).

```ts
// before: Account.overdraftCharge computes from this.type and this.daysOverdrawn
// after: callers use account.type.overdraftCharge(days); Account.overdraftCharge is deleted
```

### Merge near-duplicate siblings

1. Give the copies one signature.
2. Extract each differing step into a function with the same name in every copy until the rest is identical.
3. Move the identical rest to the shared owner; each sibling supplies only its step.
4. If more than a few steps differ or callers skip steps, the algorithm is not shared: keep the copies.

```ts
// textStatement and htmlStatement differed only in how they rendered the body
const statement = (customer: Customer, renderBody: (customer: Customer) => string) =>
  header(customer) + renderBody(customer) + footer(customer)
const textStatement = (customer: Customer) => statement(customer, textBody)
const htmlStatement = (customer: Customer) => statement(customer, htmlBody)
```

### Replace a type switch with variants

1. Give each variant the operation, returning its current branch.
2. Route one case at a time to the variant and check after each.
3. Delete the empty switch. Only construction and decoding name the variants.

```ts
// before: fee, label and limits each switch on method.kind
function fee(method: Method, amount: number) {
  switch (method.kind) { case 'card': return amount * 0.02; case 'transfer': return 1 }
}
// after: each variant answers for itself; the decoder is the one place that names every kind
const card: PaymentMethod = { fee: (amount) => amount * 0.02, label: 'Card' }
const transfer: PaymentMethod = { fee: () => 1, label: 'Bank transfer' }
```

### Collapse a layer or hierarchy

Choose the side to keep, move each remaining member across, update references and delete the empty unit.

## Functions

| Situation | Move | Check or limit |
|---|---|---|
| An expression hides a domain distinction. | Extract a variable named for the answer. | Evaluate it at the same point, including inside any guard. |
| A local name restates a single obvious expression. | Inline the temporary. | Preserve reads of mutable inputs and the number of evaluations. |
| One local holds unrelated answers over time. | Split the temporary by meaning. | Keep an accumulator together if every step refines the same result. |
| Reassignment obscures which input the code observes. | Introduce a local for the transformed value and keep the parameter intact. | Check aliases and intentional mutation of the caller's data. |
| A stored intermediate is repeatedly recomputed in inconsistent ways. | Replace the temporary with a query for that answer. | Retain a snapshot if inputs can change between reads or the work is expensive. |
| A block makes a distinct decision with identifiable inputs and outputs. | [Extract a function](#extract-a-function) and name its result or effect. | If the caller still makes half the decision, move that part too or keep the block intact. |
| A helper adds a hop and no useful distinction. | Inline the function where its behavior is clearer. | Check indirect callers, recursion, deferred work and overrides. |
| The steps of one calculation read and write the same many locals, so no step extracts alone. | [Give the operation its own context](#give-tangled-locals-one-invocation-context), created per call. | Two simultaneous runs must remain independent. Avoid shared scratch state. |
| A simpler algorithm exists for exactly the same problem. | Substitute the algorithm behind the existing entry. | Compare ties, ordering, empty input, precision and failures. Measure performance if it motivates the move. |

## Placement

| Situation | Move | Check or limit |
|---|---|---|
| One decision mostly uses another concept's information. | [Move the function](#move-a-function-to-the-owner-of-its-data) to the owner of the answer. | Verify dependency direction and the remaining inputs. Keep cross-domain coordination at its boundary. |
| A value is updated and validated with a different group of facts. | Move the field with its initialization and all writers, before the functions that use it. | Trace persistence, resets and old readers. A remote consumer alone does not determine ownership. |
| A unit mixes independently changing responsibilities. | Extract a cohesive unit with its inputs, rules and dependencies. | Name a change that now touches only the new unit. |
| Two fragments cannot change independently. | Inline the smaller unit into the responsible one. | Check for a separate lifetime or enforced boundary before merging. |
| Clients navigate internal structure to ask the same question. | Hide delegation behind the answer the clients need. | Avoid reproducing the entire internal interface. |
| Clients pass through a layer that adds no protection or meaning. | Remove the intermediary and call the supported entry directly. | Preserve validation, authorization, retries and instrumentation. |
| A dependency lacks a single operation. | Write a local function over its public contract. | Verify that the installed dependency does not already provide the operation. |
| The missing behavior spans a coherent set of operations. | Introduce a local extension or adapter. | Isolate translation at the boundary. Check error mapping and upgrades. |

Use [the placement workflow](../../development/workflows/organize.md) when the request covers a tree.

## Data

| Situation | Move | Check or limit |
|---|---|---|
| External callers mutate a field without enforcing its constraints. | Encapsulate the field and expose valid updates. | Check all writers, including deserialization. |
| Internal writes bypass the same constraints. | Route internal writes through the same operation. | Verify initialization order and avoid reentering observers. |
| An untyped value carries units, precision or validation rules. | Introduce a value type or validated representation. | Make it immutable, with equality by content. Keep the external encoding stable and test boundary values. |
| Copies must follow the same live identity. | Replace independent copies with a reference to the canonical record. | Verify sharing scope, lookup failure and eviction. |
| Holders share one mutable object although each needs only the value it received. | Replace the reference with an immutable value or snapshot. | Verify equality and which updates each reader should see. |
| Positions in a sequence have distinct meanings. | Replace the tuple with named fields internally. | Preserve positional order in external formats. |
| A view stores its own copy of domain data and keeps it in step by hand. | Give the data one owner outside the view and derive the view from it. Keep a separate draft only for unsaved edits. | For a draft, define save, cancel and concurrent update behavior. |
| Repeated reverse lookups are a measured problem. | Add a reverse index maintained by the same update. | Exercise create, reassignment, deletion and rollback. |
| A reverse link creates stale data or cyclic updates. | Remove it and derive the reverse lookup when needed. | Check cost and ownership of the remaining link. |
| A literal encodes a policy. | Name the value and its unit at the policy owner. | Equal values can represent unrelated policies. |
| Exposed collections permit invalid edits. | Expose a read view or snapshot with explicit update operations. | Verify order, duplicate handling, mutation through aliases and snapshot freshness. |
| A raw tag only classifies data. | Introduce a bounded category and convert at the input boundary. | Decide how unknown external tags round-trip. |
| A stable kind selects different behavior. | [Move behavior to the corresponding variant](#replace-a-type-switch-with-variants). | Keep one decoding point and preserve unsupported cases. |
| Behavior changes during the lifetime of an entity. | Select an operation or state-specific implementation when the state changes. | Preserve legal transitions and current work in flight. |
| Variants differ solely in fixed values. | Replace specialized implementations with data fields. | Keep meaningful validation and type distinctions. |

## Conditions

| Situation | Move | Check or limit |
|---|---|---|
| A predicate mixes several business questions. | Decompose the condition into named decisions. | Preserve short-circuit order, especially nullable reads. |
| Several guards represent the same rejection. | Consolidate equivalent conditions. | Preserve which error wins and which checks execute. |
| The same fragment runs in each branch. | Move it before or after the decision. | Check early returns, thrown errors, cleanup and observations of intermediate state. |
| A flag exists only to stop scanning. | Replace it with direct loop exit or a search operation. | Preserve the first versus last match and post-loop work. |
| Nested checks obscure the normal case. | Use guard clauses for exceptional exits. | Keep balanced alternatives together and cleanup on every exit. |
| Dispatch duplicates variant rules. | Delegate the varying part to the selected implementation. | Compare with an exhaustive local decision using [variation](../../development/references/variation.md). |
| Absent input has a valid neutral behavior everywhere. | Supply an explicit neutral value or implementation. | Keep absence visible when it means failure, missing permission or unknown state. |
| A branch handles a state the contract rules out. | Express the invariant with a checked precondition or assertion. | Establish the guarantee first. Reject invalid external input at its boundary. |

## Interfaces

| Situation | Move | Check or limit |
|---|---|---|
| A caller would infer the wrong result, units, scope or effect. | Rename the operation using established vocabulary, by its result rather than its steps: `loopAndSum` → `monthlyRevenue`, `dt(d1, d2)` → `daysBetween(start, end)`. | Read it at real calls. Preserve protocol keys, external names and dynamically resolved entries. |
| Clients repeatedly supply information the operation cannot otherwise obtain. | Add a required input at its real source. | Check every caller and avoid implicit fallback policies. |
| An argument has no effect. | Remove the parameter and migrate callers. | A discarded argument expression may itself have effects. Check external and indirect calls. |
| Reading an answer also changes state. | Separate the query from the command. | Keep atomic operations such as claiming the next job indivisible. |
| Functions differ only by a meaningful input. | Parameterize that input. | Each caller should still express intent without knowing the implementation. |
| A flag selects unrelated commands. | Give each operation its own named entry. | Keep one entry for a genuine boolean input. |
| Callers unpack the same stable value. | Pass the value as a whole. | Check whether that exposes an unnecessary dependency or live mutable data. |
| The receiver already owns the answer. | Replace the redundant argument with a local query. | A caller may intentionally supply a historical snapshot. |
| Inputs have a joint invariant. | Introduce a parameter object or record that represents it. | Require valid combinations at construction. Move computations callers repeat on those fields into it (`range.contains(date)`). Avoid a bag of optional fields. |
| A value should only be set at creation. | Remove unrestricted updates and require it at construction. | Check hydration, copying, legitimate transitions and writes through a shared nested object. |
| A helper is exposed beyond its consumers. | Narrow visibility or remove the entry when unused. | Check bindings, generated references and external contracts first. |
| Creation requires selection or validation. | Use a named factory for that choice. | Preserve failure timing, identity, lifetime and cleanup. |
| Failure is reported by a return code that each caller must remember to check. | Convert the code to the local failure mechanism behind a boundary. | Preserve the public error channel, retry classification and rollback. |
| An expected outcome is recovered through an exception. | Test the precondition or return an explicit outcome. | A condition may change between check and use. Retain the atomic failure path. |

A query that also writes:

```ts
// before: a retry, a prefetch or a second render marks the user seen again
function getUser(id: UserId) { const user = users.get(id); user.lastSeenAt = clock.now(); return user }
// after: the read is safe to repeat; the write happens where a visit happens
function getUser(id: UserId) { return users.get(id) }
function markSeen(id: UserId, at: Instant) { users.update(id, { lastSeenAt: at }) }
```

## Generalization

| Situation | Move | Check or limit |
|---|---|---|
| Every member owns the same data with the same lifetime. | Pull the field into the common representation. | Shared definition must preserve per-instance identity. |
| Every member implements the same rule. | Pull the operation into the shared owner; for near-copies, [make them identical first](#merge-near-duplicate-siblings). | Compare preconditions, edge cases and reasons to change. |
| Every member initializes the same invariant. | Factor out common construction. | Preserve dependencies and avoid calling unfinished members. |
| Only a subset needs a value. | Push the field down to those variants. | Check serialization and whether absence was observable. |
| Only a subset supports an operation. | Push behavior down to the capable variants. | Migrate callers of the old promise. |
| A coherent subset has its own rules. | Extract a specialized variant. | Prefer data when only values vary. |
| Several implementations share a stable contract and behavior. | Extract their common implementation. | Ensure every member can honor the shared contract. |
| Consumers need the same capability through different implementations. | Extract the narrow interface those consumers use. | Check semantics of errors, timing and cancellation across implementations. |
| An intermediate level adds no behavior or constraint. | [Collapse the hierarchy](#collapse-a-layer-or-hierarchy). | Check type identity, discovery and external names. |
| A sequence is fixed but particular steps vary. | Factor the sequence into one operation that takes the varying step: `statement(customer, renderBody)`. | Verify ordering and failure cleanup. Split it again if callers must bypass steps. |
| Specialization exposes invalid operations. | Replace inheritance with delegation to the needed capability. | Preserve observable dispatch and resource ownership. |
| A forwarding implementation genuinely satisfies the entire base contract. | Consider direct specialization instead of forwarding. | Prove substitutability and check that future base behavior should propagate. Otherwise retain delegation. |

Delegation instead of an inherited contract the subtype cannot keep:

```ts
class Stack<T> extends Array<T> {}                  // before: callers can sort or splice a stack
class Stack<T> {                                    // after: only what the contract promises
  #items: T[] = []
  push(item: T) { this.#items.push(item) }
  pop() { return this.#items.pop() }
  peek() { return this.#items.at(-1) }
}
```
