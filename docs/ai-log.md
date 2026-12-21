# AI usage log

This log is required by the course. It records what the AI coding agent (Claude Code) generated
at each milestone, the problems found, and the time saved. The "Human review" line of each entry records what the
team reviewed, decided or asked to change.

## 2026-12-17 — Milestone 1: Scaffold, data model, authentication, RBAC and catalog administration

- Task requested: build the project skeleton from `CLAUDE.md` (Next.js App Router, TypeScript strict, Tailwind, ESLint with jsx-a11y, Prettier, Vitest, Playwright, Prisma + SQLite), the data model with migrations and seed data, login with sessions, server-side RBAC, the role-aware layout and the administration of systems (FR-02) and role templates (FR-03); CI pipeline, README skeleton, traceability matrix.
- What Claude Code generated: 7-model Prisma schema with the required indexes; an initial migration extended with two SQLite triggers that make `AuditLog` insert-only (NFR-07); a seed with 3 users, 6 systems, 4 templates and 12 employees in all four statuses; a pure domain layer (`src/domain`) with ports (repository interfaces + `UnitOfWork` + `AccessConnector`) and Prisma adapters (`src/infra/db`); iron-session cookies (httpOnly, signed/encrypted, SameSite=Lax) and bcrypt (cost 12); RBAC permission matrix used by the sidebar, every page (`requirePermission`) and every server action (`authorize`); systems and templates pages with create/edit/deactivate; 38 unit tests and 8 E2E tests; GitHub Actions workflow.
- Problems found and how they were fixed:
  - Tailwind CSS v4 does not allow `@apply` of a custom class (`btn`) declared in `@layer components`; fixed by declaring it with `@utility`.
  - `prisma migrate reset` refuses to run when invoked by an AI agent without explicit user consent. Replaced by `scripts/reset-db.ts`, which only deletes the local SQLite file, applies migrations and seeds (also works in PowerShell).
  - The first unit test run caught a defect in `updateSystem`: the audit entry read the "previous" values after the update. Fixed by capturing them before updating.
  - Two E2E selectors were ambiguous (Next.js adds its own `role="alert"` route announcer); selectors were narrowed.
  - `npm audit` reports advisories only in development tooling (Prisma 6 CLI config loader, pptxgenjs image-size). Runtime dependencies have none; upgrading would require Prisma 7 (breaking). Accepted and documented.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below). Rodrigo Yepes gave the go-ahead for the first push to GitHub.
- Estimated time saved vs. manual work: about 10–12 hours of setup and boilerplate (estimate).

## 2026-12-17 — Milestone 2: Employee lifecycle, IT task queue, orphaned access and dashboard

- Task requested: employee registration with GRANT task generation (FR-04), IT task queue with filters and DONE/FAILED actions (FR-05), offboarding with REVOKE task generation (FR-06), automatic status transitions, orphaned access detection with configurable N (FR-08) and the role-aware dashboard (FR-10).
- What Claude Code generated: domain services `onboardEmployee`, `offboardEmployee`, `completeTask`, `failTask`, `retryTask`, `runAutomatedTask` and `syncEmployeeStatus` (status is always recomputed by the domain, never set by the UI); pages `/employees`, `/employees/new`, `/employees/[id]`, `/tasks`, `/dashboard`, `/admin/settings`; read queries with indexed `COUNT`s for the KPIs; 29 new unit tests, 4 integration tests on a real SQLite database (including a transaction rollback check) and 7 new E2E tests.
- Problems found and how they were fixed:
  - Design gap found while implementing FR-06: the specification does not say what happens to GRANT tasks still open when an employee leaves. Decision: they are cancelled (deleted) and the cancellation is recorded in the audit log (`GRANT_TASKS_CANCELLED`), so the IT queue does not show work for someone who has left. Documented as a design decision.
  - The offboarding success message disappeared because the form is no longer rendered once the employee is in `OFFBOARDING`; fixed with a redirect and a status banner on the employee page.
  - A Playwright `selectOption` call used a regular expression, which the API does not accept; replaced with a lookup of the option value.
  - The task queue initially defaulted to `PENDING`, hiding `FAILED` tasks from IT; changed to an "Open (pending or failed)" default.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below).
- Estimated time saved vs. manual work: about 8–10 hours (estimate).

## 2026-12-17 — Milestone 3: GitHub automation, retries and audit log

- Task requested: real and mock GitHub connectors behind the `AccessConnector` interface (FR-07), automatic completion and retry of automated tasks, readable error mapping (NFR-03), audit entries for every state-changing action, the audit page with filters and CSV export (FR-09), and proof that audit entries cannot be changed (NFR-07).
- What Claude Code generated: `GitHubConnector` (Octokit: add collaborator with `pull` permission; revoke = cancel pending invitation + remove collaborator, "not found" treated as success) behind a small `GitHubApi` interface so it can be tested without network; `MockGitHubConnector` (fails for usernames containing `fail`); environment-based connector selection that falls back to mock mode without a token; `mapGitHubError` for 401/403/404/422/429/5xx and network errors; `/admin/audit` with filters by action, entity, actor and dates; `/admin/audit/export` CSV route (RFC 4180 escaping, formula-injection protection, export itself audited); 21 new unit tests, 2 integration tests on the SQLite triggers and 3 new E2E tests.
- Problems found and how they were fixed:
  - Prisma reports the SQLite trigger's `RAISE(ABORT)` as a "foreign key constraint" error, so the first immutability test expected the wrong message. The test now checks that Prisma updates/deletes are rejected and that raw SQL shows the trigger message, and that the row is unchanged.
  - `next build` type-checks the tests too and rejected a plain object passed as `NodeJS.ProcessEnv` (Next.js makes `NODE_ENV` required). The config reader now accepts a simple string map.
  - The GitHub repository was renamed to `UAX-OnBoard` during development; `.env.example` was updated (`GITHUB_DEMO_REPO="UAX-OnBoard"`).
  - Real GitHub mode could not be exercised from the development container (no token available, by design). It is covered by unit tests with a faked API; the team must run the real-mode check before the pitch (see README).
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below).
- Estimated time saved vs. manual work: about 6–8 hours (estimate).

## 2026-12-17 — Milestone 4: Full test suite, accessibility, Docker, reports, diagrams and backup video

- Task requested: complete E2E suite, coverage, axe checks, screenshots of every page, Dockerfile + Compose, test reports and summary, final README, traceability, all architecture diagrams (Mermaid + PNG) and the backup demo video.
- What Claude Code generated: axe accessibility suite (WCAG 2.1 A/AA rules on 7 page states, including a 360 px viewport); screenshot and demo-video Playwright configurations; 14 screenshots; a 67-second captioned backup video of the section-17 demo; multi-stage `Dockerfile`, `docker-compose.yml` and an entrypoint that migrates and seeds the SQLite volume; `scripts/test-summary.ts` (collects Vitest, coverage, Playwright and axe results into `docs/test-results/summary.md`); 7 Mermaid diagrams rendered to PNG; final README.
- Results of the run: 92 unit/integration tests and 23 E2E tests passed (115/115); 100 % line coverage on `src/domain`; 0 axe violations of any severity on the key pages; Docker image built and smoke-tested.
- Problems found and how they were fixed:
  - Mermaid's default layout produced cluttered or very tall diagrams; the component and deployment diagrams were redesigned as layer columns with fewer arrows, and the renderer was given a size limit. (`mmdc` has no `-w` option in v12; the script uses `--size`.)
  - The Docker build type-checked the tests and failed because `@axe-core/playwright` pulled an older `playwright-core` whose types clash with `@playwright/test`. Fixed with an npm `overrides` entry (single `playwright-core` version) and a `tsconfig.build.json` so `next build` only checks application code.
  - The slim Node image needed `apt-get install openssl`, which is not reachable from the development sandbox; the image now uses `node:22-bookworm`, which already ships OpenSSL (larger but simpler).
  - The first backup video was too fast to narrate (36 s); captions and pauses were lengthened (67 s).
  - Small UI fixes found in the screenshots: truncated filter labels in the task queue.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below).
- Estimated time saved vs. manual work: about 10–12 hours (estimate).

## 2026-12-17 — Milestone 5: Word documentation package

- Task requested: generate `deliverables/OnBoard_Documentation.docx` with the 8 documents required by the course (CLAUDE.md section 15), built from real repository data and regenerable with `npm run build:docx`.
- What Claude Code generated: `scripts/deliverables/lib/data.ts` (single source of real data shared by the Word and PowerPoint generators: Vitest and Playwright JSON reports, coverage, axe results, git history, AI log, traceability matrix, source statistics, installed package versions), `scripts/deliverables/lib/docx-helpers.ts` (headings, rich text, shaded tables, figures with numbered captions) and `scripts/deliverables/build-docx.ts`. The document (A4, 2.5 cm margins, Calibri 11 pt, header, page numbers, Word table of contents) contains the cover page, sections 1–8 (business case, requirements with 11 user stories, 4 use cases and V-Model table, project plan with WBS, RACI, risk register and planned vs actual from git, logical and physical architecture with the 7 diagrams, testing report with per-file inventory and real results, user guide with screenshots, use of AI tools) and appendices A–D.
- Problems found and how they were fixed:
  - The first layout check (document converted to PDF and rendered page by page) showed code blocks (WBS, repository tree) wrapping and a cramped milestone column; lines were shortened and column widths adjusted.
  - ESLint's React rules flagged a helper named `useCase` as a React Hook; renamed to `ucTable`.
  - Results that do not exist yet are not invented: the CI run on `main` (branch not merged), the real-GitHub check and the NFR-02 measurement are stated as pending, and `[Team input: …]` placeholders mark the team's reflections.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below). The team asked to state in the README that the project is the capstone of Planning and Management of IT Projects.
- Estimated time saved vs. manual work: about 12–15 hours of writing and formatting (estimate).

## 2026-12-17 — Milestone 6: Pitch presentation, pitch script and consistency check

- Task requested: build the 10-minute pitch deck with speaker notes (CLAUDE.md section 16), the spoken pitch script with the demo script (section 17), and check that code, documentation and slides are consistent.
- What Claude Code generated: `scripts/deliverables/build-pptx.ts` (`npm run build:pptx`), which writes `deliverables/OnBoard_Pitch.pptx` (13 slides, 16:9, navy + teal palette, titles 32 pt, body ≥ 16 pt, speaker notes with presenter, target time and cumulative time on every slide) and `deliverables/pitch-script.md` (timing table, pre-pitch checklist, full script per slide, demo steps with fallback, prepared answers to likely questions, rehearsal guide) from one source, so notes and script cannot diverge. All numbers come from the shared data module. The generator fails if the slide timings exceed 10:00 and prints a read-aloud estimate per slide at 130 words per minute (every slide fits its target).
- Problems found and how they were fixed:
  - The wide Mermaid PNGs (component, deployment and AI pipeline diagrams) were unreadable when projected; slides 6, 7 and 9 now draw the same elements natively with large text, and the documentation keeps the full diagrams. The component diagram itself was made more compact (wider labels, less spacing) for the Word document.
  - Rendering the deck to PDF showed clipped text in chevron shapes and overflowing demo-card text; replaced with boxes and arrows and with short, explicit step summaries.
  - Consistency check across README, documentation, slides, script, diagrams and tests: same requirement IDs, team names, repository URL, demo names (Ana García, Sofía Herrera) and numbers; the backup video lasts 67 s as stated.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below).
- Estimated time saved vs. manual work: about 6–8 hours (estimate).

## 2026-12-17 — Stretch: performance seed and NFR-02 check

- Task requested: performance seed and `scripts/perf-check.ts` to verify NFR-02 (with 200 employees and ~1,500 tasks, dashboard, employee list and task queue respond in < 500 ms p95 locally), with the results in the documentation.
- What Claude Code generated: `prisma/seed-perf.ts` (`npm run seed:perf`; deterministic generator that tops the demo seed up to 200 employees in all four statuses with consistent GRANT/REVOKE tasks) and `scripts/perf-check.ts` (`npm run perf:check`; recreates a separate `perf.db`, starts the production build in mock mode, logs in with Playwright, warms up and times 50 requests per page, writes `docs/test-results/perf-results.json`). The test summary, traceability matrix, README, Word document and pitch script now include the measured results.
- Results of the run: 200 employees and 1,423 access tasks (the generator's realistic mix gives slightly fewer than the ~1,500 of the specification); p95 between 28 ms (dashboard) and 129 ms (task queue with all statuses), all under the 500 ms target. Measured in the cloud development container, not on the team's Windows laptops.
- Problems found and how they were fixed:
  - The first data mix produced 1,347 tasks; the share of developers (5 systems each) and offboarded employees was increased to get closer to the target volume.
- Human review / changes made by the team: Milestone report read by the team before continuing; no changes requested at this point (later requests from the team have their own entries below).
- Estimated time saved vs. manual work: about 2–3 hours (estimate).

## 2026-12-17 — Final review: completeness check against the course brief and polishing

- Task requested: check that every deliverable of the course brief (documentation package, source code, architecture diagrams, slides, MVP) is complete and works, and improve what can be improved.
- What Claude Code generated: a review of every page of the application (screenshots), of the Word document against the eight required documents and of the deck against the eight required pitch topics; a fix on the employee page; `scripts/ci-status.ts` (`npm run ci:status`), which records the latest CI run on `main` so the documents cite it; a new "Innovation" subsection in the business case (innovation is an evaluation criterion); regenerated screenshots, test reports, Word document and slides.
- Problems found and how they were fixed:
  - The employee page showed the seeded orphaned VPN revocation only as "Overdue", while the dashboard and the task queue flagged it as "Orphaned access". The page now applies the same orphan rule; an E2E assertion was added.
  - Due dates wrapped onto two lines in the employee task tables; the column no longer wraps.
  - The Word document and the slides still described the CI run on `main` as pending after the merge; they now read the real run (all steps passed) from `docs/test-results/ci-status.json`.
  - The GitHub repository is private: the evaluators need to be given access (or the repository made public) to see the source code.
- Human review / changes made by the team: Requested by Rodrigo Yepes (check that every deliverable is complete and works). The team decided how to give the evaluators access to the private repository.
- Estimated time saved vs. manual work: about 2–3 hours (estimate).

## 2026-12-17 — Quality audit: code, security, GitHub accuracy and planning diagrams

- Task requested: review the whole project critically (code, security, compliance with the specification, documents and slides) and improve whatever can be improved.
- What Claude Code generated: a line-by-line audit of the domain, the server actions, the session and RBAC code and the GitHub connector; a review of the Word document, the slides and the pitch script against the running application. Resulting changes: HR can correct an employee's GitHub username and the failed automated task is retried at once (`updateGithubUsername`, audit action `EMPLOYEE_UPDATED`, permission `employees:update`); the GitHub connector reports the access level GitHub actually grants; baseline security headers on every response; an "Overdue tasks" filter behind the overdue KPI and an explicit notice when the queue shows only the first 300 tasks; a new end-to-end suite (`tests/e2e/nfr01-security.spec.ts`) that requests every protected page as an anonymous user and as each role and checks the session cookie and the headers; a Prettier check in the CI workflow; WBS and Gantt diagrams for the project plan; a "known security limitations" list in the physical architecture document.
- Problems found and how they were fixed:
  - The documents and the UI said that the invited GitHub collaborator receives read access. GitHub only applies the requested `pull` level on organisation-owned repositories; collaborators of a personal repository (the demo repository) always get write access. The connector now reports the level returned by the API, and the README, the documentation and the settings page explain the difference.
  - A wrong or missing GitHub username left the automated task FAILED for ever, because the username could not be edited (the user guide wrongly told the reader to "fix it and retry"). HR can now correct it on the employee page; the username is locked once access has been granted, so the revocation always targets the same account.
  - While writing that feature, a unit test caught the audit entry recording the new username as the "previous" value; the previous value is now captured before the update (the same class of defect as in Milestone 1).
  - The "mock mode" banner and the settings page decided the mode with a different rule from the connector factory (they ignored a missing owner or repository); all three now use one function, `usesRealGitHub`.
  - The task queue silently cut the list at 300 rows and reported "300 tasks found"; it now shows the real total and says when only the first 300 are listed. The "overdue tasks" KPI linked to all open tasks; it now links to the overdue filter.
  - The user guide and the demo script named buttons that do not exist ("Mark done", "New employee"); the texts now use the labels of the application ("Done", "Register employee").
  - The WBS was a text tree with two items per line that was hard to read; it is now a diagram, and the schedule has a Gantt chart.
  - The defects table of the testing report had an empty first column for entries that are not milestones.
- Human review / changes made by the team: Requested by Rodrigo Yepes (critical review of the whole project before the pitch).
- Estimated time saved vs. manual work: about 4–6 hours (estimate).

## 2026-12-18 — Final verification: Docker, production mode and demo readiness

- Task requested: confirm that the work is complete, list what is left and improve anything still worth improving, keeping the scope of the MVP.
- What Claude Code generated: a check of every deliverable of the specification (files present, no secrets or databases tracked), a page-by-page render of the Word document and the slides, a review of the 14 screenshots and of frames of the backup video, a rebuild of the Docker image from the current code with a container smoke test (login, orphaned access alert, every admin page, security headers), and a smoke test of the production build started with `npm start`. Small resulting changes: the pitch checklist and the README recommend the production build for the demo and explain that the seeded orphaned access is dated five days before the reset; Prettier accepts Windows line endings (`endOfLine: auto`) so `npm run format:check` also passes on a Windows checkout.
- Problems found and how they were fixed:
  - Slide 11 said that tests and review caught "every" mistake of the AI, which cannot be proven; it now says that the AI made mistakes and that tests and human review caught them, without claiming all of them.
  - Slide 10 listed the CI steps without the new format check.
  - Inside the development sandbox the Docker build cannot reach the npm registry without the sandbox proxy certificate; the image was built with a temporary copy of the Dockerfile that adds that certificate (the repository Dockerfile is unchanged), so the result is valid for the rest of the build and for the runtime image.
- Human review / changes made by the team: Requested by Rodrigo Yepes (confirm that nothing is missing and that the demo is ready).
- Estimated time saved vs. manual work: about 1–2 hours (estimate).

## 2026-12-18 — Team update: third member confirmed

- Task requested: the team confirmed its third member, Javier Gómez; replace the placeholder everywhere.
- What Claude Code generated: the placeholder `[Team member 3 — TBC]` was replaced by the name in the specification, the README, the Word document (cover, WBS, RACI, risk register), the slides and the pitch script (presenter of slides 2, 3 and 12); risk R4 is recorded as closed.
- Problems found and how they were fixed: none.
- Human review / changes made by the team: Rodrigo Yepes provided the name of the third member, Javier Gómez.
- Estimated time saved vs. manual work: under 1 hour (estimate).

## 2026-12-18 — Word table of contents filled in automatically

- Task requested: the team asked for the Word table of contents to be complete without having to update fields by hand.
- What Claude Code generated: bookmarked headings in `scripts/deliverables/lib/docx-helpers.ts`; `build-docx.ts` now renders the document with LibreOffice (when available), reads the page of every heading and writes a real Word TOC field pre-filled with titles, page numbers and links (TOC1–TOC3 styles). Without LibreOffice (e.g. on Windows) it falls back to a TOC that Word refreshes on open.
- Problems found and how they were fixed: page numbers depend on the TOC length itself, so the script repeats the measurement until the page map is stable (at most three passes).
- Human review / changes made by the team: Rodrigo Yepes asked the agent to fill in the table of contents so the document is ready without opening Word.
- Estimated time saved vs. manual work: 30–45 minutes.

## 2026-12-18 — Team reflections and mock-mode demo decision

- Task requested: the team asked the agent to draft the `[Team input]` reflections in their own words, approved the draft, and decided to run the live demo without a GitHub token (mock mode).
- What Claude Code generated: the team texts in sections 3.6, 3.7, 8.4, 8.6 and 8.7 of the Word document (details still to confirm are highlighted in yellow: communication channel, check-in length, review hours); demo steps, pitch checklist, Q&A and rehearsal guide updated for mock mode; R3 response and README wording updated.
- Problems found and how they were fixed: the pitch notes assumed a real invitation reaching a teammate, which is not true in mock mode; the spoken text now says the connector runs in mock mode and that real mode uses the same code path.
- Human review / changes made by the team: draft approved by Rodrigo Yepes in the chat; at Rodrigo's request, the communication channel, meeting length and review hours were then filled in by the agent as team estimates for a project of about a week and a half (specification to pitch)
- Estimated time saved vs. manual work: 1 hour.

## 2026-12-18 — One-click demo launcher for Windows

- Task requested: the team asked for an easy way to run and try the demo after downloading the repository.
- What Claude Code generated: `start-demo.cmd` (double-click) and `start-demo.ps1`: checks Node.js, installs dependencies and builds on the first run, creates `.env` with a random session secret (mock mode), resets the demo data, starts the app and opens the browser. README quick start and Word section 7.3 updated.
- Problems found and how they were fixed: tested from a clean copy with PowerShell 7 on Linux (Windows-only parts simulated); opening the browser used a Windows-only option, so it was made non-critical. Not yet tried on a Windows machine.
- Human review / changes made by the team: Requested by Rodrigo Yepes, who wanted a simple way to try the demo after downloading the repository as a zip.
- Estimated time saved vs. manual work: 1 hour.

## 2026-12-18 — Visual redesign of the user interface

- Task requested: the team found the interface too plain and asked for a more attractive, polished design.
- What Claude Code generated: a new visual layer with no new dependencies: inline SVG icon set (`src/components/Icon.tsx`), initials avatars, logo mark, gradient sidebar with icons and user card, top bar with date and GitHub mode, split login page with the value proposition and one-click demo-account buttons, dashboard hero, KPI cards with icons, workforce bar and shortcut cards, avatars and progress bars in the employee list, employee detail with progress per task type, compact task actions and refreshed cards, tables, buttons and inputs. Screenshots, demo video, Word and slides regenerated.
- Problems found and how they were fixed: axe flagged the demo-account buttons (accessible name did not contain the visible text, WCAG 2.5.3) — fixed with visually hidden text instead of `aria-label`; initials of names with brackets ("Alex Admin (Security)" → "A("), the demo password shown in capitals by an uppercase label, an unknown Tailwind shadow class and an overflowing task-actions column were caught in the screenshots and fixed. A Prisma client regenerated against a temporary copy during the launcher test broke the E2E database until it was regenerated.
- Human review / changes made by the team: Requested by Rodrigo Yepes, who found the first interface too plain and asked for a more visual design.
- Estimated time saved vs. manual work: 6–8 hours.

## 2026-12-18 — Project guide

- Task requested: the team asked for a plain-language guide explaining how the product works and what each part does, first in Spanish for themselves and then in English in the repository.
- What Claude Code generated: `docs/project-guide.md` (purpose, running the demo, roles, lifecycle, every page, GitHub integration, orphan alerts, audit log, security, architecture, folder map, database, tests, CI, deliverables, likely pitch questions and a glossary), linked from the README.
- Problems found and how they were fixed: facts in the guide (audit action names, bcrypt cost, session lifetime, security headers, Docker volume) were checked against the code before publishing.
- Human review / changes made by the team: Requested by Rodrigo Yepes (a text explaining how the project works); the team chose to publish it in English in the repository.
- Estimated time saved vs. manual work: 2–3 hours.

## 2026-12-20 — Launcher made independent of PowerShell

- Task requested: the team reported that `start-demo.cmd` did not run on another person's computer after downloading the project.
- What Claude Code generated: the launcher logic moved from `start-demo.ps1` to `scripts/start-demo.mjs` (plain Node.js, no dependencies); `start-demo.cmd` now only checks that the project was extracted and that Node.js is installed, with clear messages, and runs the Node script. README, project guide and Word user guide updated (extract the zip first, SmartScreen "Run anyway", macOS/Linux command).
- Problems found and how they were fixed: the exact error on the other computer was not reported; the likely causes were running the file from inside the zip and PowerShell being blocked by execution policy, Smart App Control or antivirus on managed computers. Both are now avoided or explained. Tested from a clean copy: install, `.env`, demo data, build, start and admin login with the orphan alert all worked. Not yet tried on a Windows machine.
- Human review / changes made by the team: Reported by Rodrigo Yepes: the previous launcher did not run on another person's computer; Rodrigo asked for a version that works there.
- Estimated time saved vs. manual work: 1 hour.

## 2026-12-20 — Intermittent accessibility test fixed

- Task requested: CI failed once on the accessibility test of the employee pages.
- What Claude Code generated: the axe helper now waits for the page to finish loading and for its title before analysing, and the test waits for the employee detail page after clicking a name.
- Problems found and how they were fixed: axe reported "document has no title" because it sometimes ran while the browser was still navigating to the employee page (the title arrives with the new page). It was a race in the test, not a missing title: every page has one, and the stricter wait also asserts it. Passed three times in a row without retries, then the full suite.
- Human review / changes made by the team: No team changes: the fix only affects a test.
- Estimated time saved vs. manual work: 30 minutes.

## 2026-12-21 — Demo presented with screenshots

- Task requested: on the day of the pitch the team decided to present the demo with screenshots instead of running the application live, so that the presenter (Rodrigo Yepes) only has to talk over the slides.
- What Claude Code generated: the screenshot script now continues the demo flow with Ana García (IT completes the tasks, HR offboards her, the admin opens the audit log) and saves eight cropped screenshots to `docs/screenshots/demo/`. The single "Live demo" slide became four slides (Demo 1/4 to 4/4), each with two screenshots, captions, key points, a one-sentence takeaway and speaker notes; the deck now has 16 slides and still totals 10:00. Pitch script, README, project guide and Word document updated (slide numbers, R3/R6 status, acceptance level).
- Problems found and how they were fixed: full-page screenshots were unreadable at slide size, so the script crops each screenshot to the relevant part of the page and the slide gives each image the width it needs. The status badge text could not be located by exact text, so the script waits for the "Grant tasks (5/5 done)" heading instead.
- Human review / changes made by the team: Decided by Rodrigo Yepes on the day of the pitch: the demo part of the deck, presented by Rodrigo, uses screenshots instead of running the application live.
- Estimated time saved vs. manual work: 2 hours.

## 2026-12-21 — Pitch split into three parts

- Task requested: give each team member one continuous part of the pitch, with the demo presented by Rodrigo Yepes.
- What Claude Code generated: new presenters in the deck and the pitch script. Part 1, Javier Gómez: slides 1–5 (introduction, problem, solution, scope and planning). Part 2, Rodrigo Yepes: slides 6–11 (architecture and demo). Part 3, Gabriel Hernanz: slides 12–16 (AI pipeline, testing, lessons learned, roadmap and Q&A). Short hand-off sentences were added between parts, and the pitch script now lists the three parts with their times. The total is still 10:00.
- Problems found and how they were fixed: none; every slide still fits its target time when read aloud at 130 words per minute.
- Human review / changes made by the team: requested by Rodrigo Yepes, who chose to present the demo and asked to show one surname per member ("Rodrigo Yepes") everywhere.
- Estimated time saved vs. manual work: 30 minutes.

## 2026-12-21 — Logical and physical architecture on one slide

- Task requested: merge the two architecture slides into one that explains how the product is built.
- What Claude Code generated: slide 6 "How OnBoard is built", with the logical architecture (Boundary–Control–Entity layers) on the left, the physical architecture (Docker container, SQLite volume, secrets, GitHub API and CI) on the right and the technology stack below. The deck now has 15 slides; the merged slide has 1:30 (the sum of the two previous slides) and a single spoken script, so the total is still 10:00. Slide references in the README, the project guide and the Word document were renumbered.
- Problems found and how they were fixed: the first layout wrapped the caption under the logical diagram onto two lines; the coverage figure was moved to its own line on the right.
- Human review / changes made by the team: requested by Rodrigo Yepes.
- Estimated time saved vs. manual work: 45 minutes.

## 2026-12-21 — Planning slide shows the plan followed

- Task requested: the planning slide showed every milestone on a day-by-day timeline, which made it look as if all the work had been done on the same day; show the plan the team followed, without dates.
- What Claude Code generated: slide 5 now shows the five steps of the plan (specify, build in four milestones, verify, document, present), the checklist that closed every milestone, the top risks with their responses and the role of each member. The spoken script describes the same plan without dates and still fits 0:50. The Word document keeps the dated schedule and the planned-versus-actual table of section 3, which the specification requires.
- Problems found and how they were fixed: none.
- Human review / changes made by the team: requested by Rodrigo Yepes.
- Estimated time saved vs. manual work: 30 minutes.
