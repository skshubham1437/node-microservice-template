# Observability Guide

**Complete guide to monitoring, logging, and tracing in the Node.js Microservices Template.**

This project implements the **three pillars of observability**: Metrics, Logs, and Traces, using industry-standard open-source tools.

## Table of Contents

1. [Overview](#overview)
2. [Quick Start](#quick-start)
3. [The Three Pillars](#the-three-pillars)
4. [Metrics with Prometheus](#metrics-with-prometheus)
5. [Logging with Pino and Loki](#logging-with-pino-and-loki)
6. [Distributed Tracing with Jaeger](#distributed-tracing-with-jaeger)
7. [Unified Dashboards with Grafana](#unified-dashboards-with-grafana)
8. [Advanced Query Techniques](#advanced-query-techniques)
9. [Alerting and Notifications](#alerting-and-notifications)
10. [Troubleshooting Guide](#troubleshooting-guide)
11. [Production Best Practices](#production-best-practices)
12. [Performance Tuning](#performance-tuning)

---

## Overview

### What is Observability?

**Observability** is the ability to understand the internal state of your system by examining its external outputs. In microservices architecture, observability is critical because:

- Systems are distributed across multiple services
- Failures can cascade across service boundaries
- Performance bottlenecks can occur anywhere
- Traditional debugging approaches don't scale

### Our Observability Stack

```
┌─────────────────────────────────────────────────────────────┐
│                    OBSERVABILITY STACK                       │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  METRICS                LOGS               TRACES           │
│  ────────              ──────              ───────           │
│  Prometheus  ───┐      Pino ───┐         OpenTelemetry      │
│     │            │        │      │              │            │
│     │            │        │      │              │            │
│     │            │        ├──► Loki            Jaeger        │
│     │            │        │                     │            │
│     │            └────────┴─────────────────────┘            │
│     │                           │                            │
│     └───────────────────────────┼────────────────────────────┤
│                                 ▼                            │
│                            GRAFANA                           │
│                    (Unified Visualization)                   │
└─────────────────────────────────────────────────────────────┘
```

### Technology Choices

| Component | Technology | Why We Chose It |
|-----------|-----------|-----------------|
| **Metrics** | Prometheus | Industry standard, powerful query language (PromQL), efficient time-series DB |
| **Logs** | Pino → Loki | Pino: Fast structured JSON logging; Loki: Like Prometheus but for logs |
| **Traces** | OpenTelemetry → Jaeger | Auto-instrumentation, vendor-neutral, excellent waterfall views |
| **Dashboards** | Grafana | Supports all three data sources, rich visualizations, alerting |

---

## Quick Start

### Access URLs

| Service | Local URL | Credentials | Purpose |
|---------|-----------|-------------|---------|
| **Grafana** | [http://localhost:3003](http://localhost:3003) | `admin` / `admin` | Unified dashboards for all observability data |
| **Prometheus** | [http://localhost:9090](http://localhost:9090) | None | Metrics explorer and query interface |
| **Jaeger** | [http://localhost:16686](http://localhost:16686) | None | Distributed tracing UI |
| **Loki** | [http://localhost:3100](http://localhost:3100) | None | Log aggregation API (query via Grafana) |

### Verify Observability Stack

```bash
# Check all observability services are running
docker-compose ps | grep -E "prometheus|grafana|loki|jaeger"

# Test Prometheus is scraping metrics
curl http://localhost:9090/api/v1/targets

# Test service metrics endpoints
curl http://localhost:3000/metrics  # Gateway
curl http://localhost:3001/metrics  # Auth
curl http://localhost:3002/metrics  # Users

# Test Loki is receiving logs
curl http://localhost:3100/ready

# Test Jaeger is ready
curl http://localhost:16686/
```

---

## The Three Pillars

### 1. Metrics - "What's happening?"

**Purpose:** Measure quantitative data over time  
**Examples:** Request rate, error rate, latency, CPU usage, memory consumption  
**Use Cases:** Performance monitoring, capacity planning, SLA tracking

### 2. Logs - "What happened?"

**Purpose:** Record discrete events with context  
**Examples:** User logged in, payment failed, database connection error  
**Use Cases:** Debugging, audit trails, security analysis

### 3. Traces - "Where is the problem?"

**Purpose:** Track requests across service boundaries  
**Examples:** Full request path from gateway → auth → database  
**Use Cases:** Performance debugging, dependency mapping, bottleneck identification

### When to Use Each

| Scenario | Best Tool | Why |
|----------|-----------|-----|
| **"Is the service slow?"** | Metrics | Shows p95/p99 latency trends |
| **"Why did this request fail?"** | Logs | Shows error messages and context |
| **"Which service is causing the delay?"** | Traces | Shows time spent in each service |
| **"Are we hitting SLAs?"** | Metrics | Shows aggregated performance |
| **"Who accessed this resource?"** | Logs | Shows audit trail |
| **"Is this a database problem?"** | Traces | Shows database query duration |

---

## Metrics with Prometheus

### Architecture

```
┌─────────────┐      HTTP /metrics      ┌──────────────┐
│  Services   │ ◄─────── Scrape ──────  │  Prometheus  │
│  (Express)  │                          │              │
│             │                          │  Time-Series │
│ - Gateway   │                          │   Database   │
│ - Auth      │                          └──────┬───────┘
│ - Users     │                                 │
└─────────────┘                                 │
                                                │
                                          ┌─────▼──────┐
                                          │  Grafana   │
                                          │ (Visualize)│
                                          └────────────┘
```

### How It Works

1. **Instrumentation**: Each service exposes a `/metrics` endpoint
2. **Scraping**: Prometheus pulls metrics every 15 seconds (configured in `monitoring/prometheus.yml`)
3. **Storage**: Metrics stored in time-series database
4. **Querying**: PromQL queries aggregate and analyze metrics
5. **Visualization**: Grafana displays metrics in dashboards

### Metrics Implementation

**Location:** `packages/common/src/middlewares/metrics.ts`

```typescript
import client from "prom-client";
import { Request, Response, NextFunction } from "express";

// Create a Registry
const register = new client.Registry();

// Add default labels to all metrics
register.setDefaultLabels({
  app: process.env.SERVICE_NAME || "unknown-service",
});

// Enable collection of default metrics (CPU, memory, etc.)
client.collectDefaultMetrics({ register });

// Custom histogram for HTTP request duration
const httpRequestDurationMicroseconds = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Duration of HTTP requests in seconds",
  labelNames: ["method", "route", "code"],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10], // Response time buckets
});

register.registerMetric(httpRequestDurationMicroseconds);

// Middleware to track request duration
export const metricsMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on("finish", () => {
    end({
      method: req.method,
      route: req.route ? req.route.path : req.path,
      code: res.statusCode,
    });
  });
  next();
};

// Endpoint to expose metrics
export const metricsEndpoint = async (req: Request, res: Response) => {
  res.setHeader("Content-Type", register.contentType);
  res.send(await register.metrics());
};
```

### Available Metrics

#### Default Node.js Metrics (prom-client)

| Metric | Type | Description |
|--------|------|-------------|
| `process_cpu_user_seconds_total` | Counter | CPU time spent in user mode |
| `process_cpu_system_seconds_total` | Counter | CPU time spent in system mode |
| `process_resident_memory_bytes` | Gauge | Memory usage (RSS) |
| `process_heap_bytes` | Gauge | Heap memory usage |
| `nodejs_eventloop_lag_seconds` | Gauge | Event loop lag |
| `nodejs_active_handles_total` | Gauge | Number of active handles |
| `nodejs_gc_duration_seconds` | Histogram | Garbage collection duration |

#### Custom HTTP Metrics

| Metric | Type | Labels | Description |
|--------|------|--------|-------------|
| `http_request_duration_seconds` | Histogram | method, route, code | Response time distribution |
| `http_requests_total` | Counter | method, route, code | Total number of requests |

### Prometheus Configuration

**Location:** `monitoring/prometheus.yml`

```yaml
global:
  scrape_interval: 15s      # How often to scrape metrics
  evaluation_interval: 15s   # How often to evaluate rules

scrape_configs:
  - job_name: 'prometheus'
    static_configs:
      - targets: ['localhost:9090']
  
  - job_name: 'gateway'
    static_configs:
      - targets: ['host.docker.internal:3000']
    metrics_path: '/metrics'
    scrape_interval: 10s
  
  - job_name: 'auth-service'
    static_configs:
      - targets: ['host.docker.internal:3001']
  
  - job_name: 'users-service'
    static_configs:
      - targets: ['host.docker.internal:3002']
```

### PromQL Query Examples

#### Request Rate

```promql
# Requests per second (last 1 minute)
rate(http_request_duration_seconds_count[1m])

# Requests per second by service
sum(rate(http_request_duration_seconds_count[1m])) by (app)

# Requests per second by HTTP method
sum(rate(http_request_duration_seconds_count[1m])) by (method)

# Requests per second by status code
sum(rate(http_request_duration_seconds_count[1m])) by (code)
```

#### Error Rate

```promql
# 5xx error rate (last 5 minutes)
sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m]))

# Error percentage
(sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m])) / sum(rate(http_request_duration_seconds_count[5m]))) * 100

# Errors by service
sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m])) by (app)
```

#### Latency

```promql
# Average response time (last 5 minutes)
rate(http_request_duration_seconds_sum[5m]) / rate(http_request_duration_seconds_count[5m])

# 95th percentile latency
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))

# 99th percentile latency
histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))

# 50th percentile (median) by service
histogram_quantile(0.50, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, app))
```

#### Resource Usage

```promql
# Memory usage in MB
process_resident_memory_bytes / 1024 / 1024

# CPU usage percentage
rate(process_cpu_user_seconds_total[1m]) * 100

# Event loop lag
nodejs_eventloop_lag_seconds

# Heap usage percentage
(nodejs_heap_size_used_bytes / nodejs_heap_size_total_bytes) * 100
```

#### RED Metrics (Rate, Error, Duration)

```promql
# Rate: Requests per second
sum(rate(http_request_duration_seconds_count[1m])) by (app)

# Error: Error percentage
(sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m])) by (app) / sum(rate(http_request_duration_seconds_count[5m])) by (app)) * 100

# Duration: p95 latency
histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, app))
```

### Adding Custom Metrics

**Example: Track active users**

```typescript
// packages/common/src/middlewares/metrics.ts
const activeUsers = new client.Gauge({
  name: "active_users_total",
  help: "Number of currently active users",
});

register.registerMetric(activeUsers);

export const incrementActiveUsers = () => activeUsers.inc();
export const decrementActiveUsers = () => activeUsers.dec();
```

**Usage in your service:**

```typescript
import { incrementActiveUsers, decrementActiveUsers } from "@repo/common";

// On user login
async function loginUser(userId: string) {
  // ... login logic ...
  incrementActiveUsers();
}

// On user logout
async function logoutUser(userId: string) {
  // ... logout logic ...
  decrementActiveUsers();
}
```

---

## Logging with Pino and Loki

### Architecture

```
┌──────────────┐     JSON logs      ┌──────────┐
│   Services   │ ─────────────────► │  Loki    │
│   (Pino)     │                     │          │
│              │                     │  Log     │
│ - Gateway    │                     │  Storage │
│ - Auth       │                     └────┬─────┘
│ - Users      │                          │
└──────────────┘                          │
                                    ┌─────▼──────┐
                                    │  Grafana   │
                                    │ (Query &   │
                                    │  Visualize)│
                                    └────────────┘
```

### Why Structured JSON Logging?

**❌ Traditional logging:**
```javascript
console.log("User john@example.com logged in at 2024-12-03");
```

**✅ Structured logging:**
```javascript
logger.info("User logged in", {
  userId: "123",
  email: "john@example.com",
  ipAddress: "192.168.1.1",
  timestamp: new Date(),
});
```

**Benefits:**
- Machine-readable
- Easy to filter and search
- Consistent format
- Can include rich context

### Logger Implementation

**Location:** `packages/logger/src/index.ts`

```typescript
import pino from "pino";
import pinoLoki from "pino-loki";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  transport: {
    target: "pino-loki",
    options: {
      batching: true,
      interval: 5,
      host: process.env.LOKI_URL || "http://localhost:3100",
      labels: {
        service: process.env.SERVICE_NAME || "unknown-service",
      },
    },
  },
});
```

### Log Levels

| Level | When to Use | Example |
|-------|-------------|---------|
| **trace** | Very detailed debugging | Function entry/exit |
| **debug** | Debugging information | Variable values, state |
| **info** | General information | User actions, startup |
| **warn** | Warning conditions | Deprecated API usage |
| **error** | Error conditions | Exceptions, failures |
| **fatal** | Fatal errors | Unrecoverable errors |

### Logging Best Practices

#### ✅ DO:

```typescript
// Include context
logger.info("User created", {
  userId: user.id,
  email: user.email,
  role: user.role,
});

// Log with request ID for correlation
logger.info("Request received", {
  reqId: req.headers["x-request-id"],
  method: req.method,
  path: req.path,
});

// Log errors with stack traces
logger.error(error, "Database connection failed");

// Use appropriate log levels
logger.warn("Rate limit approaching", { ip: req.ip, count: 95 });
```

#### ❌ DON'T:

```typescript
// Don't log sensitive data
logger.info("User logged in", { password: user.password }); // ❌

// Don't use string concatenation
logger.info("User " + userId + " logged in"); // ❌

// Don't log in hot paths (affects performance)
for (let i = 0; i < 1000000; i++) {
  logger.debug("Processing item", { index: i }); // ❌
}

// Don't log without context
logger.info("Error occurred"); // ❌ (which error? where?)
```

### Log Structure

Every log entry includes:

```json
{
  "level": 30,
  "time": 1701628800000,
  "pid": 12345,
  "hostname": "gateway-container",
  "service": "gateway",
  "reqId": "550e8400-e29b-41d4-a716-446655440000",
  "msg": "Request received",
  "method": "POST",
  "path": "/v1/auth/signup",
  "ip": "192.168.1.1"
}
```

### Viewing Logs in Grafana

**Step-by-step:**

1. Open Grafana: http://localhost:3003
2. Click **Explore** (compass icon)
3. Select **Loki** from data source dropdown
4. Enter your LogQL query
5. Click **Run query**

### LogQL Query Examples

#### Basic Filtering

```logql
# All logs from gateway service
{service="gateway"}

# Errors from auth service
{service="auth-service"} | json | level="error"

# Logs containing specific text
{service="gateway"} |= "signup"

# Logs NOT containing text
{service="gateway"} != "health"

# Multiple conditions
{service="auth-service"} |= "error" != "timeout"
```

#### JSON Field Filtering

```logql
# Filter by parsed JSON fields
{service="gateway"} | json | method="POST"

# Filter by status code
{service="gateway"} | json | code="500"

# Filter by user ID
{service="users-service"} | json | userId="123"

# Complex JSON filtering
{service="gateway"} | json | method="POST" | code=~"5.."
```

#### Aggregations

```logql
# Count errors per minute
sum(count_over_time({service="gateway"} |= "error" [1m]))

# Count by service
sum(count_over_time({service=~".+"} [5m])) by (service)

# Rate of logs per second
rate({service="gateway"} [1m])

# Error rate percentage
sum(count_over_time({service="gateway"} | json | level="error" [5m])) / sum(count_over_time({service="gateway"} [5m])) * 100
```

#### Pattern Matching

```logql
# Regex matching
{service="auth-service"} |~ "Invalid (password|credentials)"

# Extract values with regex
{service="gateway"} | regexp `userId=(?P<user>[0-9]+)`

# Line format
{service="gateway"} | json | line_format "{{.level}} - {{.msg}}"
```

#### Advanced Examples

```logql
# Find slow requests (duration > 1s)
{service="gateway"} | json | duration > 1000

# Failed login attempts
{service="auth-service"} |= "login failed" | json | line_format "User: {{.email}} IP: {{.ip}}"

# Top 10 error messages
topk(10, sum(count_over_time({service=~".+"} | json | level="error" [1h])) by (msg))

# Logs from specific request
{service=~".+"} | json | reqId="550e8400-e29b-41d4-a716-446655440000"
```

---

## Distributed Tracing with Jaeger

### What is Distributed Tracing?

In microservices, a single user request often triggers multiple service calls:

```
Client → Gateway → Auth → Database
                 ↓
                Users → Redis
```

**Distributed tracing** tracks the full journey, showing:
- Which services were called
- How long each service took
- Where errors occurred
- Dependencies between services

### Trace Terminology

| Term | Definition | Example |
|------|------------|---------|
| **Trace** | Complete journey of a request | User signup from start to finish |
| **Span** | Single operation within a trace | Database query |
| **Parent Span** | Span that calls other spans | Auth service processing |
| **Child Span** | Span called by parent | Prisma database query |
| **Trace ID** | Unique identifier for entire trace | `550e8400-e29b...` |
| **Span ID** | Unique identifier for a span | `446655440000` |

### Tracing Implementation

**Location:** `packages/common/src/tracing.ts`

```typescript
import { NodeSDK } from "@opentelemetry/sdk-node";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { Resource } from "@opentelemetry/resources";
import { SEMRESATTRS_SERVICE_NAME } from "@opentelemetry/semantic-conventions";

export const initTracer = (serviceName: string) => {
  const exporter = new OTLPTraceExporter({
    url: "http://localhost:4318/v1/traces",
  });

  const sdk = new NodeSDK({
    resource: new Resource({
      [SEMRESATTRS_SERVICE_NAME]: serviceName,
    }),
    traceExporter: exporter,
    instrumentations: [
      getNodeAutoInstrumentations({
        // Auto-instrument Express, HTTP, Prisma, etc.
        "@opentelemetry/instrumentation-fs": {
          enabled: false, // Disable file system instrumentation
        },
      }),
    ],
  });

  sdk.start();
  console.log("✅ Tracing initialized");

  // Graceful shutdown
  process.on("SIGTERM", () => {
    sdk
      .shutdown()
      .then(() => console.log("Tracing terminated"))
      .catch((error) => console.log("Error terminating tracing", error))
      .finally(() => process.exit(0));
  });
};
```

### What Gets Auto-Instrumented?

OpenTelemetry automatically traces:

- ✅ **HTTP requests** (incoming and outgoing)
- ✅ **Express routes**
- ✅ **Database queries** (Prisma, Postgres)
- ✅ **Redis operations**
- ✅ **DNS lookups**
- ✅ **gRPC calls**

### Viewing Traces in Jaeger

**Step-by-step:**

1. Make a request to your API
2. Copy the `X-Request-ID` from response headers (or check logs)
3. Open Jaeger: http://localhost:16686
4. Select service from dropdown (e.g., "gateway")
5. Click **Find Traces**
6. Click on a trace to see the waterfall view

### Trace Waterfall View

```
Gateway (200ms total)
├── HTTP POST /v1/auth/signup (200ms)
│   ├── Auth Service (150ms)
│   │   ├── Zod Validation (5ms)
│   │   ├── Database Query (100ms)
│   │   │   └── SELECT FROM users WHERE email=? (100ms)
│   │   ├── bcrypt Hash (40ms)
│   │   └── INSERT INTO users (5ms)
│   └── RabbitMQ Publish (10ms)
└── HTTP Response (1ms)
```

### Adding Custom Spans

For custom application logic:

```typescript
import { trace } from "@opentelemetry/api";

const tracer = trace.getTracer("my-service");

async function processOrder(orderId: string) {
  // Create a custom span
  return tracer.startActiveSpan("processOrder", async (span) => {
    try {
      span.setAttribute("order.id", orderId);
      
      // Your business logic
      const order = await fetchOrder(orderId);
      span.setAttribute("order.total", order.total);
      
      await validateOrder(order);
      await chargePayment(order);
      
      span.setStatus({ code: SpanStatusCode.OK });
      return order;
    } catch (error) {
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message: error.message,
      });
      span.recordException(error);
      throw error;
    } finally {
      span.end();
    }
  });
}
```

### Trace Context Propagation

Trace context is automatically propagated via HTTP headers:

```
Request Headers:
  X-Request-ID: 550e8400-e29b-41d4-a716-446655440000
  traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
  tracestate: congo=t61rcWkgMzE
```

This ensures all services in the call chain are part of the same trace.

### Common Trace Analysis Patterns

#### 1. Finding Slow Requests

**In Jaeger:**
- Set Min Duration: 1s
- Click **Find Traces**
- Look for long waterfalls

#### 2. Identifying Bottlenecks

Look for spans that take disproportionately long:
- Database queries > 500ms
- External API calls > 1s
- Synchronous operations in hot paths

#### 3. Debugging Errors

Find failed traces:
- Filter by Tag: `error=true`
- Look for red spans in waterfall
- Check span logs for error messages

---

## Unified Dashboards with Grafana

### Pre-configured Dashboard

A comprehensive dashboard is included: **"Microservices Monitor"**

**Features:**
- Global filters (service, time range)
- RED metrics (Rate, Error, Duration)
- Live log stream
- Recent traces
- Resource usage (CPU, memory)

### Accessing Grafana

1. Open http://localhost:3003
2. Login: `admin` / `admin`
3. Navigate to **Dashboards** → **Microservices Monitor**

### Creating Custom Dashboards

**Step-by-step:**

1. Click **+** → **Dashboard**
2. Click **Add visualization**
3. Select data source (Prometheus, Loki, or Jaeger)
4. Build your query
5. Configure visualization options
6. Click **Save**

### Example: Request Rate Panel

**Data Source:** Prometheus

**Query:**
```promql
sum(rate(http_request_duration_seconds_count[1m])) by (app)
```

**Visualization:** Time series graph

**Options:**
- Legend: `{{app}}`
- Unit: req/sec
- Decimals: 2

### Example: Error Logs Panel

**Data Source:** Loki

**Query:**
```logql
{service=~".+"} | json | level="error"
```

**Visualization:** Logs

**Options:**
- Show time: true
- Wrap lines: true
- Order: Newest first

### Dashboard Variables

Create dynamic dashboards with variables:

**Variable:** `$service`
- Type: Query
- Data source: Prometheus
- Query: `label_values(http_request_duration_seconds_count, app)`

**Usage in panel:**
```promql
rate(http_request_duration_seconds_count{app="$service"}[1m])
```

---

## Advanced Query Techniques

### Cross-Correlation

Correlate metrics, logs, and traces for the same request:

1. **Find slow request in metrics**
   ```promql
   topk(10, http_request_duration_seconds)
   ```

2. **Find logs for that request**
   ```logql
   {service="gateway"} | json | reqId="550e8400..."
   ```

3. **Find trace**
   ```
   Jaeger → Search by Request ID
   ```

### Alerting Workflows

**Example: High Error Rate Alert**

```yaml
# Grafana Alert Rule
name: High Error Rate
condition: 
  query: (sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m])) / sum(rate(http_request_duration_seconds_count[5m]))) * 100
  threshold: > 5  # 5% error rate
  for: 5m         # For 5 minutes
actions:
  - Send to: Slack channel #alerts
  - Send to: PagerDuty
```

### Performance Analysis

**Find services consuming most resources:**

```promql
# Top CPU consumers
topk(5, rate(process_cpu_user_seconds_total[5m]))

# Top memory consumers
topk(5, process_resident_memory_bytes)

# Slowest endpoints
topk(10, histogram_quantile(0.99, sum(rate(http_request_duration_seconds_bucket[5m])) by (le, route)))
```

---

## Alerting and Notifications

### Grafana Alerting

**Configure alert contact point:**

1. **Settings** → **Alerting** → **Contact points**
2. Click **+ New contact point**
3. Choose integration:
   - Slack
   - PagerDuty
   - Email
   - Webhook

### Sample Alert Rules

#### 1. High Error Rate

```yaml
alert: HighErrorRate
expr: |
  (sum(rate(http_request_duration_seconds_count{code=~"5.."}[5m])) 
   / sum(rate(http_request_duration_seconds_count[5m]))) * 100 > 5
for: 5m
labels:
  severity: critical
annotations:
  summary: "High error rate detected"
  description: "Error rate is {{ $value }}% (threshold: 5%)"
```

#### 2. High Latency

```yaml
alert: HighLatency
expr: |
  histogram_quantile(0.99, 
    sum(rate(http_request_duration_seconds_bucket[5m])) by (le, app)
  ) > 1
for: 10m
labels:
  severity: warning
annotations:
  summary: "High latency on {{ $labels.app }}"
  description: "P99 latency is {{ $value }}s"
```

#### 3. Service Down

```yaml
alert: ServiceDown
expr: up{job=~"gateway|auth-service|users-service"} == 0
for: 1m
labels:
  severity: critical
annotations:
  summary: "Service {{ $labels.job }} is down"
```

#### 4. High Memory Usage

```yaml
alert: HighMemoryUsage
expr: process_resident_memory_bytes / 1024 / 1024 > 500
for: 5m
labels:
  severity: warning
annotations:
  summary: "High memory usage: {{ $value }}MB"
```

---

## Troubleshooting Guide

### Common Issues

#### Prometheus Not Scraping Metrics

**Symptoms:**
- No data in Grafana metrics panels
- Empty targets in Prometheus

**Solutions:**

```bash
# Check Prometheus targets
curl http://localhost:9090/api/v1/targets | jq

# Check service metrics endpoint
curl http://localhost:3000/metrics

# Verify Prometheus config
docker exec -it $(docker ps -q -f name=prometheus) cat /etc/prometheus/prometheus.yml

# Check Prometheus logs
docker logs $(docker ps -q -f name=prometheus)
```

#### Logs Not Appearing in Loki

**Symptoms:**
- Empty log panels in Grafana
- No results for LogQL queries

**Solutions:**

```bash
# Check Loki is running
curl http://localhost:3100/ready

# Check service is sending logs
# Look for pino-loki output in service logs
docker logs $(docker ps -q -f name=gateway)

# Test Loki query API
curl -G http://localhost:3100/loki/api/v1/query --data-urlencode 'query={service="gateway"}'

# Check Loki config
docker exec -it $(docker ps -q -f name=loki) cat /etc/loki/local-config.yaml
```

#### Traces Not Showing in Jaeger

**Symptoms:**
- No traces in Jaeger UI
- Empty service dropdown

**Solutions:**

```bash
# Check Jaeger is running
curl http://localhost:16686/

# Verify OTLP endpoint
curl http://localhost:4318/v1/traces

# Check if tracing is initialized in service
# Should see "✅ Tracing initialized" in logs

# Test with a request
curl -v http://localhost:3000/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"test@test.com","password":"password123"}'

# Check Jaeger logs
docker logs $(docker ps -q -f name=jaeger)
```

#### Grafana Data Source Not Working

**Symptoms:**
- "Data source not found" error
- Cannot query data

**Solutions:**

```bash
# Check data sources are provisioned
docker exec $(docker ps -q -f name=grafana) ls /etc/grafana/provisioning/datasources/

# Manually add data source in Grafana:
# Settings → Data sources → Add data source
# Prometheus: http://prometheus:9090
# Loki: http://loki:3100
# Jaeger: http://jaeger:16686
```

### Performance Issues

#### High Memory Usage in Services

```bash
# Check memory usage
docker stats

# Increase Node.js memory limit
# In package.json:
"scripts": {
  "start": "node --max-old-space-size=4096 dist/index.js"
}
```

#### Loki Out of Disk Space

```bash
# Check Loki disk usage
docker exec $(docker ps -q -f name=loki) du -sh /loki

# Clean old logs (configure retention)
# In loki-config.yml:
limits_config:
  retention_period: 168h  # 7 days
```

---

## Production Best Practices

### 1. Resource Limits

Set memory and CPU limits for observability containers:

```yaml
# docker-compose.yml
services:
  prometheus:
    mem_limit: 2g
    cpus: 1.0
  
  loki:
    mem_limit: 2g
    cpus: 1.0
  
  jaeger:
    mem_limit: 1g
    cpus: 0.5
```

### 2. Data Retention

Configure retention policies:

**Prometheus:**
```yaml
# prometheus.yml
storage:
  tsdb:
    retention.time: 15d
    retention.size: 10GB
```

**Loki:**
```yaml
# loki-config.yml
limits_config:
  retention_period: 168h  # 7 days

compactor:
  retention_enabled: true
```

**Jaeger:**
```yaml
# Via environment variable
SPAN_STORAGE_TYPE=elasticsearch
ES_INDEX_PREFIX=jaeger
ES_INDEX_DATE_SEPARATOR=-
ES_INDEX_RETENTION_PERIOD=7  # days
```

### 3. Sampling

For high-traffic services, use trace sampling:

```typescript
// packages/common/src/tracing.ts
import { TraceIdRatioBasedSampler } from "@opentelemetry/sdk-trace-base";

const sdk = new NodeSDK({
  sampler: new TraceIdRatioBasedSampler(0.1), // Sample 10% of traces
  // ... rest of config
});
```

### 4. Security

**Secure Grafana:**
```yaml
# docker-compose.yml
environment:
  - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_PASSWORD}  # Use env var
  - GF_SECURITY_COOKIE_SECURE=true
  - GF_SERVER_PROTOCOL=https
  - GF_USERS_ALLOW_SIGN_UP=false
```

**Authentication for Prometheus:**
```yaml
# prometheus.yml
basic_auth:
  username: prometheus
  password: ${PROMETHEUS_PASSWORD}
```

### 5. High Availability

**Prometheus:**
- Run multiple Prometheus instances
- Use Thanos or Cortex for centralized storage

**Loki:**
- Use distributed mode
- Run multiple queriers and ingesters
- Use object storage (S3, GCS)

**Jaeger:**
- Use Elasticsearch or Cassandra backend
- Run multiple collectors

### 6. Alerting Strategy

**Layered alerting:**

1. **Critical (Page immediately)**
   - Service completely down
   - Error rate > 10%
   - P99 latency > 5s

2. **Warning (Ticket)**
   - Error rate > 5%
   - P99 latency > 1s
   - Memory usage > 80%

3. **Info (Slack notification)**
   - Deployments
   - Scaling events

---

## Performance Tuning

### Metrics Optimization

```typescript
// Reduce cardinality
const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  labelNames: ["method", "route", "code"], // ✅ Low cardinality
  // Avoid: ["method", "route", "code", "userId"] // ❌ High cardinality
});

// Optimize buckets
buckets: [0.01, 0.05, 0.1, 0.5, 1, 2.5, 5, 10] // Adjust to your needs
```

### Logging Optimization

```typescript
// Log level based on environment
const logger = pino({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
});

// Sample logs in hot paths
let logCounter = 0;
function processBatch(items: Item[]) {
  items.forEach((item, index) => {
    // Log only every 100th item
    if (index % 100 === 0) {
      logger.debug("Processing item", { index, itemId: item.id });
    }
  });
}
```

### Tracing Optimization

```typescript
// Reduce trace sampling in production
const sampler = process.env.NODE_ENV === "production"
  ? new TraceIdRatioBasedSampler(0.1)  // 10% in prod
  : new AlwaysOnSampler();              // 100% in dev
```

---

## Summary

You now have a complete observability stack that provides:

✅ **Real-time metrics** for performance monitoring  
✅ **Structured logs** for debugging and audit trails  
✅ **Distributed traces** for request flow visualization  
✅ **Unified dashboards** for holistic system view  
✅ **Alerting** for proactive issue detection  

**Next Steps:**
1. Explore the Grafana dashboard
2. Create custom alerts for your SLAs
3. Build service-specific dashboards
4. Set up production monitoring

**Resources:**
- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Tutorials](https://grafana.com/tutorials/)
- [Loki Documentation](https://grafana.com/docs/loki/)
- [Jaeger Documentation](https://www.jaegertracing.io/docs/)
- [OpenTelemetry Docs](https://opentelemetry.io/docs/)

---

**Last Updated:** 2025-12-03  
**Document Version:** 2.0  
**Maintained by:** Engineering Team
