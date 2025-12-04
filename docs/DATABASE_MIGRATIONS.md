# Database Migrations Guide

## Using Migrations (Production-Ready)

For production environments, use Prisma migrations instead of `db:push`.

### Create a Migration

After updating your `schema.prisma`:

```bash
pnpm run db:migrate
```

This will:
1. Create a new migration file in `packages/database/prisma/migrations/`
2. Apply the migration to your database
3. Regenerate Prisma Client

### Deploy Migrations (Production)

In production or CI/CD:

```bash
pnpm run db:migrate:deploy
```

This applies all pending migrations without prompting.

### Reset Database

⚠️ **Warning**: This will delete all data!

```bash
pnpm run db:migrate:reset
```

## Migration vs Push

- **`db:push`**: Quick prototyping, development only (no migration history)
- **`db:migrate`**: Production-ready with version control and rollback support

## Initial Setup

If you're starting fresh:

```bash
# 1. Start infrastructure
docker-compose up -d

# 2. Create initial migration
pnpm run db:migrate

# 3. Start services
pnpm dev
```
