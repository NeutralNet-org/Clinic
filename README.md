# Have Your Business Online™ — Multi-Tenant Clinic Platform

Multi-tenant **Next.js (App Router) + NestJS + PostgreSQL (Prisma)** clinical management platform with role-based access control (RBAC), audit logging, patient portal, online appointment booking, labs, pharmacy, billing, and Render deployment configuration (`render.yaml`).

## Quick Start
1. Copy `.env.example` to `.env`, `apps/api/.env`, and `apps/web/.env`.
2. Push schema and seed:
   ```bash
   npm install
   npm run db:generate
   npx prisma db push --schema=packages/database/prisma/schema.prisma
   node apps/api/src/seed.ts
   ```
3. Build & Run:
   ```bash
   npm run build
   npm run start --workspace=apps/api
   npm run start --workspace=apps/web
   ```
