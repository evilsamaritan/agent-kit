# Diagnosing code smells

Use the row closest to the complaint. Test both explanations against the same behavior. The names come from
the conventional [code smell catalog](https://refactoring.guru/refactoring/smells). A class can also be a module,
a record with operations or a group of related functions. Translate the diagnosis to the project's vocabulary.

Rows state a structure, not a visible failure. When a wrong value already reaches a user or caller, that is a defect:
diagnose it with [review](../../review/SKILL.md) and fix it as a behavior change, separate from the refactor.

## Contents

- [Cues in a diff](#cues-in-a-diff)
- [Size and complexity](#size-and-complexity)
- [Variants and contracts](#variants-and-contracts)
- [Change patterns](#change-patterns)
- [Unnecessary structure](#unnecessary-structure)
- [Coupling](#coupling)
- [Testability](#testability)
- [Reading the signals together](#reading-the-signals-together)
- [When several smells form an anti-pattern](#when-several-smells-form-an-anti-pattern)

## Cues in a diff

A cue is a shape you can see in code you just wrote. It sends you to a row below; act only on the evidence that row
asks for. Counts alone are not cues.

| Cue | Question to settle | Row |
|---|---|---|
| You wrote a loader, retry, cache, timer, formatter, permission check or other mechanism. | Does the scope already make this decision? Search for the primitive it touches (the dynamic import, the storage key, the client, the constant), not for your function's name. | Duplicate code |
| A comment names the next block inside a function (`// validate`, `// build payload`). | Does the block answer one question from its own inputs? The comment is its function name. | Long method, Comments |
| One local is assigned twice with different meanings (`temp = perimeter` … `temp = area`). | Split it. A running total that refines one result stays. | Long method |
| An extracted helper needs most of the caller's locals, or returns several of them. | The block was not separable yet: split temporaries, form the missing value or keep the block. | Long parameter list |
| A boolean or string argument picks which job runs (`save(doc, true)`, `set("width", v)`). | Does each caller already know which job it wants? | Long parameter list |
| The same two or three values travel through several signatures (`start, end`; `amount, currency`). | Do they validate and change together? | Data clumps, Primitive obsession |
| A kind or type test outside the decoder or factory (`kind ===`, `instanceof`, `switch (x.type)`). | Is the family closed (one exhaustive decision at its owner)? If it is open, one branch in a consumer already breaks [`development`: variant knowledge lives with the variant](../../development/SKILL.md#core-rules); a second operation on the same family confirms it. | Switch statements |
| A field set for one phase and reset by hand in another. | Who can read it outside that phase? | Temporary field |
| An implementation that throws "unsupported" or does nothing for a promised operation. | Must callers know which implementation they hold? | Refused bequest |
| A reach through objects the caller does not own (`order.customer.account.tier`). | Which question is the caller asking, and who owns the answer? | Message chains, Feature envy |
| A function that reads more fields of an argument than of its own unit. | Whose rule is it? | Feature envy, Data class |
| A unit whose operations only forward to one other unit. | Does it check, translate, own a lifetime or keep a public entry? | Middle man |
| A copied block with one or two edits. | Same rule, same reason to change? Isolate the edited step before sharing. | Duplicate code |
| An option, hook, interface or type parameter with one implementation and one call value. | Is a second variation committed? | Speculative generality |
| A `catch` that logs and rethrows, or maps an error the layer above maps again. | Which layer decides what the failure means? | Scattered failure handling |
| A flag that only stops a loop (`let found = false`). | Exit directly or use a search; keep first versus last match. | [Conditions](techniques.md#conditions) |
| Special cases push the normal path into the last `else`. | Guard the special cases; keep equally normal branches balanced. | [Conditions](techniques.md#conditions) |
| The same absence check before each use of one value. | Is "nothing" a valid neutral case or a failure the caller must see? | [Conditions](techniques.md#conditions) |
| A clock, random source, global or environment read inside a calculation. | Pass it in so the decision can be reproduced. | [Units](../../development/references/units.md#pass-dependencies-in) |

The section comments are the names the blocks are missing:

```ts
function printOwing(invoice: Invoice) {          // after
  printBanner()
  printDetails(invoice, outstanding(invoice.orders))
}
// before: one body with `// print banner`, `// calculate outstanding`, `// print details` over each block
```

## Size and complexity

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Long method | Reordering one step requires understanding unrelated decisions or shared temporary values. | A single algorithm is easiest to audit in execution order. | [Name the decision, split the temporary, or give tangled locals one invocation context](techniques.md#mechanics-of-frequent-moves). |
| Large class | Different operations have disjoint dependencies and enforce unrelated constraints. | A cohesive protocol has many operations on the same invariant. | [Split by responsibility](techniques.md#placement). |
| Primitive obsession | Callers repeat parsing, unit conversion or validation, or interchange values of different meaning. | Values cross a simple transport boundary unchanged. | [Introduce a domain value](techniques.md#data). |
| Long parameter list | A plausible call swaps values or combines mutually exclusive options. | Independent required inputs are explicit at one construction site. | [Pass the whole value, let the callee query what it owns, or group a real record](techniques.md#interfaces). |
| Data clumps | The same fields travel, validate and change together across operations. | They coincide in one report and have independent lifetimes elsewhere. | [Group inputs](techniques.md#interfaces) around the shared constraint. |

The three moves for a long parameter list:

```ts
plan.withinRange(stay.low, stay.high)      →  plan.withinRange(stay.range)       // pass the whole value
discountedPrice(base, order.discount)      →  order.discountedPrice(base)        // the owner reads its own field
invoiced(start, end), overdue(start, end)  →  invoiced(period), overdue(period)  // a record that also answers period.contains(date)
```

## Variants and contracts

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Switch statements | For an open family, one branch in a consumer is enough. Otherwise: adding a supported kind requires rediscovering its rules in unrelated operations. | One decoder or exhaustive decision over a closed set. | [Separate dispatch from policy](techniques.md#conditions). |
| Temporary field | A field holds a value only during one phase: a preparatory call sets it and code resets it by hand afterwards, while the field lives as long as its owner. | A named phase owns the field and explicitly limits when it can be read. | [Move the field and its readers into a unit that exists only for that phase](techniques.md#placement), or use a neutral value. |
| Refused bequest | Callers must know which implementations ignore, reject or weaken a promised operation. | The contract explicitly describes optional capabilities and callers handle absence. | [Push the operation down to the variants that honor it, or delegate instead of inheriting](techniques.md#generalization). |
| Alternative classes with different interfaces | Several clients translate between different calls for the same operation. | Similar verbs hide different failure, ordering or consistency guarantees. | [Align or adapt calls](techniques.md#interfaces) after comparing behavior. |

A temporary field moved into the phase that owns it:

```ts
class Uploader { current?: File; progress = 0 }    // before: both outlive the upload they describe
class Upload { progress = 0; constructor(readonly file: File) {} }
const upload = new Upload(file)                     // after: created on start, dropped on finish
```

## Change patterns

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Divergent change | Changes to unrelated policies repeatedly edit the same unit for independent reasons. | The unit integrates the policies at a deliberate boundary. | [Separate the policies](techniques.md#placement). |
| Shotgun surgery | Changing one rule requires synchronized decisions in multiple locations. | A contract change legitimately updates consumers, translations, generated artifacts and tests. | [Move the decision](techniques.md#placement) while keeping consumers distinct. |
| Parallel inheritance hierarchies | Adding one variant requires matching variants in another family and manual pairing. | Two independent dimensions combine freely. | [Represent the pairing once](techniques.md#generalization). |
| Scattered failure handling | One failure is caught, logged or translated at several layers, or callers map the same error differently; one outage writes several error records. | A layer converts a protocol error into the caller's model at a real boundary. | Keep translation where the caller's choices change ([settle the operation](../../development/references/state-and-effects.md#settle-the-operation)). |

## Unnecessary structure

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Comments explaining the code | A comment carries a distinction the name, type or control flow obscures. | An external guarantee or surprising constraint cannot be inferred locally. | [Name the distinction](techniques.md#functions) and retain necessary context. |
| Duplicate code | Same business question, same edge cases and same reason to change, even with different syntax and names. Several places that each implement one policy (when to load, retry, cache or expire) are this smell even with no shared caller: the next change to the policy must edit every copy. | Independent policies happen to return the same answer today: the copies differ in trigger, key, lifetime or failure owner for a reason you can name. | [Make the copies identical step by step, then share the invariant](techniques.md#mechanics-of-frequent-moves). |
| Lazy class | Removing the layer leaves callers equally simple and the contract unchanged. | The layer enforces access, lifetime, compatibility or a dependency boundary. | [Inline the layer](techniques.md#placement). |
| Data class | Clients repeatedly reconstruct the same rule from raw fields. | A transport record, event or snapshot deliberately carries data only. | [Move the rule](techniques.md#placement) to the responsible concept. |
| Dead code | No reachable producer, registration or supported caller remains. | External clients, dynamic lookup, persisted data or generated registration still reach it. | [Retire the entry](techniques.md#interfaces) after proving reachability bounds. |
| Speculative generality | Every caller passes the same value or omits the option; an interface has one implementation and no caller uses it through the interface; a factory has one case; a flag is never set. Nobody can name the second variant the structure serves. | A committed contract requires the extension point. | [Collapse unused variation](techniques.md#generalization). |

## Coupling

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Feature envy | A caller gathers another concept's fields to reconstruct its decision. | A projection deliberately combines several domains. | [Extract the part that uses the other concept, then move it](techniques.md#mechanics-of-frequent-moves), or expose a narrow answer. |
| Inappropriate intimacy | Two units coordinate private representation or ordering and break when one changes. | They are private parts of one implementation with one lifetime. | [Encapsulate mutation](techniques.md#data) or merge the fragments. |
| Message chains | A caller knows a path through internal objects that changes under a stable question. | A public query pipeline composes independent transformations. | [Hide navigation](techniques.md#placement). |
| Middle man | Forwarding changes ripple through a layer that protects no property. | The layer checks permissions, isolates errors, translates protocols or preserves a public entry. | [Remove the forwarding hop](techniques.md#placement). |
| Incomplete library class | Clients each patch the same missing behavior of a dependency. | One specialized caller needs a single conversion. | [Adapt the dependency locally](techniques.md#placement). |

## Testability

| Signal | Evidence worth pursuing | Reason to keep it | First move to compare |
|---|---|---|---|
| Extracted for tests | A pure helper is tested while the defects sit in how its caller orders, guards or combines it; no test drives the operation a user triggers. | The helper is a rule with several callers whose combination is tested at the operation. | [Move the coordinating decision behind one operation](techniques.md#placement) and test through it. |
| Test reaches past the interface | A test imports a private file, mocks a sibling unit of the same feature or needs an export only tests use; it breaks on an internal change with unchanged behavior. | The internal unit has its own contract and consumers. | [Narrow visibility](techniques.md#interfaces) and assert through the public entry. |

## Reading the signals together

- **One rule in many places, many rules in one place.** List the decisions down one axis and the features that
  make them across the other. A repeated row suggests moving that rule. A column with unrelated decisions suggests
  splitting the owner. Establish which change each move would localize before doing either.
- **Search for companions before choosing a move.** A large unit usually comes with divergent change and
  duplicates; a long routine with section comments and long parameter lists; primitive values with data clumps;
  type switches with duplicate branches and parallel families; feature envy with message chains; shotgun surgery
  with duplicates and data clumps; refused bequest with temporary fields. Fix the decision the group shares;
  fixing one companion leaves the cause.
- **A vague name and a long parameter list.** Read two real calls. If the verb has different outcomes depending on
  a flag, separate the operations before naming them. A parameter object would hide the distinction.
- **Similar code with different lifetimes.** Compare trigger, key, cancellation, failure owner and last observer.
  Share a calculation if it matches. Keep scheduling separate if the answers differ.
- **A condition repeated at several callers.** Determine whether the owner briefly publishes an invalid value.
  If so, adding guards everywhere preserves the cause. Correcting a visible invalid transition is a behavior fix.

For split concepts, misleading folder names or an unnecessary layer of files, use the existing
[organization checks](../../development/references/organization.md#smell-catalog) and
[naming guidance](../../development/references/names.md). Reconstruct the dependency and call paths before
concluding that a file move would remove a decision.

## When several smells form an anti-pattern

The conventional name helps search and discussion; the check decides whether it applies.

| Observation | Check before recommending a move | First move to compare |
|---|---|---|
| A central object, record or module changes with every feature (god object) | Separate the policies it decides from wiring it merely connects. Group its operations by the dependency each uses; disjoint groups are separate owners. Trace two independent changes. | [Split by responsibility](techniques.md#placement) |
| Control bounces through tiny forwarding objects or tangled branches (poltergeist, spaghetti code) | Draw one path including early exits and error handling. Remove only hops that hide neither a decision nor a boundary. | [Inline the layer](techniques.md#placement) or [name the decision](techniques.md#functions) |
| A copied mechanism or preferred pattern appears everywhere (golden hammer, cargo cult) | Compare differences in inputs, guarantees and lifetime with the original use. Check what would be simpler if the pattern were removed. A factory for a type built once with fixed arguments is the typical case. | Remove the pattern or reuse the existing mechanism ([alternatives](alternatives.md)) |
| Old switches, unused infrastructure or unexplained constants survive many edits (lava flow, boat anchor) | Trace configuration, persisted data, consumers and operational controls. Find the guarantee behind a value before naming or deleting it. | [Retire the entry](techniques.md#interfaces) or [collapse unused variation](techniques.md#generalization) |
| A cache or shortcut dominates the implementation (premature optimization) | Check a measurement and the invalidation burden against the simpler path. A comment claiming speed with no measurement is the typical case. Use [performance](../../performance/SKILL.md) for a cost claim. | Remove it, or keep it with its measurement |
| Provider details or shared global instances reach every caller (vendor lock-in, singleton overuse) | Trace construction, isolation and replacement. Move the dependency to its actual lifetime before proposing an abstraction. | [Adapt locally](techniques.md#placement) and [pass it in](../../development/references/units.md#pass-dependencies-in) |
| Features depend on each other in cycles (big ball of mud) | Identify the decision that would break one concrete cycle. For a boundary change, use [architecture](../../architecture/SKILL.md). | [Break one cycle](../../architecture/references/module-design.md#dependency-direction) |

A god object split by the dependency each operation uses:

```text
UserManager
  login, logout                       → session store
  updateProfile                       → database
  sendWelcomeEmail                    → mailer
  createSubscription, processRefund   → payment client
```

Four disjoint groups are four owners. A routine that calls several of them in order, such as registration, is
wiring and holds no rule of its own.
