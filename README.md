# Node.js Microservices Template

A production-ready microservices template built with **Node.js**, **TypeScript**, **Express**, **PostgreSQL**, and **Turborepo**.

## 🏗 Architecture

See the [System Architecture Diagram](diagrams/system-architecture.md) for a high-level overview.

### 🔄 Authentication Flow

See the [Authentication Sequence Diagram](diagrams/auth-sequence.md) for details on the signup/login process.

### 🗄️ Database Schema

See the [Database ER Diagram](diagrams/database-er.md) for the data model.

### 📡 Service Communication

See the [Service Communication Diagram](diagrams/service-communication.md) for how services interact.

### 📦 Deployment

See the [Deployment Diagram](diagrams/deployment.md) for the container layout.

### 🧩 Internal Component Structure

See the [Component Structure Diagram](diagrams/component-structure.md) for the internal layering of services.

## ✨ Features

### Core Features
- **JWT Authentication**: Secure token-based authentication with middleware
- **Input Validation**: Request validation using Zod schemas
- **Config Validation**: Environment variable validation on startup
- **API Documentation**: Interactive Swagger UI at `/api-docs`
- **Structured Logging**: Production-ready logging with Pino
- **Error Handling**: Centralized error handling with custom error classes

### Production-Ready Features
- **Rate Limiting**: DDoS protection on the API Gateway
- **Request ID Tracking**: Distributed tracing across microservices
- **API Versioning**: `/v1/` prefix for all routes
- **Health Checks**: `/health` and `/readiness` endpoints for monitoring
- **Graceful Shutdown**: Proper SIGTERM/SIGINT handling
- **Database Migrations**: Version-controlled schema changes with Prisma

## 📂 Project Structure

```text
.
├── apps/                       # Microservices
│   ├── gateway/                # API Gateway (Reverse Proxy)
│   │   └── src/
│   │       ├── index.ts        # Entry point & Proxy config
│   │       └── swagger.yaml    # API Documentation
│   ├── auth/                   # Authentication Service
│   │   └── src/
│   │       ├── controllers/    # Request Handlers
│   │       ├── services/       # Business Logic
│   │       ├── routes/         # Route Definitions
│   │       └── schemas/        # Zod Validation Schemas
│   └── users/                  # User Management Service
│       └── src/
│           ├── controllers/
│           ├── services/
│           └── routes/
├── packages/                   # Shared Libraries
│   ├── common/                 # Shared Utilities, Middlewares, Errors
│   │   └── src/
│   │       ├── middlewares/    # validateRequest, errorHandler
│   │       ├── utils/          # env validation, date helpers
│   │       └── errors/         # Custom Error classes
│   ├── database/               # Prisma Client & Schema
│   │   └── prisma/
│   │       └── schema.prisma   # Database Schema
│   ├── logger/                 # Structured Logging (Pino)
│   ├── tsconfig/               # Shared TypeScript Configs
│   └── eslint-config/          # Shared Linting Rules
├── docker-compose.yml          # Local Infrastructure (Postgres, Redis)
├── turbo.json                  # Turborepo Pipeline Config
└── package.json                # Root Config
```

## 🚀 Getting Started

### Prerequisites
- **Node.js** >= 18
- **pnpm** (`npm i -g pnpm`)
- **Docker** & **Docker Compose**

### Setup

1.  **Install Dependencies**:
    ```bash
    pnpm install
    ```

2.  **Start Infrastructure**:
    Start PostgreSQL and Redis containers.
    ```bash
    docker-compose up -d
    ```

3.  **Setup Database**:
    Generate Prisma client and create initial migration.
    ```bash
    pnpm run db:generate
    pnpm run db:migrate
    ```
    
    **Note**: For development prototyping, you can use `pnpm run db:push` instead of migrations. For production, always use migrations. See [Database Migrations Guide](docs/DATABASE_MIGRATIONS.md).

4.  **Run Development**:
    Start all services in watch mode.
    ```bash
    pnpm dev
    ```

### 🔗 API Documentation
Once the app is running, visit the **Swagger UI** at:
👉 **http://localhost:3000/api-docs**

### 📊 Observability & Monitoring
Access the monitoring stack at:

- **Grafana (Dashboards)**: [http://localhost:3003](http://localhost:3003) (User: `admin`, Pass: `admin`)
- **Prometheus (Metrics)**: [http://localhost:9090](http://localhost:9090)
- **Jaeger (Tracing)**: [http://localhost:16686](http://localhost:16686)
- **Loki (Logs)**: [http://localhost:3100](http://localhost:3100) (API only)

## 🔐 Environment Variables

The project requires environment variables for each service. You can find examples in `.env.example` files in each directory.

### Required Environment Variables

#### `packages/database/.env`
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/microservices_db"
```

#### `apps/gateway/.env`
```env
PORT=3000
AUTH_SERVICE_URL="http://localhost:3001"
USERS_SERVICE_URL="http://localhost:3002"
```

#### `apps/auth/.env`
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/microservices_db"
JWT_KEY="your-super-secret-jwt-key-change-in-production"
PORT=3001
```

#### `apps/users/.env`
```env
DATABASE_URL="postgresql://postgres:password@localhost:5432/microservices_db"
PORT=3002
```

**Quick Setup**: Copy all `.env.example` files to `.env`:
```bash
cp packages/database/.env.example packages/database/.env
cp apps/auth/.env.example apps/auth/.env
cp apps/users/.env.example apps/users/.env
cp apps/gateway/.env.example apps/gateway/.env
```

## 🛠 Key Concepts

### Monorepo (Turborepo)
- **Caching**: Builds and tasks are cached for faster rebuilds
- **Dependency Management**: pnpm workspaces for efficient package management
- **Internal Packages**: Shared code via `@repo/*` packages

### Layered Architecture
- **Routes**: Define endpoints and apply middleware
- **Controllers**: Handle HTTP request/response
- **Services**: Contain business logic and database operations

### Validation
- **Input Validation**: Zod schemas validate all incoming requests
- **Config Validation**: `validateEnv` ensures required environment variables exist on startup

## 📚 Documentation

> **New to microservices?** Start with the [**🚀 Onboarding Guide**](./docs/ONBOARDING.md) - A comprehensive guide designed for developers new to microservices architecture.

For detailed documentation, see the [`docs/`](./docs) directory:

- **[📖 Documentation Index](./docs/README.md)** - Start here for complete documentation navigation
- **[🚀 Onboarding Guide](./docs/ONBOARDING.md)** - Complete guide for new developers (microservices concepts, service creation, communication patterns)
- **[🌊 Application Flow](./docs/APPLICATION_FLOW.md)** - Detailed startup and request flow guide
- **[🏗️ Architecture Overview](./docs/ARCHITECTURE.md)** - System design and patterns
- **[💻 Development Guide](./docs/DEVELOPMENT.md)** - Setup, workflow, and best practices
- **[🔌 API Reference](./docs/API_REFERENCE.md)** - Complete endpoint documentation
- **[🗄️ Database Migrations](./docs/DATABASE_MIGRATIONS.md)** - Schema management guide
- **[🔐 Security Guide](./docs/SECURITY.md)** - Security best practices

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

Built with:
- [Turborepo](https://turbo.build/) - Monorepo management
- [Prisma](https://www.prisma.io/) - Next-generation ORM
- [Express](https://expressjs.com/) - Web framework
- [Zod](https://zod.dev/) - TypeScript-first schema validation
