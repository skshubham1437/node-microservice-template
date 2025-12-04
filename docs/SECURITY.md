# Security Guide

Security best practices and guidelines for this microservices project.

## Table of Contents
- [Authentication & Authorization](#authentication--authorization)
- [Input Validation](#input-validation)
- [Environment Variables](#environment-variables)
- [Database Security](#database-security)
- [API Security](#api-security)
- [Production Checklist](#production-checklist)

## Authentication & Authorization

### JWT Tokens

**Token Structure:**
```json
{
  "userId": "550e8400-e29b-41d4-a716-446655440000",
  "email": "user@example.com",
  "iat": 1638446400,
  "exp": 1638450000
}
```

**Security Considerations:**

✅ **DO:**
- Store JWT_KEY in environment variables
- Use strong, random secrets (min 32 characters)
- Set reasonable expiration times (1-24 hours)
- Validate tokens on every protected request

❌ **DON'T:**
- Hardcode JWT_KEY in source code
- Share tokens between environments
- Store sensitive data in JWT payload
- Use weak secrets like "secret123"

**Generate Strong Secret:**
```bash
# Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# OpenSSL
openssl rand -hex 64
```

### Role-Based Access Control (RBAC)

**Roles:**
- `USER`: Standard access
- `ADMIN`: Full system access
- `MODERATOR`: Content management access

**Implementation:**
```typescript
// Protect route with role
router.delete("/users/:id", 
  requireAuth, 
  requireRole([Role.ADMIN]), 
  UserController.delete
);
```

### Refresh Token Security

**Best Practices:**
- Store refresh tokens in HTTP-only, Secure cookies (not localStorage)
- Implement token rotation (issue new refresh token on use)
- Implement reuse detection (revoke all tokens if reused)
- Set strict expiration (e.g., 7 days)

### Password Security

**Current Implementation:**
- bcrypt with 10 salt rounds
- Passwords never stored in plain text
- Password hashedbefore database storage

**Recommendations:**

✅ **DO:**
- Require minimum 8 characters
- Enforce password complexity (uppercase, lowercase, numbers, symbols)
- Implement password reset flow
- Add rate limiting on login attempts

❌ **DON'T:**
- Return passwords in API responses (already excluded)
- Log passwords (even encrypted)
- Send passwords in query parameters

**Example: Password Requirements**
```typescript
const passwordSchema = z.string()
  .min(8, "Password must be at least 8 characters")
  .regex(/[A-Z]/, "Password must contain uppercase letter")
  .regex(/[a-z]/, "Password must contain lowercase letter")
  .regex(/[0-9]/, "Password must contain number")
  .regex(/[^A-Za-z0-9]/, "Password must contain special character");
```

## Input Validation

### Zod Schemas

**Always validate user input:**

```typescript
// ❌ VULNERABLE
router.post("/users", async (req, res) => {
  const { email, age } = req.body;
  // email might be malicious SQL, age might be a string!
  const user = await prisma.$queryRawUnsafe(
    `SELECT * FROM users WHERE email = '${email}'`
  );
});

// ✅ SECURE
const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    age: z.number().int().min(0).max(120),
  }),
});

router.post(
  "/users",
  validateRequest(createUserSchema),
  UserController.create
);
```

### SQL Injection Prevention

**Prisma Client automatically prevents SQL injection:**

```typescript
// ✅ SAFE - Prisma uses parameterized queries
const user = await prisma.user.findUnique({
  where: { email: userInput },
});

// ❌ DANGEROUS - Never use raw SQL with user input
const user = await prisma.$queryRawUnsafe(
  `SELECT * FROM users WHERE email = '${userInput}'`
);
```

### XSS Prevention

**Content Security Policy (CSP):**

Add to Gateway:
```typescript
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
    },
  },
}));
```

## Environment Variables

### Sensitive Data

**Never commit `.env` files to version control:**

```bash
# .gitignore (already configured)
.env
.env.local
.env.production
```

**Use `.env.example` for documentation:**
```env
# .env.example
DATABASE_URL="postgresql://user:password@localhost:5432/db"
JWT_KEY="your-secret-key-here"
PORT=3001
```

### Production Secrets Management

**Options:**

1. **Docker Secrets** (Docker Swarm)
2. **Kubernetes Secrets** (K8s)
3. **AWS Secrets Manager**
4. **HashiCorp Vault**
5. **Azure Key Vault**

**Example with Kubernetes:**
```yaml
apiVersion: v1
kind: Secret
metadata:
  name: app-secrets
type: Opaque
data:
  JWT_KEY: base64-encoded-secret
  DATABASE_URL: base64-encoded-url
```

## Database Security

### Connection Security

**Use SSL in production:**

```env
# Production
DATABASE_URL="postgresql://user:pass@host:5432/db?sslmode=require"
```

### Least Privilege Principle

**Create separate database users:**

```sql
-- Read-only user for analytics
CREATE USER analytics WITH PASSWORD 'strong-password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analytics;

-- App user with specific permissions
CREATE USER app_user WITH PASSWORD 'strong-password';
GRANT SELECT, INSERT, UPDATE ON users TO app_user;
```

### Backup & Recovery

**Regular backups:**
```bash
# Daily backup script
pg_dump -U postgres microservices_db > backup_$(date +%Y%m%d).sql

# Restore
psql -U postgres microservices_db < backup_20241202.sql
```

### Data Encryption

**Encrypt sensitive fields:**

```typescript
import crypto from "crypto";

const algorithm = "aes-256-gcm";
const key = Buffer.from(process.env.ENCRYPTION_KEY!, "hex");

function encrypt(text: string): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(text, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  
  return Buffer.concat([iv, authTag, encrypted]).toString("hex");
}
```

## API Security

### Rate Limiting

**Current Configuration:**
- 100 requests per 15 minutes per IP
- Gateway level

**Adjust for production:**
```typescript
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100, // Adjust based on usage
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({
      errors: [{ message: "Too many requests, please try again later" }]
    });
  },
});
```

**Per-endpoint rate limiting:**
```typescript
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, // Only 5 login attempts per 15 min
});

app.post("/v1/auth/signin", strictLimiter, AuthController.signin);
```

### CORS Configuration

**Production setup:**

```typescript
import cors from "cors";

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || [];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
```

### Security Headers

**Helmet configuration:**

```typescript
app.use(helmet({
  contentSecurityPolicy: true,
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: true,
  dnsPrefetchControl: true,
  frameguard: true,
  hidePoweredBy: true,
  hsts: true,
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: true,
  referrerPolicy: true,
  xssFilter: true,
}));
```

## Production Checklist

### Before Deployment

- [ ] All secrets stored in secure vault (not in code)
- [ ] JWT_KEY is strong random string (64+ characters)
- [ ] Database uses SSL connection
- [ ] Rate limiting configured appropriately
- [ ] CORS restricted to allowed origins only
- [ ] Helmet security headers enabled
- [ ] Input validation on all endpoints
- [ ] Error messages don't leak sensitive info
- [ ] Logging doesn't include passwords or tokens
- [ ] Database backups automated
- [ ] Health checks configured
- [ ] Graceful shutdown implemented

### Monitoring

**Add security monitoring:**

```typescript
// Log authentication failures
logger.warn("Failed login attempt", {
  email: req.body.email,
  ip: req.ip,
  userAgent: req.get("user-agent"),
});

// Alert on suspicious activity
if (failedAttempts > 10) {
  logger.error("Possible brute force attack", { ip: req.ip });
  // Send alert to security team
}
```

### Audit Trail

**Log important actions:**

```typescript
await prisma.auditLog.create({
  data: {
    userId: req.currentUser.userId,
    action: "USER_CREATED",
    resource: "users",
    resourceId: newUser.id,
    ip: req.ip,
    userAgent: req.get("user-agent"),
    timestamp: new Date(),
  },
});
```

## Common Vulnerabilities

### 1. Mass Assignment

**Vulnerable:**
```typescript
// User can set isAdmin=true!
const user = await prisma.user.create({
  data: req.body,
});
```

**Secure:**
```typescript
const { email, password, name } = req.body;
const user = await prisma.user.create({
  data: { email, password, name },
});
```

### 2. Insecure Direct Object References (IDOR)

**Vulnerable:**
```typescript
// Any authenticated user can access any user!
router.get("/users/:id", requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
  });
  res.json({ user });
});
```

**Secure:**
```typescript
router.get("/users/:id", requireAuth, async (req, res) => {
  // Only allow users to access their own data
  if (req.params.id !== req.currentUser.userId) {
    throw new UnauthorizedError("Access denied");
  }
  
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
  });
  res.json({ user });
});
```

### 3. Information Disclosure

**Vulnerable:**
```typescript
// Leaks implementation details
res.status(500).json({
  error: error.stack, // Shows file paths!
});
```

**Secure:**
```typescript
if (process.env.NODE_ENV === "production") {
  res.status(500).json({
    errors: [{ message: "Internal server error" }],
  });
} else {
  res.status(500).json({
    errors: [{ message: error.message }],
    stack: error.stack,
  });
}
```

## Reporting Security Issues

If you discover a security vulnerability:

1. **Do NOT** create a public GitHub issue
2. Email security@yourcompany.com
3. Include:
   - Description of vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We aim to respond within 24 hours.

## Security Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [Prisma Security](https://www.prisma.io/docs/concepts/components/prisma-client/raw-database-access#sql-injection)
