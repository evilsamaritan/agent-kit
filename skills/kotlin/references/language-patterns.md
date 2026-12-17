# Kotlin Language Patterns

## Contents

- [DSL Builders](#dsl-builders)
- [Delegation](#delegation)
- [Contracts](#contracts)
- [Sealed Hierarchies](#sealed-hierarchies)
- [Version-dependent features](#version-dependent-features)

---

## DSL Builders

```kotlin
@DslMarker
annotation class ServerDsl

@ServerDsl
class ServerConfig {
    var port: Int = 8080
    private val routes = mutableListOf<Route>()

    fun routing(init: RoutingBuilder.() -> Unit) {
        routes.addAll(RoutingBuilder().apply(init).build())
    }
}

fun server(init: ServerConfig.() -> Unit): Server = Server(ServerConfig().apply(init))

val app = server {
    port = 3000
    routing {
        get("/health") { respond("OK") }
    }
}
```

**Builder pattern key ingredients:**
1. `@DslMarker` annotation on every builder class, `RoutingBuilder` included — then inside `routing { }`, `port = 1` (a member of the outer builder) stops compiling; a builder left unannotated lets outer members leak in
2. Receiver lambda (`T.() -> Unit`) — `this` refers to builder
3. `apply` — configure and return the builder
4. Infix functions — `"name" to "value"` for map-like DSLs

---

## Delegation

```kotlin
// Property delegation — lazy, observable, map-backed
class Config(properties: Map<String, Any>) {
    val name: String by properties           // Map delegation
    val port: Int by properties
    val debug: Boolean by lazy { checkDebugMode() }   // Lazy — computed once

    var count: Int by Delegates.observable(0) { _, old, new ->
        println("count changed from $old to $new")
    }

    var validated: String by Delegates.vetoable("") { _, _, new ->
        new.length <= 100  // Reject if too long
    }
}

// Custom delegate
class Trimmed : ReadWriteProperty<Any?, String> {
    private var value = ""
    override fun getValue(thisRef: Any?, property: KProperty<*>) = value
    override fun setValue(thisRef: Any?, property: KProperty<*>, value: String) {
        this.value = value.trim()
    }
}

class Form {
    var name: String by Trimmed()   // Auto-trims on set
}

// Interface delegation — compose behavior from implementations
interface Logger { fun log(msg: String) }
interface Metrics { fun record(name: String, value: Double) }

class ConsoleLogger : Logger {
    override fun log(msg: String) = println("[LOG] $msg")
}

class InMemoryMetrics : Metrics {
    override fun record(name: String, value: Double) { /* store */ }
}

// Compose via delegation — no boilerplate
class MonitoredService(
    logger: Logger = ConsoleLogger(),
    metrics: Metrics = InMemoryMetrics(),
) : Logger by logger, Metrics by metrics {
    fun process() {
        log("Processing started")
        record("process.count", 1.0)
    }
}
```

---

## Contracts

```kotlin
import kotlin.contracts.*

// Tell compiler about control flow guarantees
@OptIn(ExperimentalContracts::class)
fun requireNotEmpty(value: String?): String {
    contract {
        returns() implies (value != null)  // After return, value is known non-null
    }
    require(!value.isNullOrEmpty()) { "Value must not be empty" }
    return value
}

// callsInPlace — lambda executes exactly once
@OptIn(ExperimentalContracts::class)
inline fun <T> timed(block: () -> T): Pair<T, Long> {
    contract {
        callsInPlace(block, InvocationKind.EXACTLY_ONCE)
    }
    val start = System.nanoTime()
    val result = block()
    return result to (System.nanoTime() - start)
}

// Enables val initialization in lambda
val value: String
timed {
    value = computeExpensiveString()  // OK — compiler knows block runs exactly once
}
```

---


## Sealed Hierarchies

```kotlin
// State machine with sealed interfaces
sealed interface ConnectionState {
    data object Disconnected : ConnectionState
    data class Connecting(val retryCount: Int = 0) : ConnectionState
    data class Connected(val session: Session) : ConnectionState
    data class Error(val cause: Throwable, val retryCount: Int) : ConnectionState
}

sealed interface Event {
    data object Connect : Event
    data class Connected(val session: Session) : Event
    data class Failed(val cause: Throwable) : Event
    data object Disconnect : Event
    data object Retry : Event
}

// State transitions — `when` as an expression over sealed types is exhaustive in both
// dimensions. Ignored events are listed, not hidden behind `else`, so a new Event
// forces a decision in every state. retryCount is carried through each attempt.
fun ConnectionState.transition(event: Event): ConnectionState = when (this) {
    is ConnectionState.Disconnected -> when (event) {
        Event.Connect -> ConnectionState.Connecting()
        is Event.Connected, is Event.Failed, Event.Disconnect, Event.Retry -> this
    }
    is ConnectionState.Connecting -> when (event) {
        is Event.Connected -> ConnectionState.Connected(event.session)
        is Event.Failed -> ConnectionState.Error(event.cause, retryCount)
        Event.Connect, Event.Disconnect, Event.Retry -> this
    }
    is ConnectionState.Connected -> when (event) {
        Event.Disconnect -> ConnectionState.Disconnected
        is Event.Failed -> ConnectionState.Error(event.cause, retryCount = 0)
        Event.Connect, is Event.Connected, Event.Retry -> this
    }
    is ConnectionState.Error -> when (event) {
        Event.Retry -> if (retryCount < 3) ConnectionState.Connecting(retryCount + 1) else this
        Event.Disconnect -> ConnectionState.Disconnected
        Event.Connect, is Event.Connected, is Event.Failed -> this
    }
}

// Nested sealed hierarchies for error categorization
sealed interface AppError {
    val message: String

    sealed interface Network : AppError {
        data class Timeout(override val message: String) : Network
        data class NoConnection(override val message: String) : Network
    }

    sealed interface Validation : AppError {
        data class MissingField(val field: String) : Validation {
            override val message = "Missing required field: $field"
        }
        data class InvalidFormat(val field: String, val expected: String) : Validation {
            override val message = "Invalid format for $field, expected $expected"
        }
    }

    data class Unknown(override val message: String, val cause: Throwable) : AppError
}
```

---



## Version-dependent features

Check the project's Kotlin version before using these. Unverified: this table carries no source or check date; confirm each row against the release notes of the project's Kotlin version.

| Feature | Availability |
|---------|--------------|
| Guard conditions in `when` (`is Error if code in 400..499 ->`) | Stable from 2.2; avoids nested `when`/`if` inside a branch |
| Context parameters | Stable from 2.4, except explicit context arguments and callable references (the `-Xcontext-parameters` option on earlier versions); replace context receivers |
| Explicit backing fields (`val items: List<String>` with `field = mutableListOf()`) | Introduced in 2.3, stable from 2.4 |
| K1 compiler and `-language-version=1.9` | Not supported from 2.4; K2 only |
| `kotlinOptions {}` in Gradle | Deprecated since 2.0.0; use `compilerOptions {}` |
| Compose Multiplatform on iOS, Swift export | Status moves each release; read the notes for the project's version |

```kotlin
fun handle(response: Response) = when (response) {
    is Response.Success -> process(response.data)
    is Response.Error if response.code in 400..499 -> handleClientError(response)
    is Response.Error -> handleServerError(response)
}
```
