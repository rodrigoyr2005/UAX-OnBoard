**GitHub repository:** [https://github.com/rodrigoyr2005/UAX-OnBoard](https://github.com/rodrigoyr2005/UAX-OnBoard)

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
| Final pitch        | Monday 21 December 2026 (10 minutes, demo shown with screenshots)                                            |

The assignment asks teams to conceive, plan, architect, develop, test and present an MVP that solves a real-world
problem, **using AI agents in the design, development and testing** and documenting that usage. Accordingly, this
repository was built with **Claude Code** (an AI coding agent) guided by a written specification
([`CLAUDE.md`](CLAUDE.md)), with automated tests and a CI pipeline as quality gates and human review by the team.
Every AI-assisted step is recorded in [`docs/ai-log.md`](docs/ai-log.md).

The course evaluation covers innovation, planning, architecture, functionality, documentation and presentation.

## Where to find each course requirement

This section maps every item the assignment asks for to its location in this repository (or in the submitted zip,
which is a copy of it). For a plain-language walkthrough of what every part does, read the
[project guide](docs/project-guide.md). To run the application, install Node.js and double-click `start-demo.cmd` — see
[Quick start](#quick-start-one-double-click).

### Deliverables

| Required deliverable (assignment) | Where                                                                                                                                                                                           |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Documentation package             | [`deliverables/OnBoard_Documentation.docx`](deliverables/OnBoard_Documentation.docx) — the eight required documents in one Word file                                                            |
| Source code                       | [`src/`](src/) (application), [`prisma/`](prisma/) (data model, migrations, seed), [`tests/`](tests/), [`scripts/`](scripts/), [`.github/workflows/ci.yml`](.github/workflows/ci.yml)           |
| Architecture diagrams             | [`docs/architecture/`](docs/architecture/) — PNG images and their Mermaid sources (`.mmd`); also embedded in the Word file, sections 3–5                                                        |
| Slides                            | [`deliverables/OnBoard_Pitch.pptx`](deliverables/OnBoard_Pitch.pptx) — 16 slides with speaker notes; spoken script in [`deliverables/pitch-script.md`](deliverables/pitch-script.md)            |
| MVP                               | this repository: run it with [Setup](#setup-windows-powershell) or [Docker](#docker-one-command); a recorded walkthrough is in [`deliverables/demo-backup.webm`](deliverables/demo-backup.webm) |

### Required documentation (inside the Word file)

| Required document                          | Word section                       | Supporting files in the repository                                                                                                                                    |
| ------------------------------------------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Business Case                              | 1. Business Case                   | —                                                                                                                                                                     |
| Requirements Specification                 | 2. Requirements Specification      | [`docs/traceability.md`](docs/traceability.md) (requirement → code → tests → result)                                                                                  |
| Project Plan                               | 3. Project Plan                    | `docs/architecture/wbs.png`, `docs/architecture/schedule-gantt.png`, git history                                                                                      |
| Logical Architecture Document              | 4. Logical Architecture Document   | `component-diagram`, `onboarding-process`, `offboarding-process`, `sequence-onboarding`, `er-diagram` (in `docs/architecture/`)                                       |
| Physical Architecture Document             | 5. Physical Architecture Document  | `docs/architecture/deployment-diagram.png`, [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml)                                                    |
| Testing Report                             | 6. Testing Report                  | [`docs/test-results/summary.md`](docs/test-results/summary.md), Playwright HTML report, coverage and axe results in [`docs/test-results/`](docs/test-results/)        |
| User Guide                                 | 7. User Guide                      | [`docs/screenshots/`](docs/screenshots/), this README                                                                                                                 |
| Use of AI tools and benefits / added value | 8. Use of AI Tools and Added Value | [`docs/ai-log.md`](docs/ai-log.md) (one entry per milestone), [`CLAUDE.md`](CLAUDE.md) (the specification given to the AI agent), `docs/architecture/ai-pipeline.png` |

Appendices A–D of the Word file contain the repository structure, the full traceability matrix, the environment
variables and the complete AI log.

### Required pitch content (inside the slides)

| Required pitch item               | Slide(s)                                             |
| --------------------------------- | ---------------------------------------------------- |
| Problem and solution              | 2 The problem · 3 Our solution · 4 Users & MVP scope |
| Project planning approach         | 5 Project planning                                   |
| Logical architecture              | 6 Logical architecture                               |
| Physical architecture             | 7 Physical architecture                              |
| Product demonstration             | 8–11 Demo 1/4 … 4/4 (screenshots of the real app)    |
| AI pipeline used                  | 12 AI pipeline · 13 Testing & quality                |
| Lessons learned                   | 14 Lessons learned                                   |
| Future roadmap and business value | 15 Roadmap & business value                          |

### Evaluation criteria → evidence

| Criterion     | Evidence                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Innovation    | Orphaned-access alerts and real GitHub access automation for SMEs (Word 1.5, slide 3)                                    |
| Planning      | WBS, schedule, RACI, risk register and planned vs actual (Word 3, slide 5)                                               |
| Architecture  | Layered BCE design, diagrams and logical → physical mapping (Word 4–5, slides 6–7, `docs/architecture/`)                 |
| Functionality | 10 functional requirements implemented and tested; see [`docs/traceability.md`](docs/traceability.md) and the demo video |
| Documentation | The Word file, this README, [`docs/`](docs/)                                                                             |
| Presentation  | The slides with speaker notes and [`deliverables/pitch-script.md`](deliverables/pitch-script.md) (timed to 10 minutes)   |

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

### Quick start: one double-click

1. Install **Node.js 20 or newer** (the LTS version from [nodejs.org](https://nodejs.org), default options).
2. Download the project and **extract the whole zip** (right-click → _Extract All_); do not run it from inside the zip.
3. Double-click **`start-demo.cmd`** in the extracted folder. If Windows shows "Windows protected your PC", choose
   _More info_ → _Run anyway_ (the file comes from the internet and is not signed).

The launcher only needs Node.js: `start-demo.cmd` runs [`scripts/start-demo.mjs`](scripts/start-demo.mjs) (no
PowerShell, so execution policies do not block it). It installs the dependencies and builds the application on the first
run (a few minutes), creates `.env` with a random session secret (GitHub in mock mode), resets the demo data, starts
the application and opens http://localhost:3000. Log in with a [demo account](#demo-accounts). Close the window to
stop it; double-click it again to restart with fresh demo data (the orphaned access case is re-dated to today). On
macOS or Linux, run `node scripts/start-demo.mjs` instead. If a managed computer blocks `.cmd` files altogether, use
the step-by-step commands below.

### Step by step

Requirements: Node.js 22 LTS and npm (Git for cloning). Every command below works in PowerShell.

```powershell
git clone https://github.com/rodrigoyr2005/UAX-OnBoard.git   # or unzip the submitted zip
cd UAX-OnBoard                                                # (the folder is called OnBoard in the zip)
npm install
Copy-Item .env.example .env
```

Set `SESSION_SECRET` in `.env` to a random string of at least 32 characters. This PowerShell line generates one and
writes it into `.env`:

```powershell
$s = -join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ }); (Get-Content .env) -replace '^SESSION_SECRET=.*', "SESSION_SECRET=`"$s`"" | Set-Content .env
```

Then create the database with the demo data and start the application:

```powershell
npm run setup        # creates prisma/dev.db, applies migrations and loads the demo data
npm run build
npm start            # http://localhost:3000  (stop with Ctrl+C)
```

`npm run dev` starts the development server instead (slower, with hot reload). If port 3000 is busy:
`$env:PORT=3001; npm start`. GitHub runs in **mock mode** by default, so no token is needed.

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
