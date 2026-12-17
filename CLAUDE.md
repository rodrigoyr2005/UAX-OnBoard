# CLAUDE.md — OnBoard: Access Lifecycle Manager

This file is the complete specification for this project. Read it fully before doing any work, and re-read the relevant section before each milestone. You will produce **everything** the course requires: the working MVP, the full documentation in one Word file, and the pitch presentation.

---

## 1. Context and rules

- This is the **Capstone Project (Checkpoint 3)** for the course *Planning and Management of IT Projects*, 4th year Computer Engineering, Universidad Alfonso X el Sabio (UAX), academic year 2026/27.
- **Team:** Rodrigo Yepes Rubio, Gabriel Hernanz, and a third member to be confirmed (use the placeholder `[Team member 3 — TBC]` everywhere a name is needed).
- **Schedule:** work starts **Thursday 17 December 2026**; the **final pitch (10 minutes) is Monday 21 December 2026**.
- The goal is a **functional MVP**, not a finished product. This is a course exercise: keep scope tight, favour a reliable demo, and do not gold-plate. If something is running long, tell the developer what to cut.
- The course explicitly requires using **AI coding agents** for design, development and testing, and **documenting that usage**. You (Claude Code) are the coding agent. Evaluation covers: innovation, planning, architecture, functionality, documentation and presentation.
- The developer is on **Windows**. Every command must work in **PowerShell**. Avoid bash-only syntax in npm scripts (use `cross-env`, `rimraf`, etc.).
- The developer is learning. After each milestone, write a short plain explanation (5–10 lines) of what you built and why, so the team can defend it in the pitch.
- **Language rule:**
  - **Talk to the developer in Spanish**: plans, questions, milestone reports, explanations.
  - **Everything delivered is in English**: code, comments, UI text, commit messages, README, docs, diagrams, test names, the Word document and the presentation.
- Do **not** use or set an `ANTHROPIC_API_KEY` environment variable. The application itself does **not** call any AI model.

---

## 2. Final deliverables (what must exist at the end)

| # | Deliverable | Location |
|---|---|---|
| 1 | Working MVP (source code, tests, CI) | this repository |
| 2 | **Documentation package** — one Word file with all 8 required documents | `deliverables/OnBoard_Documentation.docx` |
| 3 | **Pitch presentation** (10 minutes) with speaker notes | `deliverables/OnBoard_Pitch.pptx` |
| 4 | Architecture diagrams as PNG + Mermaid sources | `docs/architecture/` |
| 5 | Pitch script and demo script | `deliverables/pitch-script.md` |
| 6 | Backup demo video (recorded by Playwright) | `deliverables/demo-backup.webm` |
| 7 | Screenshots of every main page | `docs/screenshots/` |
| 8 | Test reports and coverage | `docs/test-results/` |
| 9 | AI usage log | `docs/ai-log.md` |

---

## 3. Business case (use this content in the documentation and the pitch)

### Problem
When employees join a company, getting all their accesses (email, VPN, chat, project tools, code repositories) takes days and is coordinated by email or spreadsheets. When employees leave, some accesses are **forgotten and never revoked**. These "orphaned" accounts are a well-known security risk: former employees, or attackers using their credentials, can still reach company systems. Small and medium-sized companies usually have no dedicated identity team and no affordable tool to control this.

### Target users
- **HR staff**: register joiners and leavers.
- **IT staff**: execute access grants and revocations.
- **Security / IT manager**: needs evidence that no orphaned access exists and an audit trail for compliance (e.g. ISO/IEC 27001 access control requirements).
- **Target organisation**: SMEs of roughly 20–500 employees without an identity governance platform.

### Alternatives analysis (describe as categories; do not name or quote prices of specific vendors)
| Alternative | Pros | Cons |
|---|---|---|
| A. Manual process (email, spreadsheets, checklists) | Free, flexible | Error-prone, no alerts, no audit trail, depends on individuals |
| B. HR software suites with onboarding modules | Good for HR paperwork | Weak tracking of IT access revocation; licence cost |
| C. Enterprise identity governance (IGA) platforms | Full automation and compliance | Expensive, complex, long implementation; oversized for SMEs |
| D. **OnBoard (proposed)** | Focused on the access lifecycle, orphaned-access alerts, audit trail, real automation for GitHub, low cost, quick to adopt | MVP automates only GitHub; other systems are tracked as manual tasks |

### Value proposition
"For SMEs without an identity team, OnBoard makes sure every employee gets the right access on day one and loses all of it on their last day — with alerts when something is forgotten and an audit trail to prove it."

### MVP scope
- **In:** login with roles, systems catalog, role templates, onboarding with generated grant tasks, IT task queue, offboarding with generated revoke tasks, status transitions, orphaned access alerts, dashboard, real GitHub repository access automation (with mock mode), audit log with CSV export.
- **Out (roadmap):** integrations with email/VPN/SSO providers, email/Slack notifications, HR system import, multi-company (multi-tenant) SaaS, mobile app.

### Success criteria (measurable)
1. All 10 functional requirements demonstrated working in the final demo.
2. CI pipeline green on `main`.
3. ≥ 80% line coverage on the domain layer.
4. 0 serious/critical accessibility violations on key pages (axe).
5. Pitch delivered within 10 minutes with a live demo.

### Business model and roadmap (for the pitch)
- SaaS subscription priced per active employee per month (no exact figures needed; present as a model).
- Roadmap: (1) connectors for Google Workspace / Microsoft 365 / Slack, (2) notifications, (3) HR system import, (4) multi-tenant SaaS, (5) periodic access reviews.

### Agentic tools used (describe in docs and pitch)
- **Claude (chat)**: ideation, business case, requirements, architecture decisions, this specification.
- **Claude Code** (this agent): implementation, tests, CI pipeline, diagrams, documentation and presentation generation, guided by this `CLAUDE.md`.
- **GitHub + GitHub Actions**: version control and automated CI.
- **Vitest, Playwright, axe-core**: automated testing and validation generated and run by the agent.

---

## 4. Users and roles

| Role | Can do |
|---|---|
| `HR` | Create employees, start onboarding, start offboarding, view employees and their progress |
| `IT` | View task queue, complete tasks, mark tasks as failed with notes, retry automated tasks |
| `SECURITY_ADMIN` | Everything above, plus manage systems catalog, role templates, settings, view audit log and alerts |

RBAC **must be enforced server-side** on every page, route handler and server action.

---

## 5. Requirements (IDs are fixed — use them everywhere: code, tests, docs, slides)

### Functional requirements
| ID | Priority | Requirement |
|---|---|---|
| FR-01 | Must | Users log in with email and password. Each user has exactly one role (HR, IT, SECURITY_ADMIN) that determines what they can see and do. |
| FR-02 | Must | SECURITY_ADMIN can create, edit and deactivate **systems** (e.g. Email, VPN, GitHub, Jira, CRM, Slack). Each system is `MANUAL` or `AUTOMATED_GITHUB`. |
| FR-03 | Must | SECURITY_ADMIN can create and edit **role templates** (e.g. Developer, Sales, Support, Intern) that define which systems a job role needs. |
| FR-04 | Must | HR can register a new employee (name, email, department, role template, start date, optional GitHub username). On creation, one `GRANT` task is generated per system in the template, due on the start date. |
| FR-05 | Must | IT sees a task queue filterable by status, type (GRANT/REVOKE), system and employee, and can mark tasks `DONE` or `FAILED` with a note. |
| FR-06 | Must | HR can offboard an employee (end date). One `REVOKE` task is generated for every system whose GRANT task is `DONE`. |
| FR-07 | Should | For `AUTOMATED_GITHUB` systems, GRANT adds the employee's GitHub username as a collaborator to the configured demo repository; REVOKE removes them and cancels any pending invitation. Success completes the task automatically; failure sets `FAILED` with the error and allows retry. |
| FR-08 | Must | A REVOKE task still `PENDING` or `FAILED` more than N days after the employee's end date is flagged as **orphaned access** (N configurable, default 3) and shown as a red alert on the dashboard. |
| FR-09 | Must | Every state-changing action is recorded in an audit log (timestamp, actor, action, entity, details). SECURITY_ADMIN can filter it and export it as CSV. |
| FR-10 | Should | A role-aware dashboard shows KPIs: active employees, employees onboarding/offboarding, pending tasks, overdue tasks, orphaned accesses. |

### Employee status rules
- New employee → `ONBOARDING`; all GRANT tasks `DONE` → `ACTIVE`.
- Offboarding started → `OFFBOARDING`; all REVOKE tasks `DONE` → `OFFBOARDED`.
- Transitions are computed by domain logic, never set directly from the UI.

### Non-functional requirements
| ID | Requirement (measurable) | Verification |
|---|---|---|
| NFR-01 | Security: bcrypt (cost ≥ 10); httpOnly, signed, SameSite=Lax session cookies; RBAC checked server-side on 100% of protected routes/actions; secrets only via env vars. | Unit + E2E tests, code review |
| NFR-02 | Performance: with 200 employees and ~1,500 tasks, dashboard, employee list and task queue respond in < 500 ms (p95) locally. | `scripts/perf-check.ts` (stretch) |
| NFR-03 | Reliability: a GitHub API failure never blocks the workflow; task becomes `FAILED` and can be retried. Without a token the app runs in mock mode. | Unit + integration tests |
| NFR-04 | Quality: ≥ 80% line coverage on `src/domain`; CI passes on every push to `main`. | Vitest coverage, GitHub Actions |
| NFR-05 | Usability/accessibility: responsive (≥ 360 px); WCAG 2.1 AA basics; 0 serious/critical axe violations on key pages. | Playwright + axe |
| NFR-06 | Portability: runs with one command via Docker Compose, and with `npm run dev` after setup. | Manual check, README |
| NFR-07 | Auditability: audit entries cannot be edited or deleted through the application. | Unit test, code review |

---

## 6. Tech stack (fixed — do not change without asking)

Next.js (App Router) + TypeScript (strict) · Tailwind CSS · SQLite via Prisma · bcryptjs + iron-session · Octokit (`@octokit/rest`) · Zod · Vitest (v8 coverage) · Playwright + @axe-core/playwright · ESLint (with jsx-a11y) + Prettier · GitHub Actions · Docker + Docker Compose.

For deliverables: **`docx`** (npm) to build the Word file, **`pptxgenjs`** to build the presentation, **`@mermaid-js/mermaid-cli`** to render diagrams to PNG. Put generation scripts in `scripts/deliverables/`.

---

## 7. Architecture (reflect it in the folder structure)

Layered architecture inspired by Boundary–Control–Entity (BCE):

```
src/
  app/            # BOUNDARY: pages, layouts, route handlers, server actions
  components/     # BOUNDARY: reusable UI components
  domain/         # CONTROL + ENTITY: pure business logic (no Next.js/Prisma/Octokit imports)
    employees/    #   onboarding/offboarding orchestration, status transitions
    tasks/        #   task generation, completion rules
    alerts/       #   orphaned access detection
    rbac/         #   permission rules
    audit/        #   audit event building
  infra/
    db/           #   Prisma client and repositories
    github/       #   AccessConnector: GitHubConnector (real) + MockGitHubConnector
    session/      #   session handling
  lib/            # validation schemas, dates, errors
prisma/           # schema.prisma, seed.ts
tests/            # unit/, integration/, e2e/
docs/             # ai-log.md, traceability.md, architecture/, test-results/, screenshots/
scripts/          # perf-check.ts, deliverables/
deliverables/     # final Word, PowerPoint, pitch script, demo video
```

Rules: `src/domain` receives repositories and connectors through interfaces (dependency injection). The connector interface is `AccessConnector { grant(username), revoke(username) }`, chosen by environment variable.

---

## 8. Data model (Prisma)

- `User`: id, name, email (unique), passwordHash, role, active, createdAt
- `System`: id, name (unique), description, type (`MANUAL` | `AUTOMATED_GITHUB`), active
- `RoleTemplate`: id, name (unique), description, systems (many-to-many)
- `Employee`: id, fullName, email (unique), department, githubUsername?, roleTemplateId, status, startDate, endDate?, createdAt
- `AccessTask`: id, employeeId, systemId, type (`GRANT` | `REVOKE`), status (`PENDING` | `DONE` | `FAILED`), automated, dueDate, completedAt?, completedById?, notes?, lastError?, createdAt
- `AuditLog`: id, timestamp, actorId? (null = system), action, entityType, entityId, details (JSON string) — **insert-only**
- `Setting`: key, value (e.g. `orphanThresholdDays` = 3)

Add indexes on `AccessTask(status, type, dueDate)`, `AccessTask(employeeId)` and `AuditLog(timestamp)`.

---

## 9. GitHub integration (FR-07)

Env vars: `GITHUB_MODE` (`real` | `mock`, default `mock`), `GITHUB_TOKEN` (fine-grained PAT with **Administration: Read and write** on this repository only), `GITHUB_OWNER`, `GITHUB_DEMO_REPO`.

**There is only one repository: this one (`OnBoard`).** The team does not want a second repository or an organization. `GITHUB_DEMO_REPO` is set to this same repository. During the demo, the onboarded teammate receives read access to this repository and loses it when offboarded. Document this decision (and its trade-off: in a real company the target would be the company's own repositories) in the architecture and the README.

- GRANT: `PUT /repos/{owner}/{repo}/collaborators/{username}` with `pull` permission.
- REVOKE: delete the pending invitation for that username if present, then `DELETE /repos/{owner}/{repo}/collaborators/{username}`. "Not found" = success (idempotent).
- Map errors to readable messages (invalid username, bad token, rate limit). Never log the token.
- Mock mode: succeed, but fail when the username contains `fail` (to demonstrate NFR-03).
- If the developer has not created the token yet, build and test everything in mock mode and continue. Explain at the end how to create the token and switch to real mode for the live demo.

---

## 10. Pages

`/login` · `/dashboard` (FR-10, FR-08) · `/employees`, `/employees/new`, `/employees/[id]` (FR-04, FR-06) · `/tasks` (FR-05, FR-07) · `/admin/systems`, `/admin/templates` (FR-02, FR-03) · `/admin/audit` (FR-09) · `/admin/settings` (FR-08).

UI: clean and professional; sidebar showing only what the role can access; status badges with colour **and** text (green done, amber pending, red failed/orphaned).

---

## 11. Seed data

- Users (document in README): `hr@onboard.local`, `it@onboard.local`, `admin@onboard.local`, all with password `Demo1234!`.
- Systems: Email, VPN, Slack, Jira, CRM, GitHub (AUTOMATED_GITHUB).
- Templates: Developer (Email, VPN, Slack, Jira, GitHub), Sales (Email, Slack, CRM), Support (Email, Slack, Jira), Intern (Email, Slack).
- ~12 employees in all four statuses, including **one offboarded 5 days ago with a pending VPN revoke** so the orphaned access alert shows immediately.
- `npm run seed:perf` for NFR-02 (stretch).

---

## 12. Testing (traceability is mandatory)

- Name every suite with its requirement ID, e.g. `describe("FR-04 onboarding generates grant tasks", ...)`.
- **Unit**: task generation, status transitions, orphan detection, RBAC, audit events, GitHub error mapping.
- **Integration**: onboarding/offboarding services with a test SQLite DB and the mock connector.
- **E2E (Playwright, mock mode)**: (1) login per role and navigation (FR-01); (2) HR creates a Developer → 5 GRANT tasks, GitHub auto-completed (FR-04, FR-07); (3) IT completes tasks → ACTIVE (FR-05); (4) HR offboards → REVOKE tasks (FR-06); (5) orphan alert on dashboard (FR-08); (6) audit log + CSV export (FR-09); (7) axe checks on login, dashboard, employees, tasks (NFR-05).
- Coverage threshold 80% lines on `src/domain` (NFR-04).
- Export reports to `docs/test-results/` (Vitest JSON + coverage summary + Playwright HTML report). Keep a summary file `docs/test-results/summary.md` with totals (tests run/passed/failed, coverage %, axe results).
- Playwright saves **screenshots of every main page** to `docs/screenshots/`.
- A separate Playwright script records the **backup demo video** of the full demo flow (section 17) to `deliverables/demo-backup.webm`.

---

## 13. CI/CD (GitHub Actions)

`.github/workflows/ci.yml` on push/PR to `main`: `npm ci` → lint + type-check → Prisma generate + migrate + seed on fresh SQLite → Vitest with coverage → `next build` → Playwright E2E (mock mode) → upload reports as artifacts. Add the CI badge to the README.

---

## 14. Repository documentation

- `README.md`: overview, features, screenshots, stack, architecture summary, setup (PowerShell), env vars, demo accounts, scripts, Docker, tests, CI badge, links to deliverables.
- `docs/traceability.md`: **Requirement → implementing files → tests → result**. Keep updated.
- `docs/architecture/`: Mermaid sources **and** rendered PNGs:
  - `component-diagram` (logical components, BCE layers, connector, GitHub API)
  - `er-diagram` (data model with cardinalities)
  - `onboarding-process` and `offboarding-process` (business process flows)
  - `sequence-onboarding` (UI → service → connector → GitHub API → DB → audit)
  - `deployment-diagram` (browser, Docker container with Next.js, SQLite volume, `.env` secrets, GitHub API, GitHub Actions)
- `docs/ai-log.md` — **required by the course.** Append an entry after every milestone:
```
## YYYY-MM-DD — Milestone N: <title>
- Task requested: ...
- What Claude Code generated: ...
- Problems found and how they were fixed: ...
- Human review / changes made by the team: [to be completed by the team]
- Estimated time saved vs. manual work: ...
```

---

## 15. Word document specification — `deliverables/OnBoard_Documentation.docx`

Generate it with a script (`scripts/deliverables/build-docx.ts`, `npm run build:docx`) using the `docx` package, so it can be regenerated after changes. All content in English, written in a clear academic-professional tone (not marketing). Use real data from the repository (test results, screenshots, AI log, traceability). Never invent results.

**Format:** A4, 2.5 cm margins, Arial or Calibri 11 pt body, consistent heading styles (Heading 1/2/3 so a table of contents works), tables with header shading, figure and table captions ("Figure N.", "Table N."), header with the project name, footer with page numbers.

**Structure:**
- **Cover page**: "OnBoard — Access Lifecycle Manager", "Capstone Project — Checkpoint 3", course name, UAX, academic year 2026/27, team members, date, GitHub repository URL.
- **Table of contents** (Word field; note to update fields on open).
- **1. Business Case** — problem, target users, alternatives analysis (table), value proposition, MVP scope (in/out), success criteria, business model, agentic tools and skills used.
- **2. Requirements Specification** — stakeholders and roles; functional requirements table (ID, priority, description); non-functional requirements table (ID, metric, verification); **user stories** US-01… (at least one per FR, "As a … I want … so that …" + acceptance criteria in Given/When/Then); **use cases** UC-01 Onboard employee, UC-02 Complete access task, UC-03 Offboard employee, UC-04 Review orphaned access (actor, preconditions, main flow, alternative flows, postconditions); **V-Model traceability** table (requirement → verification level: unit / integration / system E2E / acceptance).
- **3. Project Plan** — approach (time-boxed, AI-assisted, milestone-driven); **WBS** (table and short hierarchy: 1 Project management, 2 Analysis & design, 3 Development M1–M4, 4 Testing, 5 Documentation, 6 Pitch); **schedule and milestones** with real dates (17–21 Dec 2026); **responsibilities (RACI)**: Rodrigo Yepes Rubio — Project lead and lead developer (AI-assisted development); Gabriel Hernanz — QA, testing and documentation review; [Team member 3 — TBC] — UX review and pitch preparation (mark as editable); **risk register** (table below, with probability, impact, score, response, owner); tools and communication; **planned vs actual** table filled from the git history and AI log.

  | ID | Risk | P (1–5) | I (1–5) | Response |
  |---|---|---|---|---|
  | R1 | Very short timeline (4 days) | 4 | 5 | Strict MVP scope, milestones, stretch items cut first |
  | R2 | AI usage limits interrupt development | 3 | 4 | Split work into sessions; teammates continue with their own tools |
  | R3 | GitHub API or token problems during the demo | 3 | 4 | Mock mode, pre-tested token, backup video |
  | R4 | Third team member not confirmed | 3 | 2 | Roles reassigned between confirmed members |
  | R5 | Defects in AI-generated code | 3 | 4 | Automated tests, CI, human review of each milestone |
  | R6 | Live demo failure | 2 | 5 | Rehearsal, seeded data, backup video |

- **4. Logical Architecture Document** — architectural style and rationale (layered BCE); components and services table (component, layer, responsibility, related FRs); component diagram (figure); business processes and data flows (onboarding and offboarding process figures + explanation); sequence diagram for onboarding with GitHub; information model (ER figure + entity dictionary table with key attributes, relationships and data sensitivity, e.g. personal data under GDPR); integrations and interactions (GitHub REST API: endpoints, auth, error handling, idempotency).
- **5. Physical Architecture Document** — technology stack table (layer, technology, version, justification); infrastructure and deployment model (local + Docker Compose, CI on GitHub Actions, deployment figure, environment variables table); database architecture (SQLite via Prisma, tables, indexes, migrations, backup approach, path to PostgreSQL in production); security (authentication, sessions, RBAC, least-privilege fine-grained GitHub token, secrets, input validation, immutable audit log, relation to GDPR and ISO/IEC 27001 access control); scalability and performance (stateless app layer, horizontal scaling once moved to PostgreSQL, indexes, NFR-02 target and results if measured); logical → physical mapping table.
- **6. Testing Report** — strategy (V-Model levels, tools); environment; test inventory per level; **results from the real runs** (totals, pass/fail, coverage %, axe results, CI status); traceability table requirement → tests → result; defects found during development and how they were fixed (from the AI log and git history); conclusion.
- **7. User Guide** — purpose, requirements, installation (npm and Docker, PowerShell), demo accounts, step-by-step guides per role with **screenshots** (HR: register and offboard an employee; IT: work the task queue; Admin: systems, templates, settings, audit log, CSV export), how to read the dashboard and alerts, enabling real GitHub mode, troubleshooting.
- **8. Use of AI Tools and Added Value** — tools used and for what (chat, Claude Code, CLAUDE.md as specification, automated tests); the AI-assisted workflow (diagram or table); summary of the AI log per milestone; **quantified benefits** (estimated time saved per activity, number of files/tests generated, defects caught by tests); limitations and risks found (errors the AI made, need for human review, usage limits); human-in-the-loop controls; lessons learned; conclusion. Leave clearly marked placeholders `[Team input: …]` where the team must add their own reflections.
- **Appendices** — A: repository structure; B: full traceability matrix; C: environment variables; D: AI log (full).

---

## 16. Presentation specification — `deliverables/OnBoard_Pitch.pptx`

Generate with `pptxgenjs` (`scripts/deliverables/build-pptx.ts`, `npm run build:pptx`). 16:9, clean professional design, consistent colour palette (dark navy + one accent colour), large readable fonts (titles ≥ 28 pt, body ≥ 16 pt), few words per slide, visuals over text. **Speaker notes on every slide** with what to say and the target time. **Total must be 10 minutes maximum** (the timings below add up to exactly 10:00); the pitch script must fit that when read aloud at a normal pace (~130 words per minute).

| # | Slide | Time | Content |
|---|---|---|---|
| 1 | Title | 0:20 | OnBoard — Access Lifecycle Manager, team, course, date |
| 2 | The problem | 0:50 | Slow onboarding, forgotten offboarding, orphaned accounts as a security risk |
| 3 | Our solution | 0:50 | Value proposition, 3 key features (templates, orphan alerts, real GitHub automation) |
| 4 | Users & MVP scope | 0:40 | Three roles; in-scope vs roadmap |
| 5 | Project planning | 0:50 | WBS summary, 4-day timeline, milestones, top risks, planned vs actual |
| 6 | Logical architecture | 0:50 | Component diagram (BCE) + one-line explanation |
| 7 | Physical architecture | 0:40 | Deployment diagram + stack |
| 8 | Live demo | 2:30 | Title slide "Live demo" + demo steps in notes (section 17) |
| 9 | AI pipeline | 0:50 | Chat → CLAUDE.md → Claude Code → tests → CI; key numbers from the AI log |
| 10 | Testing & quality | 0:30 | Tests passed, coverage %, axe, CI badge |
| 11 | Lessons learned | 0:30 | 3 lessons (scope control, specification quality, human review of AI output) |
| 12 | Roadmap & business value | 0:30 | Roadmap items, business model |
| 13 | Thank you / Q&A | 0:10 | Repository URL |

Also write `deliverables/pitch-script.md`: the full spoken script per slide and who presents each part (split between the team members; use the placeholder for the third member).

---

## 17. Demo script (used for the live demo, the backup video and the pitch notes)

1. Log in as **HR** → register "Ana García", role **Developer**, with a teammate's real GitHub username → 5 GRANT tasks appear; the GitHub task completes automatically (the teammate receives the invitation).
2. Log in as **IT** → complete the remaining tasks → Ana becomes **ACTIVE**.
3. Log in as **HR** → offboard Ana → REVOKE tasks are generated; GitHub access is removed automatically.
4. Log in as **Admin** → dashboard shows the seeded **orphaned access** red alert → open the audit log → export CSV.

The backup video uses mock mode and the same steps.

---

## 18. Git workflow

- Small commits with **Conventional Commits** (`feat:`, `fix:`, `test:`, `docs:`, `ci:`, `chore:`), referencing requirement IDs, e.g. `feat(onboarding): generate grant tasks from template (FR-04)`.
- Commit at the end of each milestone after tests pass. Ask before the first push; after that, push at the end of each milestone.
- Never commit `.env`, databases or secrets. Provide `.env.example`.

---

## 19. Milestones — do them all, in order, without waiting for approval between them

Build everything end to end (M1 → M6). After each milestone, run the checklist below, give a short report in Spanish, and **continue directly with the next one**. Only stop and ask when genuinely blocked (missing information, a decision that changes this spec, or a manual step such as creating the GitHub token). If the token is not available, use mock mode and continue.

| # | Target | Milestone | Covers |
|---|---|---|---|
| M1 | Thu 17 – Fri 18 | Scaffold (Next.js, TS, Tailwind, ESLint/Prettier, Vitest, Playwright, Prisma + SQLite, folders, `.env.example`, CI, README skeleton, ai-log, traceability) + data model, migrations, seed, auth, sessions, RBAC, role-aware layout + systems and templates admin | FR-01–03, NFR-01, NFR-04 |
| M2 | Fri 18 – Sat 19 | Employee registration, grant tasks, IT queue, offboarding, revoke tasks, status transitions, orphan detection, dashboard | FR-04–06, FR-08, FR-10 |
| M3 | Sat 19 | GitHub connector (real + mock), automatic tasks, retry, errors + audit log everywhere, audit page, CSV export | FR-07, FR-09, NFR-03, NFR-07 |
| M4 | Sun 20 (morning) | Full E2E suite, coverage, axe, screenshots, Dockerfile + Compose, test reports + summary, final README, traceability, all diagrams (Mermaid + PNG), backup demo video | NFR-04–06 |
| M5 | Sun 20 (afternoon) | Word documentation (section 15), built from the real repository data | Documentation |
| M6 | Sun 20 (evening) | Presentation + pitch script (sections 16–17); final consistency check across code, docs and slides (same requirement IDs, numbers, names, diagrams) | Presentation |
| Stretch | if time remains | Performance seed + `scripts/perf-check.ts` + results in the docs | NFR-02 |

**End-of-milestone checklist:**
1. Run lint, type-check and all tests; fix failures.
2. Update `docs/traceability.md` and affected diagrams.
3. Append an entry to `docs/ai-log.md`.
4. Commit (and push, once allowed).
5. Report in Spanish: what was done, test results, the plain explanation, any manual action needed. Then continue.

**Final report (after M6), in Spanish:** list of deliverables with paths, what the team must review manually (placeholders `[Team input]`, `[Team member 3 — TBC]`, the Word table of contents update, the real-GitHub demo setup), and a short guide on how to rehearse the demo.

---

## 20. Working rules

- Ask before adding a dependency not listed in section 6.
- Small, typed functions; no `any`. Validate inputs with Zod at the boundary.
- Prefer simple, readable code: the team must be able to explain it.
- Keep code, docs and slides **consistent**: same requirement IDs, names, numbers and diagrams everywhere.
- Never invent test results, metrics or times in the deliverables; take them from real runs and the AI log, or mark them as estimates.
- If something in this file is ambiguous or conflicts, stop and ask instead of guessing.
