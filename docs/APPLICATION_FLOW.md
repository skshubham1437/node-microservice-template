# Application Flow & Lifecycle

This document provides a deep dive into the runtime behavior of the system, including startup sequences, request processing pipelines, and observability data flows.

## 1. Startup Sequence (`pnpm dev`)

When you run `pnpm dev`, Turborepo orchestrates the parallel startup of all services.

### A. Infrastructure Initialization (Docker Compose)
*Prerequisite: `docker-compose up -d`*

```mermaid
sequenceDiagram
    participant User
    participant Docker
    participant Postgres
    participant Redis
    participant Observability

    User->>Docker: docker-compose up -d
    par Infrastructure
        Docker->>Postgres: Start (Port 5432)
        Docker->>Redis: Start (Port 6379)
    and Observability Stack
        Docker->>Observability: Start Loki (3100)
        Docker->>Observability: Start Prometheus (9090)
        Docker->>Observability: Start Jaeger (16686)
        Docker->>Observability: Start Grafana (3003)
    end
```

### B. Service Initialization

Each Node.js service (Gateway, Auth, Users) follows an identical startup pattern:

1.  **Environment Loading**: `dotenv/config` loads `.env` file.
2.  **Validation**: `validateEnv()` checks for required variables (throws error if missing).
3.  **Database Connection**: Prisma Client connects to Postgres (lazy connection on first query).
4.  **Redis Connection**: Redis client connects (if used).
5.  **HTTP Server**: Express app starts listening on `PORT`.

```mermaid
sequenceDiagram
    participant Process
    participant Env
    participant Prisma
    participant Redis
    participant Express

    Process->>Env: Load .env
    Process->>Env: Validate Variables
    Process->>Prisma: Initialize Client
    Process->>Redis: Initialize Client
    Process->>Express: Register Middleware
    Process->>Express: Register Routes
    Process->>Express: app.listen(PORT)
```

---

## 2. Request Processing Pipeline

Every HTTP request traverses a specific chain of middleware before reaching your business logic.

### Middleware Chain Visualization

```mermaid
graph TD
    Request[Incoming Request] --> Helmet[Helmet (Security Headers)]
    Helmet --> CORS[CORS]
    CORS --> RateLimit[Rate Limiter (Redis)]
    RateLimit --> ReqID[Request ID Generator]
    ReqID --> Metrics[Metrics Middleware (Start Timer)]
    Metrics --> BodyParser[Body Parser (JSON)]
    BodyParser --> Auth[Auth Middleware (Verify JWT)]
    Auth --> Validation[Zod Validation]
    Validation --> Controller[Controller Logic]
    Controller --> Service[Service Logic]
    Service --> Response[Send Response]
    Response --> MetricsEnd[Metrics Middleware (End Timer)]
    MetricsEnd --> Logger[Access Log]
```

### Detailed Middleware Breakdown

1.  **`helmet()`**: Adds headers like `X-DNS-Prefetch-Control`, `X-Frame-Options`, `Strict-Transport-Security`.
2.  **`cors()`**: Validates `Origin` header against allowed origins.
3.  **`rateLimit`**:
    -   Hashes IP address.
    -   Increments counter in Redis key `rate-limit:<ip>`.
    -   If > 100, returns `429 Too Many Requests`.
4.  **`requestId`**:
    -   Checks for `X-Request-ID` header.
    -   If missing, generates new UUID v4.
    -   Attaches to `req.id` and response headers.
5.  **`metricsMiddleware`**:
    -   Records start time (`process.hrtime()`).
    -   On response finish, calculates duration.
    -   Updates Prometheus histogram `http_request_duration_seconds`.
6.  **`requireAuth`** (Protected Routes):
    -   Extracts token from `Authorization: Bearer <token>`.
    -   Verifies signature using `JWT_KEY`.
    -   Decodes payload to `req.currentUser`.
    -   If invalid, throws `NotAuthorizedError`.
7.  **`validateRequest`**:
    -   Validates `req.body` against Zod schema.
    -   If invalid, throws `RequestValidationError` with field details.

---

## 3. Detailed Request Scenarios

### Scenario A: User Registration (Write Operation)

**Endpoint**: `POST /v1/auth/signup`

1.  **Gateway (Port 3000)**:
    -   Receives request.
    -   Applies global middleware (Rate Limit, ID).
    -   **Proxy**: Matches `/v1/auth/*` -> Rewrites to `/v1/*` -> Forwards to `localhost:3001`.

2.  **Auth Service (Port 3001)**:
    -   **Route**: `src/routes/signup.ts`
    -   **Validation**: checks `email` (format) and `password` (length).
    -   **Controller**: `AuthController.signup`
        -   Calls `AuthService.signup(email, password)`.
    -   **Service**: `AuthService`
        -   **DB Read**: `prisma.user.findUnique({ where: { email } })`.
        -   **Logic**: If user exists, throw `BadRequestError`.
        -   **Crypto**: `bcrypt.hash(password, 10)`.
        -   **DB Write**: `prisma.user.create({ data: ... })`.
        -   **Token**: `jwt.sign({ userId, email }, process.env.JWT_KEY)`.
    -   **Response**: Returns `{ user, token }` (201 Created).

3.  **Logging**:
    -   `logger.info("User created", { userId, reqId })` sends JSON to Promtail -> Loki.

### Scenario B: Get User Profile (Read Operation with Cache)

**Endpoint**: `GET /v1/users/:id`

1.  **Gateway**: Proxies to Users Service (Port 3002).

2.  **Users Service**:
    -   **Middleware**: `requireAuth` validates JWT.
    -   **Middleware**: `cacheMiddleware`
        -   Generates key: `user:<id>`.
        -   **Redis GET**: Checks if key exists.
        -   **HIT**: Returns parsed JSON immediately. Skips Controller.
        -   **MISS**: Calls `next()`.
    -   **Controller**: `UserController.getUser`
        -   Calls `prisma.user.findUnique()`.
        -   If not found, throw `NotFoundError`.
        -   **Redis SET**: Stores result with `EX` (expiry) 60s.
    -   **Response**: Returns User JSON (200 OK).

    -   **Response**: Returns User JSON (200 OK).

### Scenario C: Async Event Flow (User Signup -> Email)

**Trigger**: Successful User Registration (Scenario A).

1.  **Auth Service**:
    -   After DB creation, calls `UserCreatedPublisher.publish()`.
    -   Sends message to RabbitMQ exchange.

2.  **RabbitMQ**:
    -   Routes message to `user:created` queue.

3.  **Notification Service**:
    -   **Consumer**: `UserCreatedConsumer` listens on queue.
    -   **Action**: Receives message `{ id, email }`.
    -   **Logic**: Logs "Sending welcome email...".
    -   **Ack**: Acknowledges message to remove from queue.

---

## 4. Observability Data Flow

### 1. Logging Pipeline
```mermaid
graph LR
    App[Node.js App] -- JSON --> Stdout[Stdout]
    Stdout -- Pipe --> Promtail[Promtail Agent]
    Promtail -- HTTP Push --> Loki[Loki DB]
    Loki -- Query --> Grafana[Grafana UI]
```
- **Format**: JSON (structured).
- **Context**: Includes `reqId`, `service`, `level`, `timestamp`.

### 2. Metrics Pipeline
```mermaid
graph LR
    App[Node.js App] -- Exposes --> Endpoint[/metrics]
    Prometheus[Prometheus] -- Scrapes (15s) --> Endpoint
    Prometheus -- Stores --> TSDB[Time Series DB]
    Grafana -- PromQL --> TSDB
```
- **Key Metrics**:
    - `http_request_duration_seconds`: Histogram of latencies.
    - `http_requests_total`: Counter of requests (labeled by status, method, route).

### 3. Tracing Pipeline
```mermaid
graph LR
    App[Node.js App] -- OTLP/HTTP --> Jaeger[Jaeger Collector]
    Jaeger -- Stores --> Storage[Memory/ES]
    JaegerUI -- Query --> Storage
```
- **Spans**:
    - `http_server_request`: The incoming HTTP request.
    - `pg-pool.connect`: Database connection.
    - `fs.read`: File system operations.
    - `redis-command`: Redis operations.

---

## 5. Error Handling & Crash Recovery

### Synchronous Errors
- **Mechanism**: `try/catch` blocks in async controllers.
- **Flow**:
    1.  Error thrown in Service/Controller.
    2.  Caught by `catch (err) { next(err) }`.
    3.  **Error Handler Middleware**:
        -   Logs error stack.
        -   Checks `err instanceof CustomError`.
        -   Formats response: `{ errors: [{ message: ... }] }`.

### Uncaught Exceptions
- **Mechanism**: `process.on('uncaughtException')` and `process.on('unhandledRejection')`.
- **Action**:
    1.  Log critical error.
    2.  **Exit Process**: `process.exit(1)`.
    3.  **Docker/K8s**: Detects exit and restarts container automatically.

---

## 6. Troubleshooting Guide

### Common Startup Issues

| Error | Cause | Fix |
|-------|-------|-----|
| `ECONNREFUSED 127.0.0.1:5432` | Postgres not running | `docker-compose up -d postgres` |
| `ECONNREFUSED 127.0.0.1:3100` | Loki not running | `docker-compose up -d loki` |
| `P1001: Can't reach database` | Incorrect `DATABASE_URL` | Check `.env` file |
| `Address already in use :3000` | Another process on port | `kill -9 $(lsof -t -i:3000)` |

### Debugging Request Failures

1.  **Check Logs**:
    -   Go to Grafana -> Explore -> Loki.
    -   Query: `{service="gateway"}`.
    -   Look for `reqId` of failed request.

2.  **Trace Request**:
    -   Copy `reqId`.
    -   Go to Jaeger (http://localhost:16686).
    -   Search by Tag: `http.request_id=<reqId>`.
    -   View waterfall to see where it failed (DB, Auth, etc.).

