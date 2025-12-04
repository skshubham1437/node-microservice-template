# API Reference

Complete API documentation for all microservices endpoints.

## Base URL

**Local Development:** `http://localhost:3000`

**API Version:** All routes are prefixed with `/v1/`

## Authentication

Most endpoints require a JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

Get a token by signing up or signing in via the Auth endpoints.

---

## Health & Monitoring

### Gateway Health Check

```http
GET /health
```

**Response:**
```json
{
  "status": "ok",
  "service": "gateway"
}
```

### Gateway Readiness Check

```http
GET /readiness
```

**Response:**
```json
{
  "status": "ready",
  "service": "gateway"
}
```

---

## Authentication Service

Base path: `/v1/auth`

### Register User

```http
POST /v1/auth/signup
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"  // optional
}
```

**Validation:**
- `email`: Must be valid email format
- `password`: Minimum 6 characters
- `name`: Optional string

**Success Response (201 Created):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2024-12-02T08:00:00.000Z",
    "updatedAt": "2024-12-02T08:00:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses:**

**400 Bad Request** - Validation error
```json
{
  "errors": [
    {
      "message": "Invalid email address",
      "field": "body.email"
    }
  ]
}
```

**400 Bad Request** - Email already exists
```json
{
  "errors": [
    {
      "message": "Email already in use"
    }
  ]
}
```

### Login User

```http
POST /v1/auth/signin
```

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Success Response (200 OK):**
```json
{
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2024-12-02T08:00:00.000Z",
    "updatedAt": "2024-12-02T08:00:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Error Responses:**

**400 Bad Request** - Invalid credentials
```json
{
  "errors": [
    {
      "message": "Invalid credentials"
    }
  ]
}
```

### Refresh Token
```http
POST /v1/auth/refresh-token
```

**Request Body:**
```json
{
  "refreshToken": "def456..."
}
```

**Success Response (200 OK):**
```json
{
  "token": "eyJhbGci...",
  "refreshToken": "new789..."
}
```

### Logout
```http
POST /v1/auth/logout
```

**Request Body:**
```json
{
  "refreshToken": "def456..."
}
```

**Success Response (200 OK):**
```json
{
  "message": "Logged out successfully"
}
```

---

## Metrics & Observability

### Prometheus Metrics
```http
GET /metrics
```
Exposes Prometheus-formatted metrics for scraping. Available on all services.

---

## Real-time (Websockets)

**Endpoint:** `ws://localhost:3000`

**Events:**
- `connection`: Client connected
- `disconnect`: Client disconnected

**Example Client:**
```javascript
import { io } from "socket.io-client";
const socket = io("http://localhost:3000");

socket.on("connect", () => {
  console.log("Connected:", socket.id);
});
```

---

## Users Service

Base path: `/v1/users`

🔐 **All endpoints require authentication**

### Get User by ID

```http
GET /v1/users/:id
```

**Headers:**
```
Authorization: Bearer <your-jwt-token>
```

**Path Parameters:**
- `id`: User UUID

**Success Response (200 OK):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "name": "John Doe",
  "createdAt": "2024-12-02T08:00:00.000Z",
  "updatedAt": "2024-12-02T08:00:00.000Z"
}
```

**Error Responses:**

**401 Unauthorized** - Missing or invalid token
```json
{
  "errors": [
    {
      "message": "Authentication required"
    }
  ]
}
```

**404 Not Found** - User doesn't exist
```json
{
  "errors": [
    {
      "message": "User not found"
    }
  ]
}
```

---

## Error Codes

| Status Code | Meaning               | Common Causes                          |
|-------------|-----------------------|----------------------------------------|
| 200         | OK                    | Successful request                     |
| 201         | Created               | Resource created successfully          |
| 400         | Bad Request           | Validation error or bad input          |
| 401         | Unauthorized          | Missing or invalid JWT token           |
| 404         | Not Found             | Resource doesn't exist                 |
| 429         | Too Many Requests     | Rate limit exceeded (100/15min)        |
| 500         | Internal Server Error | Server-side error                      |
| 503         | Service Unavailable   | Service unhealthy (readiness check)    |

---

## Rate Limiting

The API Gateway implements rate limiting:

- **Limit:** 100 requests per 15 minutes per IP address
- **Response when exceeded:**

```json
{
  "message": "Too many requests from this IP, please try again later."
}
```

**Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1638446400
```

---

## Request ID Tracking

Every request is assigned a unique ID for tracing:

**Request Header (optional):**
```
X-Request-ID: custom-uuid-here
```

**Response Header (always present):**
```
X-Request-ID: 550e8400-e29b-41d4-a716-446655440000
```

Use this ID when reporting issues or debugging.

---

## Example Usage

### Full Authentication Flow

**1. Register a new user**

```bash
curl -X POST http://localhost:3000/v1/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "secret123",
    "name": "John Doe"
  }'
```

**Response:**
```json
{
  "user": {
    "id": "abc123...",
    "email": "john@example.com",
    "name": "John Doe",
    ...
  },
  "token": "eyJhbGci..."
}
```

**2. Use the token to access protected routes**

```bash
# Save the token
TOKEN="eyJhbGci..."

# Get user profile
curl http://localhost:3000/v1/users/abc123... \
  -H "Authorization: Bearer $TOKEN"
```

### JavaScript/TypeScript Example

```typescript
// Using fetch API

// 1. Sign up
const signupResponse = await fetch('http://localhost:3000/v1/auth/signup', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'password123',
  }),
});

const { token } = await signupResponse.json();

// 2. Use token for authenticated requests
const userResponse = await fetch('http://localhost:3000/v1/users/USER_ID', {
  headers: {
    'Authorization': `Bearer ${token}`,
  },
});

const user = await userResponse.json();
```

### Python Example

```python
import requests

# 1. Sign up
signup_response = requests.post(
    'http://localhost:3000/v1/auth/signup',
    json={
        'email': 'user@example.com',
        'password': 'password123',
    }
)

token = signup_response.json()['token']

# 2. Use token
user_response = requests.get(
    f'http://localhost:3000/v1/users/{user_id}',
    headers={'Authorization': f'Bearer {token}'}
)

user = user_response.json()
```

---

## Interactive Documentation

Visit the Swagger UI for interactive API testing:

**URL:** http://localhost:3000/api-docs

Features:
- Try out endpoints directly from the browser
- See request/response schemas
- Built-in authentication (click "Authorize" button)

---

## Webhook & Events

Currently not implemented. Future versions will include:
- User created event
- User updated event
- User deleted event

These will be published to a message queue (RabbitMQ/Kafka) for async processing.

---

## Versioning Strategy

All routes are versioned with `/v1/` prefix:

```
/v1/auth/signup
/v1/auth/signin
/v1/users/:id
```

**Future versions:** `/v2/`, `/v3/`, etc.

**Version deprecation:** Old versions will be supported for at least 6 months with deprecation warnings.

---

## CORS Policy

**Development:** All origins allowed

**Production:** Configure allowed origins in `apps/gateway/.env`:

```env
ALLOWED_ORIGINS=https://yourdomain.com,https://app.yourdomain.com
```

**Preflight requests:** OPTIONS requests are automatically handled.

---

## Content Types

**Request:**
- `Content-Type: application/json` (all POST/PUT requests)

**Response:**
- `Content-Type: application/json` (all responses)

---

## Pagination (Future)

Not yet implemented. Planned format:

```http
GET /v1/users?page=1&limit=20
```

**Response:**
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "pages": 5
  }
}
```

---

## Further Reading

- [Architecture Overview](./ARCHITECTURE.md)
- [Development Guide](./DEVELOPMENT.md)
- [Security Guide](./SECURITY.md)
