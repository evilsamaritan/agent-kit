# Collaboration: Patterns Between Units

Use this reference when choosing how units work together: wrapping an operation, varying a policy, adapting an external model, sequencing stages, reacting to facts. Select a pattern from the pressure it resolves. Start with a direct implementation, then add structure only when variation, lifecycle, ownership, or failure behavior requires it. Patterns that coordinate owners across modules or services — repository and unit of work, saga, transactional outbox — belong to `architecture`.

## Contents

- [Selection method](#selection-method)
- [Selection map](#selection-map)
- [Direct composition](#direct-composition)
- [Decorator and middleware](#decorator-and-middleware)
- [Strategy and policy](#strategy-and-policy)
- [Adapter and anticorruption layer](#adapter-and-anticorruption-layer)
- [Facade](#facade)
- [Factory and builder](#factory-and-builder)
- [State machine](#state-machine)
- [Pipeline and chain of responsibility](#pipeline-and-chain-of-responsibility)
- [Command and handler](#command-and-handler)
- [Observer and domain events](#observer-and-domain-events)
- [Specification](#specification)
- [Pattern combinations](#pattern-combinations)
- [Pattern failure signals](#pattern-failure-signals)

## Selection method

Before naming a pattern, write:

1. **Stable center** — operation, invariant, or contract that should remain stable.
2. **Variation** — behavior, representation, policy, lifecycle, or dependency that changes independently.
3. **Selection owner** — who chooses the variation and when.
4. **Composition semantics** — order, error propagation, cancellation, state, and side effects.
5. **Cost ceiling** — how much indirection or runtime machinery the problem warrants.

Reject a pattern when its contract is less clear than the repeated code, when only one hypothetical variant exists, or when it hides materially different semantics behind a false common interface.

For where variant knowledge lives and the shapes that keep a design open, read [variation.md](variation.md).

## Selection map

The simpler shape to try before each pattern, and worked choices where it wins, live in refactoring's [alternatives](../../refactoring/references/alternatives.md). This file owns how a chosen pattern works and how it fails.

| Problem signal | Candidate |
|---|---|
| orthogonal behavior wraps one operation | Decorator or middleware |
| an algorithm or policy varies by context | Strategy or passed-in function |
| an external model must not leak into the core | Adapter or anticorruption layer |
| many callers need one stable entry point | Facade |
| construction depends on runtime composition | Factory at the composition root |
| valid behavior depends on explicit lifecycle state | State machine |
| ordered independent stages transform work | Pipeline |
| one of several handlers may accept work | Chain of responsibility |
| an operation must be queued, retried, or audited | Command |
| independent consumers react to a completed fact | Domain event or observer |
| rules need semantic composition | Specification |

Composition is the default way to add orthogonal behavior. Inheritance fits only a genuinely substitutable hierarchy with stable variation.

## Direct composition

Direct calls, plain functions, and explicit object construction are the baseline. They minimize hidden control flow and are appropriate when behavior is stable and local.

Use a composition root to assemble dependencies and policies once:

```text
transport handler
  -> application operation
       -> domain policy
       -> storage port
       -> external-service port
```

Avoid service locators and implicit globals. They hide dependency and lifecycle ownership from both readers and tests.

## Decorator and middleware

```text
MeasuredClient(
  RetryingClient(
    AuthenticatedClient(
      TransportClient
    )
  )
)
```

Define:

- exact ordering and whether it is user-visible;
- which layer owns retries and idempotency;
- how errors are translated or preserved;
- whether wrappers may short-circuit;
- how context and cancellation propagate;
- how duplicate instrumentation or retry nesting is prevented.

Use middleware when a runtime already has a pipeline contract and the behavior is request-oriented. Use an explicit decorator when the semantic interface should stay independent of the runtime framework.

Avoid decorators when combinations create ambiguous semantics. Model an explicit pipeline or coordinator instead.

## Strategy and policy

The strategy contract should expose domain inputs and results, not the selection mechanism. Select strategies at a composition root or through explicit policy configuration.

Use a function for stateless behavior. Use an object when the strategy has identity, configuration lifecycle, resources, or related operations.

Avoid a strategy registry when a small conditional at the composition boundary is clearer and changes in one place.

## Adapter and anticorruption layer

This section covers adapters inside a module and at one integration point; an anticorruption layer between bounded contexts is an `architecture` decision.

Keep translation at the boundary. Translate both success and failure semantics, identity, time, units, optionality, and lifecycle—not only field names.

Avoid a one-to-one wrapper that exports the same vendor types and behavior. It adds navigation without insulation.

## Facade

Keep the facade thin in policy ownership: it may orchestrate cohesive operations but should not accumulate every unrelated capability. Split by consumer capability when the surface grows into a god interface.

## Factory and builder

Keep factories near the composition root. Avoid factories for one direct constructor and builders for a handful of clear required arguments.

## State machine

Define:

- finite states and their meaning;
- accepted/rejected events per state;
- guards and invariant checks;
- transition effects and atomicity;
- duplicate and out-of-order event behavior;
- terminal and recovery states.

Avoid spreading the same state transition across handlers, flags, and UI conditions. Avoid a state machine when one boolean with one owner expresses the whole lifecycle.

## Pipeline and chain of responsibility

A pipeline runs explicit ordered stages; each stage receives and returns a defined context/result. A chain allows a handler to process, reject, or pass work onward.

**Pipeline:** parsing → validation → enrichment → execution → presentation.

**Chain:** try local handler → delegated handler → fallback.

Define order, mutation, short-circuit, error, cancellation, and retry semantics. Prefer immutable or owned context between stages. If stages need unrestricted access to one shared mutable bag, module boundaries are being bypassed.

## Command and handler

A command represents an intention to ask one owner to change state. Its handler coordinates the use case and returns acceptance or rejection.

Commands are not facts. Name them imperatively (`SubmitOrder`); name events in past tense (`OrderSubmitted`). Avoid a generic command bus when direct typed calls provide the same decoupling with clearer navigation.

## Observer and domain events

Observers react to published changes. Domain events describe meaningful completed facts owned by the producer.

Specify delivery, ordering, duplication, compatibility, replay, privacy, and observability. In-process events still create hidden control flow; use direct calls when ordered collaboration is part of one use case.

Do not use events when the caller must know whether an invariant was accepted. Do not use a synchronous call merely because it is easy when the receiver is an independent observer of a completed fact.

## Specification

Avoid turning every `if` into an object. Ensure in-memory and query-backed interpretations preserve the same semantics, especially around time, nullability, and locale.

## Pattern combinations

Patterns commonly compose around one stable center:

```text
handler
  -> facade/use case
       -> state machine or domain policy
       -> storage port <- storage adapter
       -> domain event -> independent consumers

client contract
  <- tracing decorator
  <- retry decorator
  <- authorization decorator
  <- transport adapter
```

Explain the role of each pattern independently. If removing one pattern cannot be described without collapsing the whole design, the composition may be too entangled.

## Pattern failure signals

- Adding a case requires modifying every implementation and central dispatcher.
- A generic context object accumulates unrelated optional fields.
- Decorator/pipeline order changes correctness but is implicit.
- Events are used to make synchronous dependencies look decoupled.
- Factories, registries, or plugins exist for one implementation.
- A facade owns unrelated rules and state.
- A strategy interface has methods unused by most variants.
- An adapter keeps state, caches, retries, or applies business rules: it has become a second owner. Keep it to translation.
- A decorator or proxy exposes a different contract from the object it wraps, or changes that object's state instead of delegating.
- A command handler repeats a rule its target owns. The command carries the intent; the owner decides.
- Handlers chain through events (`OrderPlaced` → reserve stock → `StockReserved` → charge → `PaymentCaptured`): order and failure can no longer be read from the producer.
- Undo history or a shared cached instance holds live references a caller can still mutate.
- Leaves implement group operations such as `add` as no-ops or throws to fit a composite contract.
- The pattern name is offered as the rationale instead of a concrete force.

When these appear, revisit the invariant, variation axis, and owner before adding another layer.
