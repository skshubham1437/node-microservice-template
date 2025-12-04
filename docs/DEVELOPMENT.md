# Development Guide

Complete guide for developers working on this microservices project.

## Table of Contents
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Application Flow](./APPLICATION_FLOW.md)
- [Onboarding Guide](./ONBOARDING.md)
- [Project Structure](#project-structure)
- [Development Workflow](#development-workflow)
- [CI/CD Pipelines](#cicd-pipelines)
- [Code Standards](#code-standards)
- [Testing Guide](#testing-guide)
- [Debugging](#debugging)

## Prerequisites

### Required Tools
- **Node.js** >= 18.0.0
- **pnpm** >= 9.0.0
- **Docker** and **Docker Compose**
- **Git**

### Recommended Tools
- **VS Code** with extensions:
  - ESLint
  - Prettier
  - Prisma
  - Docker
- **Postman** or **Insomnia** for API testing
- **Database Client**: TablePlus, DBeaver, or pgAdmin

## Getting Started

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd node-microservices-template

# Install pnpm globally (if not already installed)
npm install -g pnpm

# Install dependencies
pnpm install
```

### 2. Setup Environment Variables

Copy the example env files:

```bash
cp packages/database/.env.example packages/database/.env
cp apps/auth/.env.example apps/auth/.env
cp apps/users/.env.example apps/users/.env
cp apps/gateway/.env.example apps/gateway/.env
```

**Update values if needed** (default values work for local development).

### 3. Start Infrastructure

```bash
# Start full stack (DB, Cache, Monitoring)
docker-compose up -d

# Verify containers are running
docker-compose ps
```

**Services exposed:**
- Postgres: 5432
- Redis: 6379
- Grafana: http://localhost:3003 (admin/admin)
- Prometheus: http://localhost:9090
- Jaeger: http://localhost:16686
- Gateway: http://localhost:3000

### 4. Setup Database

**Option A: Using Migrations (Recommended)**
```bash
pnpm run db:generate
pnpm run db:migrate
```

**Option B: Quick Prototyping**
```bash
pnpm run db:generate
pnpm run db:push
```

### 5. Start Development Servers

```bash
# Start all services in watch mode
pnpm dev
```

This will start:
- Gateway: http://localhost:3000
- Auth Service: http://localhost:3001
- Users Service: http://localhost:3002

### 6. Verify Installation

```bash
# Check health endpoints
curl http://localhost:3000/health
curl http://localhost:3001/health
curl http://localhost:3002/health

# Visit Swagger docs
open http://localhost:3000/api-docs
```

## Project Structure

```
node-microservices-template/
├── apps/                       # Microservices
│   ├── gateway/                # API Gateway
│   │   ├── src/
│   │   │   ├── index.ts        # Entry point
│   │   │   └── swagger.yaml    # API docs
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── auth/                   # Authentication Service
│   │   ├── src/
│   │   │   ├── index.ts        # Entry point
│   │   │   ├── controllers/    # Request handlers
│   │   │   ├── services/       # Business logic
│   │   │   ├── routes/         # Route definitions
│   │   │   └── schemas/        # Zod validation
│   │   └── package.json
│   └── users/                  # Users Service
│       └── src/
│           ├── index.ts
│           ├── controllers/
│           ├── services/
│           └── routes/
├── packages/                   # Shared packages
│   ├── common/                 # Shared utilities
│   │   ├── src/
│   │   │   ├── errors.ts       # Custom errors
│   │   │   ├── middlewares/    # Shared middleware
│   │   │   └── utils/          # Helper functions
│   ├── database/               # Prisma client
│   │   ├── prisma/
│   │   │   ├── schema.prisma   # Database schema
│   │   │   └── migrations/     # Migration files
│   │   └── src/index.ts
│   ├── logger/                 # Logging setup
│   ├── tsconfig/               # Shared TS configs
│   └── eslint-config/          # Linting rules
├── docs/                       # Documentation
├── diagrams/                   # Architecture diagrams
├── docker-compose.yml          # Local infrastructure
├── turbo.json                  # Turborepo config
└── package.json                # Root package.json
```

## Development Workflow

### Adding a New Feature

1. **Create a new branch**
   ```bash
   git checkout -b feature/my-feature
   ```

2. **Update Prisma schema** (if needed)
   ```prisma
   // packages/database/prisma/schema.prisma
   model Post {
     id        String   @id @default(uuid())
     title     String
     content   String
     authorId  String
     author    User     @relation(fields: [authorId], references: [id])
     createdAt DateTime @default(now())
   }
   ```

3. **Create migration**
   ```bash
   pnpm run db:migrate
   # Name it descriptively: "add_post_model"
   ```

4. **Add validation schema**
   ```typescript
   // apps/auth/src/schemas/post.schema.ts
   import { z } from "zod";
   
   export const createPostSchema = z.object({
     body: z.object({
       title: z.string().min(1).max(100),
       content: z.string(),
     }),
   });
   ```

5. **Create service**
   ```typescript
   // apps/users/src/services/post.service.ts
   import { prisma } from "@repo/database";
   
   export class PostService {
     static async createPost(title: string, content: string, authorId: string) {
       return await prisma.post.create({
         data: { title, content, authorId },
       });
     }
   }
   ```

6. **Create controller**
   ```typescript
   // apps/users/src/controllers/post.controller.ts
   import { Request, Response, NextFunction } from "express";
   import { PostService } from "../services/post.service";
   
   export class PostController {
     static async createPost(req: Request, res: Response, next: NextFunction) {
       try {
         const { title, content } = req.body;
         const authorId = req.currentUser!.userId;
         const post = await PostService.createPost(title, content, authorId);
         res.status(201).json({ post });
       } catch (error) {
         next(error);
       }
     }
   }
   ```

7. **Add route**
   ```typescript
   // apps/users/src/routes/posts.ts
   import express from "express";
   import { validateRequest, requireAuth } from "@repo/common";
   import { PostController } from "../controllers/post.controller";
   import { createPostSchema } from "../schemas/post.schema";
   
   const router = express.Router();
   
   router.post(
     "/",
     requireAuth,
     validateRequest(createPostSchema),
     PostController.createPost
   );
   
   export { router as postsRouter };
   ```

8. **Mount in app**
   ```typescript
   // apps/users/src/index.ts
   import { postsRouter } from "./routes/posts";
   
   app.use("/v1", requireAuth, usersRouter);
   app.use("/v1/posts", postsRouter);  // New route
   ```

9. **Test**
   ```bash
   # Manual testing
   curl -X POST http://localhost:3000/v1/posts \
     -H "Authorization: Bearer YOUR_JWT" \
     -H "Content-Type: application/json" \
     -d '{"title":"My Post","content":"Hello World"}'
   ```

10. **Build and verify**
    ```bash
    pnpm build
    ```

### Working with Multiple Services

**Run specific service:**
```bash
pnpm --filter gateway dev
pnpm --filter auth dev
```

**Build specific service:**
```bash
pnpm --filter users build
```

**Add dependency to service:**
```bash
pnpm add express --filter auth
pnpm add -D @types/express --filter auth
```

pnpm add -D @types/express --filter auth
```

## CI/CD Pipelines

We use GitHub Actions for automated testing and deployment.

### Continuous Integration (CI)
Runs on every Pull Request and Push to `main`.
- **Linting**: Checks for code style issues.
- **Type Checking**: Verifies TypeScript types.
- **Testing**: Runs unit and integration tests.

### Continuous Deployment (CD)
Runs on Push to `main` (after CI passes).
- **Build**: Creates Docker images for Gateway, Auth, and Users services.
- **Push**: Pushes images to GitHub Container Registry (GHCR).

## Code Standards

### TypeScript

**tsconfig extends base:**
```json
{
  "extends": "@repo/tsconfig/base.json",
  "compilerOptions": {
    "outDir": "./dist"
  },
  "include": ["src/**/*"]
}
```

**Type safety:**
```typescript
// ❌ Bad
const user = await prisma.user.findUnique({ where: { id } });
console.log(user.email); // Might be null!

// ✅ Good
const user = await prisma.user.findUnique({ where: { id } });
if (!user) throw new NotFoundError("User not found");
console.log(user.email); // Safe
```

### Naming Conventions

- **Files**: `kebab-case.ts`
- **Classes**: `PascalCase`
- **Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Interfaces**: `PascalCase` (no `I` prefix)

```typescript
// Good
class UserService {}
const getUserById = () => {};
const MAX_RETRIES = 3;
interface UserPayload {}
```

### Error Handling

**Always use custom errors:**
```typescript
// ❌ Bad
throw new Error("User not found");

// ✅ Good
throw new NotFoundError("User not found");
```

**Handle async errors:**
```typescript
// ❌ Bad
router.get("/users/:id", async (req, res) => {
  const user = await UserService.getUser(req.params.id);
  res.json({ user });
});

// ✅ Good
router.get("/users/:id", async (req, res, next) => {
  try {
    const user = await UserService.getUser(req.params.id);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});
```

### Validation

**Always validate input:**
```typescript
import { z } from "zod";
import { validateRequest } from "@repo/common";

const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
  }),
});

router.post(
  "/users",
  validateRequest(createUserSchema),
  UserController.create
);
```

## Testing Guide

### Unit Tests (TODO)

```typescript
// auth.service.test.ts
import { AuthService } from "./auth.service";

describe("AuthService", () => {
  it("should hash password on signup", async () => {
    const result = await AuthService.signup(
      "test@test.com",
      "password123",
      "Test User"
    );
    expect(result.user.password).not.toBe("password123");
  });
});
```

### Integration Tests (TODO)

```typescript
// auth.integration.test.ts
import request from "supertest";
import app from "../index";

describe("POST /v1/signup", () => {
  it("should create a user", async () => {
    const response = await request(app)
      .post("/v1/signup")
      .send({
        email: "test@test.com",
        password: "password123",
      });
    
    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe("test@test.com");
  });
});
```

## Debugging

### VS Code Launch Configuration

Create `.vscode/launch.json`:

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Auth Service",
      "type": "node",
      "request": "launch",
      "cwd": "${workspaceFolder}/apps/auth",
      "runtimeExecutable": "pnpm",
      "runtimeArgs": ["dev"],
      "skipFiles": ["<node_internals>/**"]
    }
  ]
}
```

### Database Debugging

```bash
# Open Prisma Studio
pnpm run db:studio

# View logs
docker-compose logs -f postgres

# Connect via psql
docker exec -it node-microservices-template-postgres-1 psql -U postgres -d microservices_db
```

### Common Issues

**Port already in use:**
```bash
# Find process
lsof -i :3000

# Kill process
kill -9 <PID>
```

**Prisma client not generated:**
```bash
pnpm run db:generate
```

**Database connection error:**
```bash
# Check if Postgres is running
docker-compose ps

# Restart if needed
docker-compose restart postgres
```

## Useful Commands

```bash
# Development
pnpm dev                    # Start all services
pnpm build                  # Build all services
pnpm lint                   # Lint all code
pnpm format                 # Format with Prettier

# Database
pnpm run db:generate        # Generate Prisma client
pnpm run db:migrate         # Create and apply migration
pnpm run db:push            # Push schema (no migration)
pnpm run db:studio          # Open Prisma Studio

# Docker
docker-compose up -d        # Start infrastructure
docker-compose down         # Stop infrastructure
docker-compose logs -f      # View logs
```

## Next Steps

1. Read [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
2. Check [API_REFERENCE.md](./API_REFERENCE.md) for endpoint docs
3. See [SECURITY.md](./SECURITY.md) for security guidelines
4. Follow [Architecture: Deployment](./ARCHITECTURE.md#deployment-architecture) for production deployment
