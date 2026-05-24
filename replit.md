# Gestão de Remessas

Sistema de gestão de remessas com controle de acesso por perfil para administradores e operadores.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/remessas run dev` — run the frontend (port 22562)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Auth: Session cookie (bcryptjs + in-memory sessions)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/db/src/schema/` — Drizzle table definitions (users, remessas, movimentos)
- `artifacts/api-server/src/routes/` — API route handlers (auth, users, remessas, dashboard)
- `artifacts/api-server/src/lib/session.ts` — Session cookie auth middleware
- `artifacts/remessas/src/` — React frontend

## Architecture decisions

- Session-based auth with httpOnly cookie (no JWT). In-memory session store sufficient for single-instance deployment.
- Movimento (movement) records are auto-created when a remessa is created (type: "entrada") and when movimentos are posted via the API.
- Remessa status is auto-updated when a movimento is registered: entrada→em_estoque, transferencia→em_transferencia, recebimento→recebido.
- Admin role required for user management (CRUD users). Operator role required for shipment management.
- Dashboard endpoints use aggregation queries with count() for summary stats.

## Product

- **Login**: Email/password with role-based access (admin or operator)
- **Dashboard**: Stats overview (total remessas, users, today's entries, in-transfer count), recent activity feed, status breakdown
- **Remessas**: List, create, and track shipments with full movement history timeline
- **Movimentos**: Register entrada/transferencia/recebimento movements per shipment with location and notes
- **Usuarios**: Admin-only user management — create, edit, deactivate users with role assignment

## User preferences

- Interface in Brazilian Portuguese
- Admin user: admin@remessas.com / admin123
- Operator user: operador@remessas.com / operador123

## Gotchas

- Always re-run codegen after changing openapi.yaml: `pnpm --filter @workspace/api-spec run codegen`
- Session store is in-memory — sessions are lost when the API server restarts. For production, replace with a DB-backed session store.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
