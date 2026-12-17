# Metrics Patterns

Prometheus-style RED/USE instrumentation, queries, histogram design, recording rules, and dashboards. The query and recording-rule sections are Prometheus-specific; the metric design rules apply to any backend.

**Which instrumentation path:** if the service already uses OpenTelemetry for traces and logs, instrument with the OTel metrics API and export over OTLP (to a Prometheus-compatible backend if needed). Use a Prometheus client library directly only when the stack is Prometheus-only and has no OTel SDK. Do not run both for the same metric.

## Contents

- [RED Method Implementation](#red-method-implementation)
- [USE Method Implementation](#use-method-implementation)
- [Histogram Design](#histogram-design)
- [Query Cookbook](#query-cookbook)
- [Recording Rules](#recording-rules)
- [Alerting Rules](#alerting-rules)
- [Custom Metrics Design](#custom-metrics-design)

---

## RED Method Implementation

### Instrument an HTTP Service

```python
from prometheus_client import Counter, Histogram

# Rate: total requests
http_requests_total = Counter(
    'http_requests_total',
    'Total HTTP requests',
    ['method', 'endpoint', 'status']
)

# Errors: subset of requests with error status
# (Use the same counter, filter by status label)

# Duration: latency distribution
http_request_duration_seconds = Histogram(
    'http_request_duration_seconds',
    'HTTP request latency',
    ['method', 'endpoint'],
    buckets=[0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
)

# Middleware. The endpoint label is the route template, not the raw URL:
# raw paths carry IDs and make cardinality unbounded.
@app.middleware
def metrics_middleware(request, handler):
    start = time.monotonic()
    response = handler(request)
    duration = time.monotonic() - start

    http_requests_total.labels(
        method=request.method,
        endpoint=request.route_template,   # "/orders/{id}", never the raw path
        status=response.status_code,
    ).inc()

    http_request_duration_seconds.labels(
        method=request.method,
        endpoint=request.route_template,
    ).observe(duration)

    return response
```

### RED Queries

```promql
# Error ratio by endpoint (percent)
sum(rate(http_requests_total{status=~"5.."}[5m])) by (endpoint)
/ sum(rate(http_requests_total[5m])) by (endpoint) * 100

# p99 latency by endpoint
histogram_quantile(0.99,
  sum(rate(http_request_duration_seconds_bucket[5m])) by (le, endpoint)
)
```

Always keep `le` in the `by` clause of a `histogram_quantile` aggregation.

---

## USE Method Implementation

Utilization, saturation, and errors per resource come from node-level metrics: CPU idle ratio and load average against core count, memory available against total plus swap use, disk I/O time and queue depth, network bytes and dropped packets.

```promql
# CPU utilization (%)
100 - (avg by(instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100)
```

---

## Histogram Design

### Bucket Selection

```python
# Web API latency (most requests < 1s)
buckets = [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0]

# Background job duration (seconds to minutes)
buckets = [1, 5, 10, 30, 60, 120, 300, 600, 1800]

# Database query latency (milliseconds)
buckets = [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1.0]

# File size (bytes)
buckets = [1024, 10240, 102400, 1048576, 10485760, 104857600]  # 1KB to 100MB
```

### Rules for Bucket Selection

1. Cover the range from best-case to worst-case expected values
2. More buckets around SLO thresholds (e.g., extra buckets near 200ms if SLO is 200ms)
3. Use exponential growth (each bucket ~2-5x the previous)
4. 10-15 buckets is typical; more than 20 adds overhead
5. Always include a bucket above your worst acceptable latency

Counters count events (`rate()` gives events per second), gauges hold values that go up and down (connections, queue depth), histograms give percentiles for latency and sizes.

---

## Query Cookbook

### Joins and Math

```promql
# Error budget remaining (fraction): 1 - (error ratio / allowed error ratio)
1 - (
  sum(rate(http_requests_total{status=~"5.."}[30d]))
  / sum(rate(http_requests_total[30d]))
) / 0.001  # allowed error ratio = 1 - SLO target (SLO 99.9%)

# Request duration as % of SLO
histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))
/ 0.200  # SLO = 200ms
```

### Absent and Dead-Man's Switch

```promql
# Alert if metric disappears (service down)
absent(up{job="order-service"})

# Dead-man's switch (should always fire -- if it doesn't, alerting is broken)
vector(1)
```

---

## Recording Rules

Precompute expensive queries for dashboard performance.

```yaml
# prometheus-rules.yml
groups:
  - name: red-metrics
    interval: 30s
    rules:
      # Request rate by service
      - record: service:http_requests:rate5m
        expr: sum(rate(http_requests_total[5m])) by (service)

      # Error rate by service
      - record: service:http_errors:rate5m
        expr: sum(rate(http_requests_total{status=~"5.."}[5m])) by (service)

      # Error percentage by service
      - record: service:http_error_percentage:rate5m
        expr: |
          service:http_errors:rate5m
          / service:http_requests:rate5m * 100

      # P99 latency by service
      - record: service:http_duration:p99_5m
        expr: |
          histogram_quantile(0.99,
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le, service)
          )

      # P50 latency by service
      - record: service:http_duration:p50_5m
        expr: |
          histogram_quantile(0.50,
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le, service)
          )
```

### Naming Convention

```
level:metric_name:operation_window
  |       |            |
  |       |            +-- rate5m, sum, p99_5m
  |       +-- original metric name
  +-- aggregation level (service, instance, cluster)

Examples:
  service:http_requests:rate5m
  instance:cpu_utilization:avg5m
  cluster:memory_available:sum
```

---

## Alerting Rules

Alert rule templates (error rate, latency, burn rate, service down) live in [alerting-patterns.md](alerting-patterns.md). Memory-limit alerts must ignore containers with no limit: `container_spec_memory_limit_bytes` is 0 for them, so filter with `container_spec_memory_limit_bytes > 0` before dividing.

---

## Custom Metrics Design

### Label Cardinality

Label values must be bounded and never unique per request. A metric's series count is the product of its label cardinalities: method (5) x status (5) x endpoint (20) = 500 series is fine; method (5) x user_id (100K) = 500K series will take Prometheus down. Per-user and per-request detail belongs in traces.

### Metric Naming Conventions

Format `namespace_subsystem_name_unit`, base units (`seconds`, `bytes`), a `_total` suffix on counters, no suffix on gauges. Examples: `http_request_duration_seconds`, `http_requests_total`, `process_resident_memory_bytes`. Avoid `request_latency` (no unit, no namespace), `http_request_count` (use `_total`), and `_milliseconds` (use seconds).
