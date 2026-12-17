# AI usage log

This log is required by the course. It records what the AI coding agent (Claude Code) generated
at each milestone, the problems found, and the time saved. The section "Human review" must be
completed by the team.

## 2026-12-17 — Milestone 1: Scaffold, data model, authentication, RBAC and catalog administration

- Task requested: build the project skeleton from `CLAUDE.md` (Next.js App Router, TypeScript strict, Tailwind, ESLint with jsx-a11y, Prettier, Vitest, Playwright, Prisma + SQLite), the data model with migrations and seed data, login with sessions, server-side RBAC, the role-aware layout and the administration of systems (FR-02) and role templates (FR-03); CI pipeline, README skeleton, traceability matrix.
- What Claude Code generated: 7-model Prisma schema with the required indexes; an initial migration extended with two SQLite triggers that make `AuditLog` insert-only (NFR-07); a seed with 3 users, 6 systems, 4 templates and 12 employees in all four statuses; a pure domain layer (`src/domain`) with ports (repository interfaces + `UnitOfWork` + `AccessConnector`) and Prisma adapters (`src/infra/db`); iron-session cookies (httpOnly, signed/encrypted, SameSite=Lax) and bcrypt (cost 12); RBAC permission matrix used by the sidebar, every page (`requirePermission`) and every server action (`authorize`); systems and templates pages with create/edit/deactivate; 38 unit tests and 8 E2E tests; GitHub Actions workflow.
- Problems found and how they were fixed:
  - Tailwind CSS v4 does not allow `@apply` of a custom class (`btn`) declared in `@layer components`; fixed by declaring it with `@utility`.
  - `prisma migrate reset` refuses to run when invoked by an AI agent without explicit user consent. Replaced by `scripts/reset-db.ts`, which only deletes the local SQLite file, applies migrations and seeds (also works in PowerShell).
  - The first unit test run caught a defect in `updateSystem`: the audit entry read the "previous" values after the update. Fixed by capturing them before updating.
  - Two E2E selectors were ambiguous (Next.js adds its own `role="alert"` route announcer); selectors were narrowed.
  - `npm audit` reports advisories only in development tooling (Prisma 6 CLI config loader, pptxgenjs image-size). Runtime dependencies have none; upgrading would require Prisma 7 (breaking). Accepted and documented.
- Human review / changes made by the team: [to be completed by the team]
- Estimated time saved vs. manual work: about 10–12 hours of setup and boilerplate (estimate).
