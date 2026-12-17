# Alternatives to a local rewrite

Use this when the direct move still leaves a concrete problem. Check whether a mechanism already implements the
behavior. Choose by what must vary independently. The [collaboration guide](../../development/references/collaboration.md)
owns how the patterns work. This comparison tests whether introducing, retaining or removing one helps.

Start from the signal you see in code. A pattern is a candidate only when the cheaper shape in the last column fails
for a case you can name. Placing a variant's knowledge on the variant, and registering each variant once at the
composition root, need no such case ([variation](../../development/references/variation.md)). [Worked choices](#worked-choices)
show the cheaper shape winning.

## Contents

- [Creation and structure](#creation-and-structure)
- [Behavior](#behavior)
- [Data, types and transformations](#data-types-and-transformations)
- [Worked choices](#worked-choices)
- [When the choice belongs to architecture](#when-the-choice-belongs-to-architecture)

## Creation and structure

| Signal in code | The change must allow | Candidate | Try first or prefer when simpler |
|---|---|---|---|
| A `switch` or `if` picks a concrete class at several call sites, or a test cannot replace what a routine creates. | A caller to vary construction without knowing the implementation | Factory Method | Pass a creation function. Bind a ready value if lifetime allows. |
| The same environment check (platform, theme, provider) repeats for each related object, and a mixed pair can be built. | A compatible group of implementations to vary together | Abstract Factory | Construct the group once at the composition boundary. Check whether invalid combinations really exist. |
| Calls pass `undefined` or `null` by position for unused options, or an object is used before a required setter ran. | Several construction steps with intermediate constraints | Builder | Use a validated input record when all inputs are available at once. |
| Call sites copy a configured object field by field, and a later field is missing from some copies. | New instances to start from a costly configured example | Prototype | Construct from immutable settings. Check for accidental sharing in a copy. |
| Domain code reads a static or module-level instance, and tests reset it between cases. | A single identity within a defined scope | Singleton | Supply one owned instance per scope. Verify isolation between sessions and tests. |
| Each caller converts the same external shape, units or error codes. | One consumer to use an incompatible interface | Adapter | Convert once at the edge. Preserve failures, cancellation and ownership in both directions. |
| Names combine two dimensions (`PdfInvoice`, `CsvInvoice`, `PdfReceipt`), and a new value on either side adds a row of types. | Two independent dimensions to combine without paired specializations | Bridge | Pass one operation if that is the only dimension that varies. |
| Callers test leaf or group before each operation. | Groups and leaves to support the same operations | Composite | Traverse the tree directly if grouping changes semantics, ordering or permissions. |
| Logging, retry, metrics or authorization is copied around the same call at several sites, slightly differently. | One behavior to wrap another under the same contract | Decorator | Use an explicit call when order dominates. Check whether retry wraps logging or logging wraps retry. |
| Callers import several internal parts to repeat one common sequence. | Clients to avoid coordinating internal steps | Facade | Expose the owner's existing operation if it already enforces that order. |
| A memory profile shows many identical immutable objects. | Many instances to share costly immutable data | Flyweight | Measure retention first. Keep identity and mutable state local. |
| The same lazy initialization, permission check or cache lookup precedes every call to one object. | Access to be deferred or controlled transparently | Proxy | Prefer an explicit boundary when remote failure, cost or permission changes what callers must handle. |

## Behavior

| Signal in code | The change must allow | Candidate | Try first or prefer when simpler |
|---|---|---|---|
| Callers choose an algorithm by kind, and the algorithms need different inputs or dependencies, not only different numbers. | Interchangeable ways to answer one question | Strategy | Pass the calculation directly. Keep a single closed decision local. Use a record when only values differ. |
| A producer imports each consumer and calls it; a new consumer edits the producer. | Independent reactions to a published fact | Observer | Call a known receiver directly if ordering or its reply matters. Check replay and disposal. |
| The same `switch` on status appears in several operations, and an illegal transition such as cancelling a shipped order is reachable. | An entity's legal operations to change with its phase | State | Use an explicit transition table for a small finite protocol. Derive values that need no memory. |
| Undo replays operations backwards by hand, history stores strings, or a queue or retry needs the call as data. | Work to be scheduled, recorded or undone | Command | A direct call suffices for immediate execution. Check duplicate delivery and whether undo is valid. |
| The same multi-step routine is copied with one step different. | A fixed sequence with replaceable steps | Template Method | Compose steps explicitly when valid sequences differ. |
| A caller hard-codes a cascade of `canHandle` checks, and the handler set or order varies by configuration. | Each stage to handle or forward a request | Chain of Responsibility | Use a fixed pipeline if every stage runs. Check what happens when nobody accepts it. |
| Callers index into a collection's internal array, or each writes its own walk over the same tree. | Consumers to traverse without knowing storage | Iterator | Reuse existing traversal. Preserve laziness, invalidation and release on early exit. |
| Components hold references to many peers and update each other directly. | Several peers to coordinate through one protocol | Mediator | Identify the owner of the joint decision first. Avoid concentrating unrelated policies. |
| Undo code reads and writes another object's private fields. | A previous state to be restored | Memento | Retain the original immutable value. A snapshot cannot undo an external effect. |
| Each new operation adds another branch on node kind over the same stable node set. | Operations to grow independently over a stable set of variants | Visitor | Use a closed exhaustive decision where supported. Trace the cost of changing the variant set. |
| The same small expression syntax is parsed ad hoc in several places. | A real expression language to evolve | Interpreter | Prefer a small validated data table until nested, composable expressions are required. Past a few grammar rules, use a parser library or generator. |

## Data, types and transformations

Select the project's idiom for each operation. Check the installed language version, public representation and
actual calling convention. A runtime input still needs validation when an internal type excludes the bad value.

| Problem | Local transformation | Counterexample to test |
|---|---|---|
| Several flags permit an impossible combination | Name the alternatives with a tagged union or equivalent and handle each case explicitly. | A previously persisted unknown variant still needs decoding. |
| Two IDs or units are interchangeable by mistake | Give the values distinct domain types, using nominal wrappers or brands when available. | An unchecked conversion can hide the same mistake. |
| Operation order is constrained | Encode the phase in a value, a staged builder or a type parameter when callers can know it. | A remote event can change the phase between validation and execution. |
| Generic code depends on a capability | Constrain it to the operations used. Replace complex type-level branching with concrete variants if clients cannot predict the result. | Compare actual calls including inference, missing values and the error path. |
| Absence and failure produce the same fallback | Distinguish an optional result from an explicit failure. Preserve the cause during composition. | A denied request and a successful empty result can look alike to the caller. |
| A computation writes into its inputs | Separate a pure decision from the effect and return a value or immutable update. | Preserve identity contracts, atomicity and the original evaluation time. |
| A loop transforms or aggregates values | Use map, filter or a fold when the steps read directly. Keep a loop for early exits or coordinated state. | Compare traversal count, short circuits and order of effects. |
| The same operation is configured repeatedly | Compose functions, pass an operation or bind fixed inputs once. | A value captured at construction can become stale. Keep changing inputs explicit. |

The first and fourth rows in code:

```ts
// flags allow isLoading && isError, or data next to an error
type Load = { isLoading: boolean; isError: boolean; data: User | null }
// each phase carries only what it has
type Load = { status: 'loading' } | { status: 'loaded'; data: User } | { status: 'failed'; error: Error }

// any in, any out: callers lose the element type and can pass the wrong id
function findById(items: any[], id: any): any
function findById<T extends { id: Id }>(items: readonly T[], id: Id): T | undefined
```

## Worked choices

**Shipping cost by method.** A `switch` over standard, express, overnight and free returns `weight * rate + fee` with
different numbers. The methods differ only in values: one record per method and one calculation. Four strategy types
would add a type and a registration per method for two numbers. Give a method its own function when its calculation
differs, for example a carrier quote that needs a network client. Check: a fifth method is one record.

```ts
const SHIPPING = {
  standard: { rate: 1.2, fee: 0 },
  express: { rate: 2.5, fee: 5 },
  overnight: { rate: 4, fee: 15 },
  free: { rate: 0, fee: 0 },
} satisfies Record<ShippingMethod, { rate: number; fee: number }>
const shippingCost = (method: ShippingMethod, weight: number) =>
  weight * SHIPPING[method].rate + SHIPPING[method].fee
```

**An address with six fields.** All fields are known at the call. A validated record that rejects an empty recipient
or a malformed postal code at construction is enough: `Address.of({ recipient, street, city, postalCode, region,
country })`. A builder adds steps and a partly built value with nothing to stage. Use one when choices arrive at
different times or one step depends on an earlier one.

**Email after an order.** Moving the confirmation email from the order routine into an `order.fulfilled` listener
changes behavior: a mail failure no longer fails the order, nothing reports it, and a listener registered late misses
the event. Keep the direct call when the order's result must reflect the email. Publish an event when the reaction is
independent and its delivery, retry and failure owner are defined.

```ts
await orders.fulfil(order)
await mailer.sendConfirmation(order)      // the order's caller sees a mail failure
// versus bus.on('order.fulfilled', sendConfirmation): who retries, and who hears that it failed?
```

## When the choice belongs to architecture

| Decision that exceeds a local change | Compare with the existing contract |
|---|---|
| A view, presenter, controller or view model would take over domain state | Locate the writer and the direction of updates. A view that decides from raw fields (`if (account.status === 'premium') showBadge()`) holds a rule the model or a selector should answer. Use [frontend](../../frontend/SKILL.md#decision-tree--who-owns-this-state) for UI state and [module design](../../architecture/references/module-design.md#state-and-invariant-ownership) across modules. |
| A layer, dependency boundary, port or adapter would move | Trace one request in each direction and compare [layered, clean and hexagonal designs](../../architecture/references/architecture-patterns.md). |
| A local call would become an event or service call | Account for delivery, partial failure and lifecycle in [application styles](../../architecture/references/architecture-patterns.md). |
| A repository, transaction owner or separately maintained read model would be introduced | Establish consistency and recovery requirements before considering [repository, unit of work or CQRS](../../architecture/references/integration-patterns.md). |

A pattern is useful only if the resulting calls and ownership are clearer for a demonstrated change.
