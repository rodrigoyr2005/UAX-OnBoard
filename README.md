# OnBoard — Access Lifecycle Manager

> Every employee gets the right access on day one and loses all of it on their last day — with alerts when something is forgotten and an audit trail to prove it.

## About this project

OnBoard is the **Capstone Project (Checkpoint 3)** of the course **Planning and Management of IT Projects**
(4th year, Degree in Computer Engineering — _Grado en Ingeniería Informática_) at
**Universidad Alfonso X el Sabio (UAX)**, academic year **2026/27**.

|                    |                                                                                                              |
| ------------------ | ------------------------------------------------------------------------------------------------------------ |
| Course             | Planning and Management of IT Projects                                                                       |
| University         | Universidad Alfonso X el Sabio (UAX)                                                                         |
| Degree             | Computer Engineering, 4th year                                                                               |
| Academic year      | 2026/27                                                                                                      |
| Assignment         | Capstone Project Challenge — Checkpoint 3: design, architect, develop and pitch a complete software solution |
| Team               | Rodrigo Yepes Rubio · Gabriel Hernanz · Javier Gómez                                                         |
| Development window | Thursday 17 – Sunday 20 December 2026                                                                        |
| Final pitch        | Monday 21 December 2026 (10 minutes, with live demo)                                                         |

The assignment asks teams to conceive, plan, architect, develop, test and present an MVP that solves a real-world
problem, **using AI agents in the design, development and testing** and documenting that usage. Accordingly, this
repository was built with **Claude Code** (an AI coding agent) guided by a written specification
([`CLAUDE.md`](CLAUDE.md)), with automated tests and a CI pipeline as quality gates and human review by the team.
Every AI-assisted step is recorded in [`docs/ai-log.md`](docs/ai-log.md).

The course evaluation covers innovation, planning, architecture, functionality, documentation and presentation. The
deliverables are listed below and live in [`deliverables/`](deliverables/) and [`docs/`](docs/).

| Deliverable                                                                                                                                 | Location                                  |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Working MVP (source code, tests, CI)                                                                                                        | this repository                           |
| Documentation package (Business Case, Requirements, Project Plan, Logical and Physical Architecture, Testing Report, User Guide, Use of AI) | `deliverables/OnBoard_Documentation.docx` |
| Pitch presentation (10 minutes)                                                                                                             | `deliverables/OnBoard_Pitch.pptx`         |
| Pitch and demo script                                                                                                                       | `deliverables/pitch-script.md`            |
| Backup demo video                                                                                                                           | `deliverables/demo-backup.webm`           |
| Architecture diagrams (Mermaid + PNG)                                                                                                       | `docs/architecture/`                      |
| Screenshots                                                                                                                                 | `docs/screenshots/`                       |
| Test reports and coverage                                                                                                                   | `docs/test-results/`                      |
| Requirement traceability                                                                                                                    | `docs/traceability.md`                    |
| AI usage log                                                                                                                                | `docs/ai-log.md`                          |

## The problem

When employees join a company, getting all their accesses (email, VPN, chat, project tools, repositories) takes days
and is coordinated by email or spreadsheets. When they leave, some accesses are forgotten and never revoked. These
**orphaned accounts** are a well-known security risk. Small and medium-sized companies (20–500 employees) rarely have an
identity team or an affordable tool to control this. OnBoard focuses on exactly that lifecycle.

## Features (MVP)

| ID    | Feature                                                                                                                                                                                                                   |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-01 | Login with email and password; one role per user (HR, IT, SECURITY_ADMIN) that controls what each user sees and does                                                                                                      |
| FR-02 | Systems catalog (Email, VPN, GitHub, Jira, CRM, Slack…), each `MANUAL` or `AUTOMATED_GITHUB`                                                                                                                              |
| FR-03 | Role templates (Developer, Sales, Support, Intern) listing the systems a job role needs                                                                                                                                   |
| FR-04 | Register a joiner → one GRANT task per template system, due on the start date                                                                                                                                             |
| FR-05 | IT task queue filterable by status, type, system and employee; mark DONE or FAILED with a note                                                                                                                            |
| FR-06 | Offboard a leaver → one REVOKE task for every system that was granted                                                                                                                                                     |
| FR-07 | Real GitHub automation: GRANT adds the user as collaborator of the demo repository (lowest level requested); REVOKE cancels the invitation and removes them; failures can be retried, and HR can correct a wrong username |
| FR-08 | **Orphaned access alerts**: a REVOKE still open more than N days (default 3) after the end date is shown in red on the dashboard                                                                                          |
| FR-09 | Insert-only audit log of every state-changing action, with filters and CSV export                                                                                                                                         |
| FR-10 | Role-aware dashboard KPIs: active, onboarding and offboarding employees, pending, overdue and failed tasks, orphaned accesses                                                                                             |

Employee status is computed by the domain, never set from the UI: `ONBOARDING → ACTIVE` when every GRANT task is done, `OFFBOARDING → OFFBOARDED` when every REVOKE task is done.

## Screenshots

| Admin dashboard with orphaned access alert                    | IT task queue                                     |
| ------------------------------------------------------------- | ------------------------------------------------- |
| ![Dashboard](docs/screenshots/02-dashboard-admin.png)         | ![Task queue](docs/screenshots/08-task-queue.png) |
| **New employee: 5 grant tasks, GitHub automated**             | **Audit log with CSV export**                     |
| ![Employee created](docs/screenshots/07-employee-created.png) | ![Audit log](docs/screenshots/12-admin-audit.png) |

All screenshots: [`docs/screenshots/`](docs/screenshots/).

## Tech stack

Next.js 16 (App Router) + TypeScript (strict) · Tailwind CSS 4 · SQLite via Prisma 6 · bcryptjs + iron-session ·
Octokit (`@octokit/rest`) · Zod · Vitest (V8 coverage) · Playwright + @axe-core/playwright · ESLint (jsx-a11y) + Prettier ·
GitHub Actions · Docker + Docker Compose. Deliverables are generated with `docx`, `pptxgenjs` and `@mermaid-js/mermaid-cli`.

## Architecture

A layered architecture inspired by **Boundary–Control–Entity**:

```
src/
  app/          BOUNDARY  pages, layouts, server actions, CSV route handler
  components/   BOUNDARY  reusable UI (sidebar, status badges, forms)
  domain/       CONTROL + ENTITY  pure business logic, no Next.js/Prisma/Octokit imports
    employees/ tasks/ alerts/ rbac/ audit/ catalog/ settings/ auth/ dashboard/ access/
  infra/        db/ (Prisma repositories, queries)  github/ (real + mock connector)  session/
  lib/          validation (Zod), dates, errors
```

The domain receives repositories and the `AccessConnector { grant(username), revoke(username) }` through interfaces
(dependency injection), so it is tested with in-memory fakes and the mock connector. RBAC is enforced on the server in
every page, server action and route handler; the sidebar only hides what the role cannot use.

![Component diagram](docs/architecture/component-diagram.png)

Diagrams (Mermaid sources + PNG) in [`docs/architecture/`](docs/architecture/): component, ER, onboarding and
offboarding processes, onboarding sequence, deployment, the AI pipeline, the WBS and the planned schedule (Gantt).
Regenerate them with `npm run diagrams`.

### Design decision: one repository only

There is a single GitHub repository — this one. `GITHUB_DEMO_REPO` points to it, so in real mode the onboarded
teammate receives **access to this repository** and loses it when offboarded. The pitch demo runs in mock mode (team
decision: no dependency on a token or the network). Trade-off: in a real company the
target would be the company's own repositories (and other systems such as Google Workspace or Slack); the connector
interface allows adding those without touching the domain.

Access level: the connector requests the lowest level (`pull`, read-only). GitHub only applies the requested level
on **organisation-owned** repositories; collaborators of a repository owned by a personal account (this one) always
get write access. The task note records the level GitHub actually reports.

## Setup (Windows PowerShell)

Requirements: Node.js 22 LTS and npm (Git for cloning). Every command below works in PowerShell.

```powershell
git clone https://github.com/rodrigoyr2005/UAX-OnBoard.git
cd UAX-OnBoard
npm install
Copy-Item .env.example .env
npm run setup        # creates prisma/dev.db, applies migrations and loads the demo data
npm run dev          # http://localhost:3000
```

For a demo or a presentation, run the production build instead of the development server: it answers faster and
shows no development overlay.

```powershell
npm run build
npm start            # http://localhost:3000
```

Edit `.env` and set `SESSION_SECRET` to a random string of at least 32 characters. To generate one in PowerShell:

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })
```

`npm run setup` can be run again at any time to reset the demo data (it deletes the local SQLite file only).

### Demo accounts

| Role           | Email                 | Password    |
| -------------- | --------------------- | ----------- |
| HR             | `hr@onboard.local`    | `Demo1234!` |
| IT             | `it@onboard.local`    | `Demo1234!` |
| Security admin | `admin@onboard.local` | `Demo1234!` |

The seed contains 12 employees in all four statuses, including **Sofía Herrera, offboarded 5 days ago with a pending
VPN revoke**, so the orphaned access alert is visible immediately on the admin dashboard.

### Environment variables

| Variable           | Default         | Description                                                                            |
| ------------------ | --------------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`     | `file:./dev.db` | SQLite file, relative to `prisma/`                                                     |
| `SESSION_SECRET`   | —               | ≥ 32 characters; signs and encrypts the session cookie                                 |
| `COOKIE_SECURE`    | `false`         | Set `true` when served over HTTPS                                                      |
| `GITHUB_MODE`      | `mock`          | `mock` (no API calls) or `real`                                                        |
| `GITHUB_TOKEN`     | empty           | Fine-grained token with **Administration: Read and write** on the demo repository only |
| `GITHUB_OWNER`     | `rodrigoyr2005` | Owner of the demo repository                                                           |
| `GITHUB_DEMO_REPO` | `UAX-OnBoard`   | Demo repository (this repository)                                                      |

Without a complete GitHub configuration the app always runs in mock mode; a banner in the UI says so. In mock mode,
GitHub usernames containing `fail` simulate an API error to demonstrate failure handling and retry (NFR-03).

### Enabling real GitHub mode (optional)

1. On GitHub: **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Resource owner: `rodrigoyr2005`; Repository access: **Only select repositories → UAX-OnBoard**.
3. Repository permissions: **Administration → Read and write** (Metadata read-only is added automatically). Short expiry (e.g. 7 days).
4. In `.env`: `GITHUB_MODE="real"` and `GITHUB_TOKEN="<the token>"`. Never commit `.env`.
5. Restart `npm run dev`. _Settings_ (admin) shows "Real (GitHub REST API)".
6. Onboard a Developer with a **teammate's** GitHub username: they receive an invitation to the repository.
   Offboarding removes them (or cancels the pending invitation).
7. Use an account that is **not** the repository owner and **not** already a collaborator: for an existing
   collaborator the grant only reports "already has access" and the revocation would remove them from the repository.
8. If the username was mistyped, the GitHub task fails with a readable error: HR opens the employee page, uses
   **Change GitHub username** and saves; the task is retried automatically.

## Scripts

| Command                                                 | What it does                                                                                                 |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                                           | Development server on port 3000                                                                              |
| `npm run setup`                                         | Generate Prisma client, recreate the SQLite database, migrate and seed                                       |
| `npm run build` / `npm start`                           | Production build / server                                                                                    |
| `npm run lint` · `npm run typecheck` · `npm run format` | ESLint (incl. jsx-a11y) · TypeScript · Prettier                                                              |
| `npm test`                                              | Unit + integration tests (Vitest)                                                                            |
| `npm run test:coverage`                                 | Same, with coverage (fails under 80 % lines on `src/domain`)                                                 |
| `npm run test:e2e`                                      | Playwright E2E + axe in mock mode (run `npm run build` first; first time: `npx playwright install chromium`) |
| `npm run test:report`                                   | Collects the reports into `docs/test-results/` and writes `summary.md`                                       |
| `npm run screenshots`                                   | Captures every main page into `docs/screenshots/`                                                            |
| `npm run demo:video`                                    | Records the backup demo video to `deliverables/demo-backup.webm`                                             |
| `npm run diagrams`                                      | Renders `docs/architecture/*.mmd` to PNG                                                                     |
| `npm run seed:perf` · `npm run perf:check`              | Performance data (200 employees) · NFR-02 check on the production build (run `npm run build` first)          |
| `npm run ci:status`                                     | Saves the latest CI run on `main` for the documents (needs the GitHub CLI logged in)                         |
| `npm run build:docx` · `npm run build:pptx`             | Regenerates the Word documentation and the pitch deck                                                        |

## Docker (one command)

```powershell
Copy-Item .env.example .env   # set SESSION_SECRET
docker compose up --build
```

Open http://localhost:3000. The SQLite database lives in the `onboard-data` volume; migrations are applied on every
start and the demo data is seeded on the first start only. Reset: `docker compose down -v`.

## Tests and quality

- **Unit** (`tests/unit`): task generation, status transitions, orphan detection, RBAC, audit events and CSV, GitHub connector and error mapping, services with in-memory repositories.
- **Integration** (`tests/integration`): onboarding/offboarding services on a real SQLite test database with the mock connector; database-level immutability of the audit log.
- **E2E** (`tests/e2e`, Playwright, mock mode): login and navigation per role, onboarding with GitHub automation, IT queue, offboarding, orphan alert, audit + CSV, server-side access control on every protected route for every role, session cookie flags and security headers (NFR-01), axe accessibility checks.
- **Performance** (NFR-02, `npm run perf:check`): 200 employees and ~1,400 tasks on the production build; p95 of the dashboard, employee list and task queue well under 500 ms (see the summary).

Every test suite is named after its requirement ID. Latest results: [`docs/test-results/summary.md`](docs/test-results/summary.md).
Requirement → code → tests: [`docs/traceability.md`](docs/traceability.md).

CI (`.github/workflows/ci.yml`) runs on every push and pull request to `main`: install → lint + type-check → migrate + seed a
fresh SQLite → Vitest with coverage → `next build` → Playwright E2E → reports uploaded as artifacts.

[![CI](https://github.com/rodrigoyr2005/UAX-OnBoard/actions/workflows/ci.yml/badge.svg)](https://github.com/rodrigoyr2005/UAX-OnBoard/actions/workflows/ci.yml)

## Security notes

bcrypt (cost 12) password hashes · encrypted, signed, httpOnly, SameSite=Lax session cookie · server-side RBAC on every
page, action and route · Zod validation at the boundary · secrets only in environment variables · GitHub token never
logged or shown · audit log insert-only at the database level (SQLite triggers) · CSV export protected against formula
injection.

## Roadmap

1. Connectors for Google Workspace, Microsoft 365 and Slack · 2. E-mail/Slack notifications · 3. HR system import ·
2. Multi-tenant SaaS (PostgreSQL) · 5. Periodic access reviews.

## License and authorship

Academic project for the course _Planning and Management of IT Projects_ (UAX, 2026/27). Built by the team with the AI
coding agent Claude Code; see [`docs/ai-log.md`](docs/ai-log.md).
