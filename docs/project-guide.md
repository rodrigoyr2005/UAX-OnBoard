# OnBoard — Project guide

What OnBoard is, how it works and what each part does. Written for the team (and anyone reviewing the project) as a
plain-language companion to the [README](../README.md) and the Word documentation.

## Contents

1. [What OnBoard is](#1-what-onboard-is)
2. [Running and trying it](#2-running-and-trying-it)
3. [The three roles](#3-the-three-roles)
4. [The employee lifecycle](#4-the-employee-lifecycle)
5. [Every page](#5-every-page)
6. [GitHub integration (mock and real mode)](#6-github-integration-fr-07)
7. [Orphaned access alerts](#7-orphaned-access-alerts-fr-08)
8. [Audit log](#8-audit-log-fr-09-nfr-07)
9. [Security](#9-security-nfr-01)
10. [How it is built (architecture)](#10-how-it-is-built-architecture)
11. [Folder and file map](#11-folder-and-file-map)
12. [Database](#12-database)
13. [Automated tests](#13-automated-tests)
14. [CI and Docker](#14-ci-github-actions-and-docker)
15. [Deliverables](#15-deliverables)
16. [Likely pitch questions](#16-likely-pitch-questions)
17. [Glossary](#17-glossary)

---

## 1. What OnBoard is

**In one sentence:** OnBoard makes sure every employee gets the right access on day one and loses all of it on their
last day, with alerts when something is forgotten and an audit trail to prove it.

**In one minute:**

- When someone joins a company they need access to many systems (email, VPN, Slack, Jira, GitHub…). This is usually
  coordinated by email or spreadsheets and takes days.
- When someone leaves, some accesses are forgotten. An account that stays open is an **orphaned access**: a security
  risk, because the former employee — or someone using their credentials — can still get in.
- Small and medium-sized companies (20–500 employees) have no identity team and cannot afford the large platforms.
- OnBoard solves this with:
  - **Role templates:** a "Developer" needs Email, VPN, Slack, Jira and GitHub. Registering a Developer creates the
    five access tasks automatically.
  - **A task queue for IT:** each access is marked as done.
  - **Offboarding:** one revoke task is created for every access that was granted.
  - **A red alert** when a revocation is still open a configurable number of days after the employee left.
  - **GitHub automation:** repository access is granted and removed without anyone doing it by hand.
  - **An audit log** of everything, exportable as CSV for audits (e.g. ISO/IEC 27001).

It is an MVP: it really works, but only GitHub is automated. The other systems are manual tasks that IT marks as done.

## 2. Running and trying it

Requirement: **Node.js 20 or newer** (the LTS version from nodejs.org).

**Easiest (Windows):** extract the whole zip first, then double-click `start-demo.cmd` in the extracted folder (if
SmartScreen warns, choose _More info_ → _Run anyway_). It installs the dependencies, creates
`.env`, loads the demo data, builds, starts the app and opens http://localhost:3000. The first run takes a few
minutes. Close the window to stop it; every start resets the demo data.

**Manual (PowerShell, inside the folder):**

```powershell
npm install
Copy-Item .env.example .env
npm run setup        # creates the database with the demo data
npm run build        # builds the application
npm start            # http://localhost:3000
```

**Docker:** `docker compose up --build`.

**Demo accounts** (password `Demo1234!` for all): `hr@onboard.local` (HR), `it@onboard.local` (IT),
`admin@onboard.local` (security admin). The login page has HR, IT and Admin buttons that fill in the account with one
click.

**Demo script (the same steps as the pitch, where they are shown with screenshots on slides 7–10):**

1. **HR:** Employees → Register employee → "Ana García", template Developer, start date today, GitHub username
   `ana-garcia-dev` → _Register and generate tasks_. Five tasks appear; the GitHub one is already _Done_ (automated).
2. **IT:** Task queue → _Done_ on Ana's Email, VPN, Slack and Jira tasks. Ana becomes _Active_ by herself.
3. **HR:** Employees → Ana García → Offboard (end date today) → _Start offboarding_. Five revoke tasks are created;
   the GitHub one runs automatically.
4. **Admin:** the dashboard shows the red alert for Sofía Herrera (she left five days ago and her VPN access is still
   open). Audit log → _Export CSV_.

Tip: a GitHub username containing `fail` makes the GitHub task fail on purpose, to show the error, the _Retry_ button
or the _Change GitHub username_ form.

**If you run the application live** (for example after the Q&A), start it with `start-demo.cmd` (or `npm run setup`)
that same day, so that Sofía's dates are right (her end date is computed as "today minus five days").

## 3. The three roles

Each user has exactly one role. The sidebar only shows what that role can use, and the server checks the permission on
every page and every action (typing the URL by hand does not get you in).

| Role               | Can do                                                                                                                                                    |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **HR**             | Register joiners (which generates the tasks), offboard leavers (which generates the revocations), see employees and their progress, fix a GitHub username |
| **IT**             | See and filter the task queue, mark tasks _Done_ or _Failed_ (with a note), retry failed GitHub tasks. No access to the employee pages or administration  |
| **SECURITY_ADMIN** | Everything above, plus the systems catalog, role templates, settings (orphan threshold), audit log with CSV export and orphaned access alerts             |

Code: `src/domain/rbac/permissions.ts` (what each role can do) and `src/infra/session/session.ts`
(`requirePermission`, called at the start of every page and action).

## 4. The employee lifecycle

Employee statuses are computed by the domain logic, never set by hand:

```
ONBOARDING  --(all GRANT tasks Done)-------->  ACTIVE
ACTIVE      --(HR starts offboarding)------->  OFFBOARDING
OFFBOARDING --(all REVOKE tasks Done)------->  OFFBOARDED
```

Access tasks (`AccessTask`): type **GRANT** or **REVOKE**; status **PENDING**, **DONE** or **FAILED**. Each task is
"one system for one employee" (e.g. Ana's VPN).

**Registering a joiner (FR-04):**

1. HR fills in the form (name, email, department, template, start date, optional GitHub username).
2. The employee is created as ONBOARDING.
3. One GRANT task is created per system in the template, due on the start date.
4. Tasks of automated systems (GitHub) run immediately through the connector: success → _Done_; failure → _Failed_
   with the error message, and they can be retried.
5. Everything is written to the audit log.

**Offboarding (FR-06):**

1. HR sets the end date.
2. The employee becomes OFFBOARDING.
3. One REVOKE task is created for every system whose GRANT task is _Done_ (only what was really granted is revoked).
4. GRANT tasks that were never completed are cancelled.
5. Automated REVOKE tasks (GitHub) run immediately.

Code:

- `src/domain/tasks/generation.ts` — creates GRANT and REVOKE tasks
- `src/domain/employees/status.ts` — status rules
- `src/domain/employees/lifecycle-service.ts` — onboarding, offboarding, GitHub username correction
- `src/domain/tasks/task-service.ts` — mark _Done_ / _Failed_, retry
- `src/domain/tasks/rules.ts` — open, overdue and retryable tasks

## 5. Every page

| Page               | Requirement  | What it shows                                                                                                                                                                            |
| ------------------ | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`           | FR-01        | Value proposition on the left; form and demo-account buttons on the right                                                                                                                |
| `/dashboard`       | FR-10, FR-08 | Greeting with open tasks and orphan count; red orphaned access alert (admin); role-aware KPI cards linking to filtered lists; employees by status; shortcuts                             |
| `/employees`       | FR-04, FR-06 | Employee list with search, status filter, avatar, status and progress bar (accesses granted or revoked)                                                                                  |
| `/employees/new`   | FR-04        | Registration form; the template list shows how many systems each template includes                                                                                                       |
| `/employees/[id]`  | FR-04, FR-06 | Status, dates, GitHub username, GRANT and REVOKE task tables with progress, offboarding form                                                                                             |
| `/tasks`           | FR-05, FR-07 | IT queue with filters (open, overdue, all statuses; type; system; employee); _Done_, _Failed_ (note required) and _Retry_ (automated tasks only); _Overdue_ and _Orphaned access_ badges |
| `/admin/systems`   | FR-02        | Systems catalog (Email, VPN, Slack, Jira, CRM, GitHub…), each `MANUAL` or `AUTOMATED_GITHUB`; create, edit and deactivate (never delete, to keep history)                                |
| `/admin/templates` | FR-03        | Role templates (Developer, Sales, Support, Intern…) and their systems                                                                                                                    |
| `/admin/audit`     | FR-09        | Audit log with filters (action, entity, actor, dates) and _Export CSV_                                                                                                                   |
| `/admin/settings`  | FR-08        | Orphan threshold in days (default 3) and GitHub integration status                                                                                                                       |

## 6. GitHub integration (FR-07)

What it does:

- **GRANT:** invites the employee's GitHub username as a collaborator of the demo repository (this repository).
- **REVOKE:** cancels the invitation if it was not accepted yet, and removes the collaborator. If they were already
  gone it counts as success (**idempotent**: repeating it changes nothing and raises no error).
- If GitHub fails (unknown user, bad token, rate limit…), the task becomes _Failed_ with a readable message and the
  workflow is **not blocked** (NFR-03). It can be retried.

Two modes, selected by `GITHUB_MODE` in `.env`:

- **`mock`** (default, used in the demo): simulates GitHub. Everything succeeds unless the username contains `fail`.
  No token or network needed; the top bar shows "mock mode".
- **`real`**: calls the GitHub REST API. Needs a fine-grained token (`GITHUB_TOKEN`) with _Administration: Read and
  write_ on the repository. It is implemented and covered by tests that fake GitHub's responses, but it has not been
  tried against github.com; the team decided to run the demo in mock mode.

Why the design matters: the rest of the application only knows an **interface** called `AccessConnector` with two
functions, `grant(username)` and `revoke(username)`. There are two implementations (real and mock), chosen by the
environment variable. Adding Google Workspace or Slack tomorrow means writing another connector, without touching the
business logic.

Code:

- `src/domain/access/connector.ts` — the `AccessConnector` interface
- `src/infra/github/github-connector.ts` — the real connector
- `src/infra/github/mock-connector.ts` — the mock connector
- `src/infra/github/errors.ts` — maps GitHub errors to readable messages
- `src/infra/github/index.ts` — chooses real or mock

## 7. Orphaned access alerts (FR-08)

Rule: a REVOKE task still _Pending_ or _Failed_ more than **N** days after the employee's end date is an orphaned
access. N is set in Settings (default 3).

In the demo data, Sofía Herrera left five days ago and her VPN access has not been revoked: 5 > 3, so the red alert
appears as soon as the admin logs in.

Code: `src/domain/alerts/orphans.ts` (a short function, easy to explain).

## 8. Audit log (FR-09, NFR-07)

Every state-changing action is recorded: timestamp, actor (or _System_ for automation), action, entity and details.
Examples: `LOGIN_SUCCEEDED`, `EMPLOYEE_CREATED`, `TASK_COMPLETED`, `TASK_AUTOMATION_SUCCEEDED`, `OFFBOARDING_STARTED`.

It cannot be edited or deleted:

- The application has no function that modifies it.
- Database triggers reject any `UPDATE` or `DELETE` on the table (an integration test checks this).

CSV export: _Export CSV_ on the audit log page (it respects the filters).

Code: `src/domain/audit/` (`events.ts`, `record.ts`, `csv.ts`, `export-service.ts`).

## 9. Security (NFR-01)

- Passwords are stored with bcrypt (cost 12), never in plain text.
- The session is an encrypted, signed cookie (iron-session): httpOnly (scripts cannot read it), SameSite=Lax, valid
  for 8 hours.
- Permissions are checked on the server on **every** page and action (tests try every page with every role).
- Secrets (session key, GitHub token) only live in `.env`, which is never committed.
- Every form is validated with Zod on the server.
- Browser security headers (no framing, no MIME sniffing, strict referrer policy…).
- Known MVP limitations (say them if asked): no login rate limiting, no MFA, no SSO.

## 10. How it is built (architecture)

**Technologies:** Next.js + React + TypeScript (web and server together), Tailwind CSS (styles), SQLite + Prisma
(database), iron-session + bcryptjs (sessions and passwords), Octokit (GitHub API client), Zod (validation), Vitest,
Playwright and axe-core (tests), GitHub Actions (CI) and Docker.

**Layered architecture inspired by BCE (Boundary – Control – Entity):**

- **Boundary** — `src/app/` and `src/components/`: pages, forms, buttons. They only validate input and check
  permissions; they do not make business decisions.
- **Control + Entity** — `src/domain/`: the business logic — which tasks are created, when the status changes, what an
  orphan is, what each role may do, what is audited. Plain TypeScript with no knowledge of the web, the database or
  GitHub, which makes it easy to test (100 % line coverage).
- **Infrastructure** — `src/infra/`: database (Prisma), GitHub connector, session.

The domain receives the database and the connector "from outside" (**dependency injection**) through interfaces in
`src/domain/ports.ts`. Tests pass an in-memory store and the mock connector; production passes the real ones.

## 11. Folder and file map

| Path                                        | What it is                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| `CLAUDE.md`                                 | The full specification given to the AI agent                                       |
| `README.md`                                 | Project overview, setup and where to find every course requirement                 |
| `start-demo.cmd` / `scripts/start-demo.mjs` | One-click launcher (the `.cmd` checks Node.js and runs the Node script)            |
| `.env.example`                              | Configuration template (copy to `.env`)                                            |
| `package.json`                              | Dependencies and commands (`npm run …`)                                            |
| `src/app/`                                  | Pages (one folder per URL) and server actions                                      |
| `src/components/`                           | Reusable UI pieces (sidebar, status badges, icons, avatars…)                       |
| `src/domain/`                               | Business logic (see section 10)                                                    |
| `src/infra/`                                | Database, GitHub, session                                                          |
| `src/lib/`                                  | Validation schemas (Zod), dates, errors                                            |
| `prisma/schema.prisma`                      | Table definitions                                                                  |
| `prisma/migrations/`                        | Table creation, indexes and the triggers that make the audit log immutable         |
| `prisma/seed.ts`                            | Demo data (users, systems, templates, 12 employees, Sofía's orphan case)           |
| `prisma/seed-perf.ts`                       | Large data set for the performance check                                           |
| `tests/unit/`                               | Logic tests (fast, no database)                                                    |
| `tests/integration/`                        | Tests with a real SQLite database                                                  |
| `tests/e2e/`                                | Browser tests that use the app like a person, including accessibility              |
| `scripts/`                                  | Database reset, test report, performance check                                     |
| `scripts/deliverables/`                     | Generators of the Word document (`build-docx.ts`) and the slides (`build-pptx.ts`) |
| `docs/architecture/`                        | Diagrams (PNG + Mermaid `.mmd` sources)                                            |
| `docs/screenshots/`                         | Screenshots of every page                                                          |
| `docs/test-results/`                        | Test reports (`summary.md` is the overview)                                        |
| `docs/traceability.md`                      | Requirement → code → tests → result                                                |
| `docs/ai-log.md`                            | AI usage log (required by the course)                                              |
| `deliverables/`                             | Word document, slides, pitch script and demo video                                 |
| `.github/workflows/ci.yml`                  | The CI pipeline                                                                    |

## 12. Database

SQLite: a single file (`prisma/dev.db`), zero installation, ideal for an MVP. Production would move to PostgreSQL by
changing the Prisma provider.

| Table          | Content                                                                               |
| -------------- | ------------------------------------------------------------------------------------- |
| `User`         | People who log in (email, password hash, role)                                        |
| `System`       | Catalog systems (Email, VPN, GitHub…)                                                 |
| `RoleTemplate` | Role templates, related to `System` (many-to-many)                                    |
| `Employee`     | Managed employees (name, email, status, dates, GitHub username)                       |
| `AccessTask`   | Access tasks (employee + system + GRANT/REVOKE + status + dates + notes + last error) |
| `AuditLog`     | Audit log (insert-only)                                                               |
| `Setting`      | Settings (`orphanThresholdDays` = 3)                                                  |

Indexes cover the frequent queries (tasks by status/type/due date, by employee; audit by timestamp). With 200
employees and about 1,500 tasks, the slowest page answers in 122 ms at the 95th percentile (target: under 500 ms).

## 13. Automated tests

129 tests, all passing:

- **92 unit tests** — business logic, permissions, GitHub error mapping…
- **6 integration tests** — complete onboarding and offboarding with a real database
- **31 end-to-end tests** with a browser — login per role, onboarding, IT queue, offboarding, orphan alert, audit and
  CSV, security, and accessibility with axe (0 serious or critical violations)

Domain line coverage: 100 % (the required minimum is 80 %).

Every suite is named after the requirement it verifies (e.g. `FR-04 onboarding generates grant tasks`), so each
requirement can be traced to its tests.

```powershell
npm test             # unit + integration
npm run test:e2e     # browser tests (run npm run build first)
```

## 14. CI (GitHub Actions) and Docker

**CI:** on every push and pull request, GitHub runs: install → lint and format check → type-check → create the database
→ tests with coverage → build → browser tests → upload the reports. If anything fails it shows red and is not merged
into `main`. File: `.github/workflows/ci.yml`.

**Docker:** `docker compose up --build` runs the app in a container, with the database kept in a volume.

## 15. Deliverables

| Deliverable                               | Location                                  |
| ----------------------------------------- | ----------------------------------------- |
| Documentation (Word, the eight documents) | `deliverables/OnBoard_Documentation.docx` |
| Slides (15, with speaker notes)           | `deliverables/OnBoard_Pitch.pptx`         |
| Pitch and demo script                     | `deliverables/pitch-script.md`            |
| Backup demo video                         | `deliverables/demo-backup.webm`           |
| Diagrams                                  | `docs/architecture/`                      |
| Screenshots                               | `docs/screenshots/`                       |
| Test reports                              | `docs/test-results/`                      |
| Traceability                              | `docs/traceability.md`                    |
| AI usage log                              | `docs/ai-log.md`                          |
| The product (source code)                 | the whole repository                      |

The README maps each item the assignment asks for to its file, Word section and slide.

## 16. Likely pitch questions

**Why is only GitHub automated?**
It has a free, well-documented API and shows the full pattern (grant, revoke, errors, retry). Other systems are manual
tasks; a new connector implements the same interface.

**Why is the demo in mock mode?**
So that a ten-minute pitch does not depend on a token or the network. Real mode is the same code, selected with one
variable.

**What happens if GitHub does not respond?**
The task becomes _Failed_ with a clear message, the rest of the process continues and IT can retry. If it is a
revocation and the days pass, the orphaned access alert fires.

**What if HR mistypes the GitHub username?**
The task fails; HR corrects the username on the employee page and the task is retried. Once access is granted the
username is locked, so the revocation always targets the same account.

**How do you know the AI-generated code is correct?**
129 automated tests linked to the requirements, 100 % domain line coverage, CI on every change and human review. The
AI log lists the mistakes the AI made and how they were caught.

**Can the audit log be tampered with?**
Not from the application, and database triggers reject changes. A test checks it.

**Why SQLite?**
Zero installation for an MVP. With Prisma, moving to PostgreSQL means changing the provider.

**What about personal data (GDPR)?**
Only what the process needs is stored: name, work email, department, optional GitHub username, dates.

**Business model?**
SaaS subscription per active employee per month. Roadmap: connectors for Google Workspace / Microsoft 365 / Slack,
notifications, HR system import, multi-tenant SaaS and periodic access reviews.

## 17. Glossary

| Term            | Meaning                                                       |
| --------------- | ------------------------------------------------------------- |
| Onboarding      | The process of a joiner getting access                        |
| Offboarding     | The process of a leaver losing access                         |
| GRANT / REVOKE  | Give access / remove access                                   |
| Orphaned access | Access that should have been removed and is still open        |
| RBAC            | Role-based access control                                     |
| KPI             | Key performance indicator (the numbers on the dashboard)      |
| MVP             | Minimum viable product                                        |
| Mock            | Simulation (of GitHub, in our case)                           |
| Connector       | Component that talks to an external system                    |
| Idempotent      | Repeating it does not change the result or raise an error     |
| CI              | Continuous integration: automated checks on every change      |
| E2E             | End-to-end test with a real browser                           |
| Coverage        | Percentage of code executed by the tests                      |
| BCE             | Boundary–Control–Entity: separating interface, logic and data |
| Traceability    | Following each requirement to its code and its tests          |
