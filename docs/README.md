# Documentation Index

Welcome to the Node.js Microservices Template documentation!

## 📚 Table of Contents

### Getting Started
- [**🚀 Onboarding Guide**](./ONBOARDING.md) - **START HERE!** Complete guide for new developers
- [README](../README.md) - Quick start guide and project overview
- [Application Flow](./APPLICATION_FLOW.md) - Detailed startup and request flow
- [Observability Guide](./OBSERVABILITY.md) - Monitoring, Logging, and Tracing details
- [Development Guide](./DEVELOPMENT.md) - Complete development workflow and best practices

### Architecture & Design
- [Architecture Overview](./ARCHITECTURE.md) - System design, patterns, and data flow
- [Project Structure](./DEVELOPMENT.md#project-structure) - Folder organization
- [Diagrams](../diagrams/) - Visual architecture diagrams

### API Documentation
- [API Reference](./API_REFERENCE.md) - Complete endpoint documentation
- [Swagger UI](http://localhost:3000/api-docs) - Interactive API testing (when running)

### Observability & Monitoring
- **[Grafana](http://localhost:3003)** - Dashboards (admin/admin)
- **[Prometheus](http://localhost:9090)** - Metrics Explorer
- **[Jaeger](http://localhost:16686)** - Distributed Tracing
- **[Loki](http://localhost:3100)** - Log Aggregation

### Database
- [Database Migrations](./DATABASE_MIGRATIONS.md) - Schema versioning and migration guide
- [Prisma Schema](../packages/database/prisma/schema.prisma) - Database schema definition

### Security & Implementation
- [Security Guide](./SECURITY.md) - Security best practices and guidelines
- [Security Guide](./SECURITY.md) - Security best practices and guidelines

## 🎯 Quick Navigation

### I want to...

**...learn about microservices (I'm new!)**
→ Read [Onboarding Guide](./ONBOARDING.md) - Comprehensive guide for beginners

**...understand the system architecture**
→ Read [Architecture Overview](./ARCHITECTURE.md) or [Onboarding: Architecture](./ONBOARDING.md#4-understanding-the-architecture)

**...create a new microservice**
→ Follow [Onboarding: Service Creation](./ONBOARDING.md#5-service-creation-workflow)

**...start developing**
→ Follow [Development Guide](./DEVELOPMENT.md) or [Onboarding: Getting Started](./ONBOARDING.md#3-getting-started)

**...test the API**
→ Check [API Reference](./API_REFERENCE.md) or visit [Swagger UI](http://localhost:3000/api-docs)

**...deploy to production**
→ Review [Security Guide](./SECURITY.md) and ensure all checklist items are complete

**...work with the database**
→ Read [Database Migrations](./DATABASE_MIGRATIONS.md)

**...add a new feature**
→ See [Development Guide: Adding a New Feature](./DEVELOPMENT.md#adding-a-new-feature)

## 📋 Documentation by Role

### For New Developers
1. [**Onboarding Guide**](./ONBOARDING.md) - Complete guide from basics to advanced
2. [Development Guide](./DEVELOPMENT.md) - Setup, workflow, standards
3. [Architecture Overview](./ARCHITECTURE.md) - Understand the system
4. [API Reference](./API_REFERENCE.md) - Endpoint specifications

### For DevOps/SRE
1. [Onboarding: Deployment](./ONBOARDING.md#11-deployment--scaling) - Deployment strategies
2. [Security Guide](./SECURITY.md) - Production checklist
3. [Database Migrations](./DATABASE_MIGRATIONS.md) - Schema management
4. [Architecture: Deployment](./ARCHITECTURE.md#deployment-architecture) - Deployment patterns

### For Product/QA
1. [Onboarding: Architecture](./ONBOARDING.md#4-understanding-the-architecture) - System overview
2. [API Reference](./API_REFERENCE.md) - Test endpoints
3. [Swagger UI](http://localhost:3000/api-docs) - Interactive testing
4. [Architecture: Data Flow](./ARCHITECTURE.md#data-flow) - Understand request flow

## 🏗️ Project Overview

```
node-microservices-template/
├── apps/                   # Microservices
│   ├── gateway/            # API Gateway (Port 3000)
│   ├── auth/               # Authentication (Port 3001)
│   └── users/              # User Management (Port 3002)
├── packages/               # Shared Code
│   ├── common/             # Utilities & Middleware
│   ├── database/           # Prisma Client
│   ├── logger/             # Logging
│   ├── tsconfig/           # TypeScript Config
│   └── eslint-config/      # Linting Rules
├── docs/                   # Documentation (you are here!)
├── diagrams/               # Architecture Diagrams
└── docker-compose.yml      # Local Infrastructure
```

## ✨ Key Features

- **JWT Authentication** - Secure token-based auth
- **Input Validation** - Zod schema validation
- **Rate Limiting** - DDoS protection (100 req/15min)
- **Health Checks** - `/health` and `/readiness` endpoints
- **Request Tracking** - UUID-based distributed tracing
- **API Versioning** - `/v1/` prefix on all routes
- **Database Migrations** - Version-controlled schema changes
- **Graceful Shutdown** - Proper SIGTERM/SIGINT handling
- **Production-Ready** - Security best practices included

## 🔧 Technology Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript 5.x
- **Framework**: Express.js
- **Database**: PostgreSQL 17
- **ORM**: Prisma 6.x
- **Monorepo**: Turborepo + pnpm
- **Authentication**: JWT (jsonwebtoken)
- **Validation**: Zod
- **Logging**: Pino

## 📖 External Resources

### Official Documentation
- [Node.js Docs](https://nodejs.org/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [Prisma Docs](https://www.prisma.io/docs)
- [Turborepo Docs](https://turbo.build/repo/docs)

### Learning Resources
- [Microservices Patterns](https://microservices.io/patterns/index.html)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [REST API Design](https://restfulapi.net/)
- [JWT Introduction](https://jwt.io/introduction)

## 🤝 Contributing

When adding new documentation:

1. **Follow the template** - See existing docs for structure
2. **Update this index** - Add links to new documents
3. **Use markdown** - GitHub-flavored markdown
4. **Add diagrams** - Use Mermaid for diagrams
5. **Keep it current** - Update docs when code changes

## 📝 Documentation Standards

### File Naming
- Use UPPERCASE for main docs: `ARCHITECTURE.md`
- Use lowercase for specific guides: `database-migrations.md`
- Use hyphens for multi-word files: `api-reference.md`

### Structure
```markdown
# Title

Brief description

## Table of Contents
- [Section 1](#section-1)

## Section 1

Content...
```

### Code Examples
Always include:
- Language identifier for syntax highlighting
- Comments explaining complex parts
- Full working examples

### Diagrams
- Use Mermaid for sequence/flow diagrams
- Use ASCII art for simple structures
- Save complex diagrams as images in `/diagrams`

## 🔄 Keeping Docs Updated

This documentation should be updated when:
- ✅ Adding new endpoints (update API_REFERENCE.md)
- ✅ Changing architecture (update ARCHITECTURE.md)
- ✅ Adding dependencies (update DEVELOPMENT.md)
- ✅ Modifying security practices (update SECURITY.md)
- ✅ Changing database schema (update DATABASE_MIGRATIONS.md)

## 📧 Questions?

- **Technical Issues**: Create a GitHub issue
- **Security Concerns**: Email security@yourcompany.com
- **General Questions**: Check existing docs or ask in team chat

---

Last Updated: 2024-12-02
