/**
 * Builds deliverables/OnBoard_Documentation.docx (CLAUDE.md section 15): the documentation
 * package with the 8 documents required by the course, generated from real repository data
 * (test reports, coverage, axe results, git history, AI log, traceability, screenshots, diagrams).
 *
 * Usage: npm run build:docx
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  AlignmentType,
  Document,
  Footer,
  Header,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  TableOfContents,
  TextRun,
} from "docx";
import {
  ACCENT,
  type Block,
  NAVY,
  bullets,
  code,
  figure,
  headings,
  h1,
  h2,
  h3,
  numbered,
  p,
  placeholder,
  resetNumbering,
  rich,
  table,
} from "./lib/docx-helpers";
import {
  FUNCTIONAL,
  MILESTONES,
  NON_FUNCTIONAL,
  PROJECT,
  ROOT,
  aiLog,
  asset,
  axe,
  axeSeriousCritical,
  axeTotal,
  ci,
  ciGreen,
  codeStats,
  commits,
  coverage,
  coveragePct,
  defects,
  installedVersion,
  milestoneCommit,
  perf,
  repoTree,
  testTotals,
  tests,
  testsFor,
  timeSaved,
  traceabilityRows,
} from "./lib/data";

const OUTPUT = path.join(ROOT, "deliverables", "OnBoard_Documentation.docx");
const shot = (name: string) => asset("docs", "screenshots", `${name}.png`);
const diagram = (name: string) => asset("docs", "architecture", `${name}.png`);
const pct = (n: number) => `${n.toFixed(2)} %`;
const today = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const REQUIREMENT_IDS = [...FUNCTIONAL.map((r) => r[0]), ...NON_FUNCTIONAL.map((r) => r[0])];

// ============================================================ cover and table of contents

function cover(): Block[] {
  const line = (text: string, size: number, opts: { bold?: boolean; color?: string; after?: number } = {}) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: opts.after ?? 120 },
      children: [new TextRun({ text, size, bold: opts.bold, color: opts.color ?? NAVY })],
    });
  return [
    new Paragraph({ spacing: { before: 2400 }, children: [] }),
    line("OnBoard — Access Lifecycle Manager", 52, { bold: true, after: 240 }),
    line(PROJECT.subtitle, 32, { color: ACCENT, after: 600 }),
    line("Documentation package", 28, { bold: true, after: 120 }),
    line(
      "Business Case · Requirements Specification · Project Plan · Logical Architecture · Physical Architecture · Testing Report · User Guide · Use of AI Tools",
      20,
      { color: "475569", after: 1200 },
    ),
    line(`Course: ${PROJECT.course}`, 24),
    line(PROJECT.degree, 22, { color: "475569" }),
    line(PROJECT.university, 24),
    line(PROJECT.year, 22, { after: 600 }),
    line("Team", 24, { bold: true }),
    ...PROJECT.team.map((member) => line(member, 22)),
    new Paragraph({ spacing: { after: 600 }, children: [] }),
    line(`Date: ${today}`, 22),
    line(`Repository: ${PROJECT.repoUrl}`, 22, { color: ACCENT }),
  ];
}

/**
 * Table of contents: a real Word TOC field, written with its entries and, when the layout could be measured, their page
 * numbers already filled in, so it is complete when the document is opened (F9 in Word still updates it).
 */
function contents(pages: ReadonlyMap<string, number> | null): (Block | TableOfContents)[] {
  const note = pages
    ? "The page numbers were filled in when the document was generated. After editing the document, right-click the table and choose **Update Field** (or press F9) to refresh them."
    : "Note: the table of contents is a Word field. If the page numbers are missing, right-click it and choose **Update Field** (or press F9). Word may ask to update fields when the document is opened; answer Yes.";
  return [
    new Paragraph({
      pageBreakBefore: true,
      spacing: { after: 240 },
      children: [new TextRun({ text: "Table of Contents", bold: true, size: 32, color: NAVY })],
    }),
    p(note, { italic: true }),
    new TableOfContents("Table of Contents", {
      hyperlink: true,
      headingStyleRange: "1-3",
      beginDirty: pages === null,
      cachedEntries: headings.map((h) => ({
        title: h.title,
        level: h.level,
        href: h.bookmark,
        // Placeholder "0" while measuring, so an entry line never looks exactly like its heading.
        page: pages ? pages.get(h.bookmark) : 0,
      })),
    }),
  ];
}

// ============================================================ 1. Business case

function businessCase(): Block[] {
  return [
    h1("1. Business Case"),
    h2("1.1 Problem"),
    p(
      "When employees join a company, getting all their accesses (email, VPN, chat, project tools, code repositories) takes days and is usually coordinated by email or spreadsheets. When employees leave, some accesses are forgotten and never revoked. These **orphaned accounts** are a well-known security risk: former employees, or attackers using their credentials, can still reach company systems.",
    ),
    p(
      "Small and medium-sized companies usually have no dedicated identity team and no affordable tool to control this lifecycle. The result is slow onboarding (lost productivity on the first days), inconsistent offboarding (security exposure) and no evidence for auditors that access was removed on time.",
    ),
    h2("1.2 Target users"),
    ...table(
      "Target users and their needs",
      ["User", "Need"],
      [
        ["**HR staff**", "Register joiners and leavers once, and see the progress of their accesses."],
        ["**IT staff**", "A single queue of access grants and revocations to execute, with clear status."],
        ["**Security / IT manager**", "Evidence that no orphaned access exists and an audit trail for compliance (e.g. ISO/IEC 27001 access control requirements)."],
        ["**Target organisation**", "SMEs of roughly 20–500 employees without an identity governance platform."],
      ],
      [1, 3],
    ),
    h2("1.3 Alternatives analysis"),
    p("The alternatives are described as categories; no specific vendors or prices are compared."),
    ...table(
      "Alternatives analysis",
      ["Alternative", "Pros", "Cons"],
      [
        ["A. Manual process (email, spreadsheets, checklists)", "Free, flexible", "Error-prone, no alerts, no audit trail, depends on individuals"],
        ["B. HR software suites with onboarding modules", "Good for HR paperwork", "Weak tracking of IT access revocation; licence cost"],
        ["C. Enterprise identity governance (IGA) platforms", "Full automation and compliance", "Expensive, complex, long implementation; oversized for SMEs"],
        [
          "**D. OnBoard (proposed)**",
          "Focused on the access lifecycle, orphaned-access alerts, audit trail, real automation for GitHub, low cost, quick to adopt",
          "MVP automates only GitHub; other systems are tracked as manual tasks",
        ],
      ],
      [2, 2, 2],
    ),
    h2("1.4 Value proposition"),
    p(
      "“For SMEs without an identity team, OnBoard makes sure every employee gets the right access on day one and loses all of it on their last day — with alerts when something is forgotten and an audit trail to prove it.”",
      { italic: true, align: "center" },
    ),
    h2("1.5 Innovation"),
    p("OnBoard is not a new category of product; its innovation lies in how it applies identity governance ideas to small companies and in how it was built:"),
    ...bullets([
      "**Focus on the access lifecycle, not on HR paperwork:** the unit of work is the access task per system, so every grant has a matching revocation when the employee leaves.",
      "**Proactive detection of orphaned access:** a revocation still open N days after the end date becomes a red alert, instead of being discovered in an audit months later.",
      "**Evidence by design:** the audit log is insert-only at the database level and exportable as CSV, which turns daily work into compliance evidence (ISO/IEC 27001 access control).",
      "**Real automation with a safe fallback:** GitHub access is granted and removed through the API; failures never block the process (mock mode, readable errors, retry), and the same connector interface allows new systems.",
      "**AI-first engineering:** the product was specified in a single document with requirement IDs and built by an AI coding agent under automated quality gates, with full traceability from requirement to test (section 8).",
    ]),
    h2("1.6 MVP scope"),
    ...table(
      "MVP scope",
      ["In scope (MVP)", "Out of scope (roadmap)"],
      [
        [
          "Login with roles; systems catalog; role templates; onboarding with generated GRANT tasks; IT task queue; offboarding with generated REVOKE tasks; automatic status transitions; orphaned access alerts; dashboard; real GitHub repository access automation (with mock mode); audit log with CSV export.",
          "Integrations with email/VPN/SSO providers; email/Slack notifications; HR system import; multi-company (multi-tenant) SaaS; mobile app.",
        ],
      ],
      [1, 1],
    ),
    h2("1.7 Success criteria"),
    p("Status values are taken from the latest real runs (see the Testing Report, section 6)."),
    ...table(
      "Measurable success criteria and current status",
      ["#", "Criterion", "Status at the time of writing"],
      [
        ["1", "All 10 functional requirements demonstrated working in the final demo", `All 10 FRs covered by passing automated tests (${testTotals.passed}/${testTotals.all.length}); the demo is presented in the pitch on 21 Dec 2026 with screenshots of the running application (slides 8–11)`],
        ["2", "CI pipeline green on `main`", ciGreen && ci ? `Green: run of ${ci.date} on commit \`${ci.commit}\` (all steps passed)` : "Pipeline defined in `.github/workflows/ci.yml`; no run on `main` recorded yet"],
        ["3", "≥ 80 % line coverage on the domain layer", `${pct(coveragePct("lines"))} lines on \`src/domain\``],
        ["4", "0 serious/critical accessibility violations on key pages (axe)", `${axeSeriousCritical} serious/critical (${axeTotal} in total) on ${axe.length} page states`],
        ["5", "Pitch delivered within 10 minutes with a live demo", "Pitch scheduled for Monday 21 December 2026 (deck timed at 10:00; the demo is shown with screenshots of the real application)"],
      ],
      [0.4, 3, 3.6],
    ),
    h2("1.8 Business model"),
    p(
      "OnBoard is designed as a **SaaS subscription priced per active employee per month**. The price scales with the size of the customer, which matches the target segment (20–500 employees) and keeps the entry cost low compared with enterprise identity platforms. No exact figures are defined at this stage; the model is presented as a direction for a future business plan.",
    ),
    ...bullets([
      "**Roadmap 1:** connectors for Google Workspace, Microsoft 365 and Slack (more automated systems beyond GitHub).",
      "**Roadmap 2:** email and chat notifications to IT and HR.",
      "**Roadmap 3:** import of joiners and leavers from HR systems.",
      "**Roadmap 4:** multi-tenant SaaS (several companies on one deployment).",
      "**Roadmap 5:** periodic access reviews (recertification campaigns).",
    ]),
    h2("1.9 Agentic tools and skills used"),
    ...table(
      "Agentic tools used in the project",
      ["Tool", "Use in the project"],
      [
        ["Claude (chat)", "Ideation, business case, requirements, architecture decisions and the project specification (`CLAUDE.md`)."],
        ["Claude Code (AI coding agent)", "Implementation, tests, CI pipeline, diagrams, documentation and presentation generation, guided by `CLAUDE.md`."],
        ["GitHub + GitHub Actions", "Version control and automated CI."],
        ["Vitest, Playwright, axe-core", "Automated testing and validation, generated and run by the agent."],
      ],
      [1.3, 3],
    ),
    p(
      "Skills applied by the team: requirements engineering with stable IDs (FR/NFR), writing a precise specification for an AI agent, reviewing AI-generated code, test-driven verification against the V-Model, and DevOps basics (CI, containers). Section 8 describes the AI workflow and its measured benefits.",
    ),
  ];
}

// ============================================================ 2. Requirements

const USER_STORIES: [string, string, string, string][] = [
  ["US-01", "FR-01", "As an **HR, IT or security user**, I want to log in with my email and password so that I only see and do what my role allows.", "Given valid credentials, When I log in, Then I see the dashboard and a sidebar with only my role's pages.\nGiven an IT user, When they open `/admin/systems`, Then access is denied (forbidden page)."],
  ["US-02", "FR-02", "As a **security admin**, I want to create, edit and deactivate systems so that the catalog reflects the tools the company uses.", "Given I am admin, When I create the system “Figma” of type MANUAL, Then it appears in the catalog and `SYSTEM_CREATED` is audited.\nGiven a deactivated system, When an employee is onboarded, Then no task is generated for it."],
  ["US-03", "FR-03", "As a **security admin**, I want to define role templates so that each job role gets a consistent set of systems.", "Given I am admin, When I create the template “Designer” with Email and Slack, Then HR can select it when registering an employee."],
  ["US-04", "FR-04", "As an **HR user**, I want to register a new employee with a role template so that all their access requests are created at once.", "Given the Developer template has 5 systems, When I register Ana with start date D, Then 5 GRANT tasks are created due on D and Ana is ONBOARDING.\nGiven an email already registered, When I submit, Then an error is shown and nothing is created."],
  ["US-05", "FR-05", "As an **IT user**, I want a filterable task queue so that I can work through grants and revocations efficiently.", "Given open tasks, When I filter by type REVOKE and system VPN, Then only those tasks are listed.\nGiven a pending task, When I mark it FAILED without a note, Then the action is rejected; with a note, Then the task is FAILED and the note is stored."],
  ["US-06", "FR-04, FR-05", "As an **HR user**, I want the employee status to change automatically so that I can trust it without updating it by hand.", "Given an ONBOARDING employee, When IT completes the last GRANT task, Then the employee becomes ACTIVE.\nGiven an OFFBOARDING employee, When the last REVOKE task is DONE, Then the employee becomes OFFBOARDED."],
  ["US-07", "FR-06", "As an **HR user**, I want to offboard an employee with an end date so that every granted access is revoked.", "Given an ACTIVE employee with 5 DONE grants, When I offboard with end date E, Then 5 REVOKE tasks are created due on E and the employee is OFFBOARDING.\nGiven an end date before the start date, When I submit, Then the request is rejected."],
  ["US-08", "FR-07", "As an **IT user**, I want GitHub access to be granted and revoked automatically so that I do not have to do it manually.", "Given a system of type AUTOMATED_GITHUB and an employee with a GitHub username, When they are onboarded, Then the GitHub GRANT task is DONE automatically.\nGiven the GitHub API fails, When the task runs, Then it is FAILED with a readable error and a Retry button is available.\nGiven a failed GitHub task caused by a wrong username, When HR corrects the username, Then the task is retried automatically."],
  ["US-09", "FR-08", "As a **security admin**, I want to be alerted about revocations that are overdue so that orphaned accounts are removed.", "Given a threshold of 3 days and a REVOKE task PENDING 5 days after the end date, When I open the dashboard, Then a red alert lists it.\nGiven I change the threshold to 7 days, Then the task is no longer flagged."],
  ["US-10", "FR-09", "As a **security admin**, I want an audit log that I can filter and export so that I can prove to auditors what happened.", "Given actions were performed, When I filter by action, Then only matching entries are shown.\nWhen I click Export CSV, Then a CSV file is downloaded and the export itself is audited.\nThere is no way to edit or delete entries in the application."],
  ["US-11", "FR-10", "As a **user of any role**, I want a dashboard with the KPIs relevant to my role so that I know what needs attention.", "Given I am HR, When I open the dashboard, Then I see employee KPIs (active, onboarding, offboarding).\nGiven I am IT, Then I see task KPIs (pending, overdue, failed).\nGiven I am admin, Then I see all KPIs including orphaned accesses."],
];

function ucTable(id: string, rows: [string, string][]): Block[] {
  return table(id, ["Field", "Description"], rows.map(([a, b]) => [`**${a}**`, b]), [1, 4]);
}

function vModelRows(): string[][] {
  const acceptance: Record<string, string> = {
    "FR-01": "Demo steps 1–4 (log in per role)",
    "FR-04": "Demo step 1",
    "FR-05": "Demo step 2",
    "FR-06": "Demo step 3",
    "FR-07": "Demo steps 1 and 3 (real GitHub)",
    "FR-08": "Demo step 4",
    "FR-09": "Demo step 4",
    "FR-10": "Demo step 4",
    "FR-02": "Shown in the admin tour",
    "FR-03": "Shown in the admin tour",
    "NFR-02": perf ? "Performance check script" : "Stretch — not measured",
    "NFR-04": "CI coverage gate",
    "NFR-06": "Docker Compose start",
  };
  return REQUIREMENT_IDS.map((id) => {
    const t = testsFor(id);
    const count = (level: string) => {
      const n = t.filter((x) => x.level === level).length;
      return n > 0 ? `✓ (${n})` : "—";
    };
    let unit = count("Unit");
    if (id === "NFR-04") unit = `Coverage gate: ${pct(coveragePct("lines"))}`;
    let system = count("E2E");
    if (id === "NFR-06") system = "Manual: Docker image built and smoke-tested";
    if (id === "NFR-02") system = perf ? "Perf check (see 5.5)" : "Not measured";
    return [id, unit, count("Integration"), system, acceptance[id] ?? "Pitch review"];
  });
}

function requirements(): Block[] {
  return [
    h1("2. Requirements Specification"),
    h2("2.1 Stakeholders and roles"),
    ...table(
      "Stakeholders",
      ["Stakeholder", "Interest", "System role"],
      [
        ["HR staff", "Fast, complete onboarding and offboarding", "`HR`"],
        ["IT staff", "A clear queue of access work; less manual GitHub work", "`IT`"],
        ["Security / IT manager", "No orphaned access; audit evidence (ISO/IEC 27001, GDPR)", "`SECURITY_ADMIN`"],
        ["Employees (joiners and leavers)", "Productive from day one; personal data handled correctly", "— (data subjects)"],
        ["Course instructors", "A functional MVP, documentation and pitch that meet the checkpoint", "— (evaluators)"],
        ["Project team", "Deliver on time with AI assistance", "—"],
      ],
      [1.4, 2.6, 1.2],
    ),
    ...table(
      "Roles and permissions (enforced server-side)",
      ["Role", "Can do"],
      [
        ["`HR`", "Create employees, start onboarding, start offboarding, view employees and their progress"],
        ["`IT`", "View the task queue, complete tasks, mark tasks as failed with notes, retry automated tasks"],
        ["`SECURITY_ADMIN`", "Everything above, plus manage the systems catalog, role templates and settings, and view the audit log and alerts"],
      ],
      [1, 4],
    ),
    h2("2.2 Functional requirements"),
    ...table("Functional requirements", ["ID", "Priority", "Requirement"], FUNCTIONAL.map((r) => [...r]), [0.8, 0.8, 5]),
    p("Employee status rules (computed by domain logic, never set directly from the UI):"),
    ...bullets([
      "New employee → `ONBOARDING`; all GRANT tasks `DONE` → `ACTIVE`.",
      "Offboarding started → `OFFBOARDING`; all REVOKE tasks `DONE` → `OFFBOARDED`.",
    ]),
    h2("2.3 Non-functional requirements"),
    ...table("Non-functional requirements", ["ID", "Requirement (measurable)", "Verification"], NON_FUNCTIONAL.map((r) => [...r]), [0.8, 4.2, 1.6]),
    h2("2.4 User stories"),
    p("Every functional requirement has at least one user story. Acceptance criteria use the Given/When/Then format."),
    ...table("User stories with acceptance criteria", ["ID", "FR", "User story", "Acceptance criteria"], USER_STORIES.map((s) => [...s]), [0.6, 0.7, 2.4, 3.6], 17),
    h2("2.5 Use cases"),
    ...ucTable("UC-01 Onboard employee", [
      ["Actor", "HR user (primary); IT user and GitHub API (secondary)"],
      ["Preconditions", "HR user is logged in; the role template and its systems exist and are active."],
      ["Main flow", "1. HR opens Employees → Register employee.\n2. HR enters name, email, department, role template, start date and optional GitHub username.\n3. The system validates the data and creates the employee with status ONBOARDING.\n4. The system generates one GRANT task per active system of the template, due on the start date.\n5. For AUTOMATED_GITHUB systems, the system invites the GitHub username to the demo repository and marks the task DONE.\n6. The system records the actions in the audit log and shows the employee page."],
      ["Alternative flows", "3a. Invalid data or duplicate email: an error is shown; nothing is created.\n5a. No GitHub username, or a wrong one: the automated task is FAILED with a readable error; HR corrects the username on the employee page and the task is retried automatically.\n5b. GitHub API error: the task is FAILED with a readable error; IT can retry later (UC-02)."],
      ["Postconditions", "Employee exists (ONBOARDING, or ACTIVE if every task completed); tasks and audit entries are stored."],
    ]),
    ...ucTable("UC-02 Complete access task", [
      ["Actor", "IT user"],
      ["Preconditions", "IT user is logged in; there are PENDING or FAILED tasks."],
      ["Main flow", "1. IT opens the task queue (default filter: open tasks).\n2. IT filters by status, type, system or employee.\n3. IT performs the access change in the target system and clicks Done.\n4. The system marks the task DONE, stores who completed it and when, and records the action in the audit log.\n5. The system recomputes the employee status (e.g. ONBOARDING → ACTIVE)."],
      ["Alternative flows", "3a. The change cannot be made: IT clicks Failed with a mandatory note; the task becomes FAILED.\n3b. Automated GitHub task: IT clicks Retry; the connector is called again."],
      ["Postconditions", "Task is DONE or FAILED; the employee status is consistent with its tasks; audit entries exist."],
    ]),
    ...ucTable("UC-03 Offboard employee", [
      ["Actor", "HR user (primary); GitHub API (secondary)"],
      ["Preconditions", "The employee is ONBOARDING or ACTIVE."],
      ["Main flow", "1. HR opens the employee page and enters the end date.\n2. The system cancels GRANT tasks that are still open and audits the cancellation.\n3. The system generates one REVOKE task for every system whose GRANT task is DONE, due on the end date.\n4. The employee becomes OFFBOARDING.\n5. For GitHub, the system cancels any pending invitation and removes the collaborator; the task becomes DONE.\n6. When all REVOKE tasks are DONE, the employee becomes OFFBOARDED."],
      ["Alternative flows", "1a. End date before start date: rejected.\n5a. GitHub API error: the REVOKE task is FAILED and can be retried; if it stays open past the threshold it becomes an orphaned access (UC-04)."],
      ["Postconditions", "REVOKE tasks exist for every granted system; the actions are audited."],
    ]),
    ...ucTable("UC-04 Review orphaned access", [
      ["Actor", "Security admin"],
      ["Preconditions", "Admin is logged in; the orphan threshold N is configured (default 3 days)."],
      ["Main flow", "1. Admin opens the dashboard.\n2. The system lists every REVOKE task still PENDING or FAILED more than N days after the employee's end date, in a red alert.\n3. Admin follows up with IT, checks the audit log for the employee and exports it as CSV as evidence."],
      ["Alternative flows", "2a. No orphaned access: the alert is not shown and the KPI shows 0.\n3a. Admin changes N in Settings; the change is audited and the list is recomputed."],
      ["Postconditions", "Orphaned accesses are visible and traceable until IT completes the revocation."],
    ]),
    h2("2.6 V-Model traceability"),
    p(
      "Each requirement is verified at one or more levels of the V-Model. The numbers in brackets are the automated tests whose suite name contains the requirement ID (counted from the latest real run). Acceptance is the demo of section 17 of the specification (backup video and pitch slides 8–11).",
    ),
    ...table("V-Model verification levels per requirement", ["Requirement", "Unit", "Integration", "System (E2E)", "Acceptance"], vModelRows(), [0.9, 1.2, 1, 1.6, 1.8], 17),
  ];
}

// ============================================================ 3. Project plan

function plannedVsActual(): string[][] {
  return MILESTONES.map((m) => {
    const c = milestoneCommit(m);
    return [
      m.id,
      m.title,
      m.planned,
      c ? `${c.date.slice(0, 10)} (commit \`${c.hash}\`)` : m.id === "Stretch" ? "Not done" : "In progress when this document was generated",
      c ? (m.id === "Stretch" ? "Optional item completed" : "Completed ahead of plan") : m.id === "Stretch" ? "Optional item" : "Pending",
    ];
  });
}

function projectPlan(): Block[] {
  const risks: [string, string, number, number, string, string][] = [
    ["R1", "Very short timeline (4 days)", 4, 5, "Strict MVP scope, milestones, stretch items cut first", "Rodrigo Yepes Rubio"],
    ["R2", "AI usage limits interrupt development", 3, 4, "Split work into sessions; teammates continue with their own tools", "Rodrigo Yepes Rubio"],
    ["R3", "GitHub API or token problems during the demo", 3, 4, "Demo runs in mock mode (team decision, 18 Dec); backup video", "Rodrigo Yepes Rubio"],
    ["R4", "Third team member not confirmed", 3, 2, "Roles reassigned between confirmed members (closed: Javier Gómez joined the team)", "Rodrigo Yepes Rubio"],
    ["R5", "Defects in AI-generated code", 3, 4, "Automated tests, CI, human review of each milestone", "Gabriel Hernanz"],
    ["R6", "Live demo failure", 2, 5, "Demo presented with screenshots of the real app (team decision, 21 Dec); backup video", "Javier Gómez"],
  ];
  return [
    h1("3. Project Plan"),
    h2("3.1 Approach"),
    p(
      "The project is **time-boxed** (four working days, 17–20 December 2026, with the pitch on 21 December), **milestone-driven** (six milestones with a fixed checklist) and **AI-assisted**: the team wrote a complete specification (`CLAUDE.md`) with the help of Claude (chat), and the AI coding agent Claude Code implemented it milestone by milestone. At the end of every milestone the agent ran lint, type-check and all tests, updated the traceability matrix and the AI log, committed and pushed. The team reviews each milestone (human in the loop).",
    ),
    p(
      "Scope is controlled with MoSCoW priorities (Must/Should in the requirements, a separate Stretch item for NFR-02). If time runs short, stretch items are cut first (risk R1).",
    ),
    h2("3.2 Work breakdown structure (WBS)"),
    p(
      "The work is decomposed into six work packages. Figure 1 shows the hierarchy and the table below lists the main deliverables and the owner of each package.",
    ),
    ...figure(diagram("wbs"), "Work breakdown structure (WBS)", 16, 9),
    ...table(
      "Work breakdown structure",
      ["WBS", "Work package", "Main deliverables", "Owner"],
      [
        ["1", "Project management", "`CLAUDE.md` specification, milestone checklists, risk register", "Rodrigo Yepes Rubio"],
        ["2", "Analysis & design", "Business case, FR/NFR, user stories, use cases, architecture, data model", "Rodrigo Yepes Rubio"],
        ["3.1", "Development M1", "Scaffold, data model, auth, RBAC, catalog admin (FR-01–03)", "Rodrigo Yepes Rubio (AI-assisted)"],
        ["3.2", "Development M2", "Employee lifecycle, task queue, orphan alerts, dashboard (FR-04–06, FR-08, FR-10)", "Rodrigo Yepes Rubio (AI-assisted)"],
        ["3.3", "Development M3", "GitHub connector, retry, audit log, CSV export (FR-07, FR-09)", "Rodrigo Yepes Rubio (AI-assisted)"],
        ["3.4", "Development M4", "Docker, reports, diagrams, backup video", "Rodrigo Yepes Rubio (AI-assisted)"],
        ["4", "Testing", "Unit, integration, E2E, axe, CI workflow, test reports", "Gabriel Hernanz"],
        ["5", "Documentation", "README, traceability, AI log, this document", "Gabriel Hernanz"],
        ["6", "Pitch", "Slide deck, pitch script, demo rehearsal", "Javier Gómez"],
      ],
      [0.5, 1.4, 3.4, 1.6],
    ),
    h2("3.3 Schedule and milestones"),
    ...table(
      "Planned schedule (December 2026)",
      ["Milestone", "Planned date", "Scope", "Requirements"],
      MILESTONES.map((m) => [m.id, m.planned, m.title, m.covers]),
      [0.8, 1.6, 3, 1.6],
    ),
    ...figure(diagram("schedule-gantt"), "Planned schedule as a Gantt chart (17–21 December 2026)", 16, 8),
    p("Key dates: work starts on **Thursday 17 December 2026**; the final 10-minute pitch is on **Monday 21 December 2026**. The milestones are sequential: each one starts when the checklist of the previous one is complete, so the critical path is M1 → M2 → M3 → M4 → M5 → M6 → pitch. The actual dates are compared with this plan in section 3.7."),
    h2("3.4 Responsibilities (RACI)"),
    p("R = Responsible, A = Accountable, C = Consulted, I = Informed. The assignments can be adjusted by the team."),
    ...table(
      "RACI matrix",
      ["Activity", "Rodrigo Yepes Rubio\n(Project lead, lead developer)", "Gabriel Hernanz\n(QA, testing, doc review)", "Javier Gómez\n(UX review, pitch prep)"],
      [
        ["Specification (CLAUDE.md)", "A / R", "C", "C"],
        ["AI-assisted development (M1–M4)", "A / R", "C", "I"],
        ["Testing and quality review", "A", "R", "C"],
        ["UX and accessibility review", "A", "C", "R"],
        ["Documentation package (M5)", "A / R", "R (review)", "C"],
        ["Pitch deck and script (M6)", "A", "C", "R"],
        ["Live demo", "R", "C", "R"],
        ["Risk management", "A / R", "C", "I"],
      ],
      [2.2, 1.6, 1.6, 1.6],
    ),
    h2("3.5 Risk register"),
    p("Score = Probability × Impact (1–25). Risks with a score ≥ 12 are monitored at every milestone review."),
    ...table(
      "Risk register",
      ["ID", "Risk", "P", "I", "Score", "Response", "Owner"],
      risks.map(([id, risk, pr, im, resp, owner]) => [id, risk, String(pr), String(im), `**${pr * im}**`, resp, owner]),
      [0.5, 2, 0.35, 0.35, 0.55, 2.6, 1.4],
    ),
    p(
      "Risk status at the time of writing: R1 was mitigated (milestones M1–M4 were completed on the first day); R3 is mitigated (the demo runs in mock mode, so it needs no token or network); R4 is closed (the third member, Javier Gómez, was confirmed); R5 is mitigated by the test suite (see section 6); R6 is mitigated: the demo is presented with screenshots of the running application (slides 8–11), and the backup video shows the same steps.",
    ),
    h2("3.6 Tools and communication"),
    ...table(
      "Tools and communication channels",
      ["Purpose", "Tool"],
      [
        ["Specification and planning", "`CLAUDE.md` in the repository; Claude (chat)"],
        ["Implementation", "Claude Code working on a development branch"],
        ["Version control and review", "GitHub (branch, commits following Conventional Commits with requirement IDs)"],
        ["Continuous integration", "GitHub Actions (`.github/workflows/ci.yml`)"],
        ["Progress tracking", "Milestone reports, `docs/ai-log.md`, `docs/traceability.md`"],
        ["Team communication", "A WhatsApp group for day-to-day coordination, plus short video calls of about 20 minutes every two days during the week and a half of the project (from preparing the specification to the pitch) to review the milestone reports produced by the agent and agree on the next steps. Decisions that changed the scope were discussed together before telling the agent."],
      ],
      [1.5, 3.5],
    ),
    h2("3.7 Planned vs actual"),
    p("The actual dates come from the git history of the repository (commit timestamps, UTC)."),
    ...table("Planned vs actual", ["Milestone", "Scope", "Planned", "Actual (git)", "Deviation"], plannedVsActual(), [0.95, 2.3, 1.3, 2, 1.2]),
    p(
      `The repository contains ${commits.length} commits at generation time. The development milestones finished earlier than planned because the AI agent produced the code, tests and reports within hours; the time gained is used for human review, testing and pitch rehearsal.`,
    ),
    p(
      "**Team comment.** We planned four days, but the agent finished the development milestones on the first two days (17–18 December). We did not use the extra time to add features: we kept the MVP scope fixed and spent it on what the AI cannot do for us — reviewing the code and the documents, testing the application ourselves and rehearsing the pitch. On 18 December we decided to run the demo in mock mode, so that it does not depend on a GitHub token or on the network, and on the day of the pitch we decided to present it with screenshots of the running application, one slide per step, so that a ten-minute pitch does not depend on a laptop or a live database. In our view the main deviation is a positive one, but it also showed us that with AI the bottleneck moves from writing code to reviewing it.",
    ),
  ];
}

// ============================================================ 4. Logical architecture

function logicalArchitecture(): Block[] {
  return [
    h1("4. Logical Architecture Document"),
    h2("4.1 Architectural style and rationale"),
    p(
      "OnBoard follows a **layered architecture inspired by Boundary–Control–Entity (BCE)**. The boundary layer (pages, server actions, route handlers and UI components) only validates input, checks permissions and calls services. The control layer (domain services) contains all business rules, and the entity layer contains the domain types. Infrastructure adapters (database, GitHub, session) implement interfaces (ports) defined by the domain.",
    ),
    ...bullets([
      "**Testability:** the domain (`src/domain`) has no Next.js, Prisma or Octokit imports, so it is tested with in-memory fakes; this is why line coverage on the domain is " + pct(coveragePct("lines")) + ".",
      "**Replaceable integrations:** the `AccessConnector` interface (`grant(username)`, `revoke(username)`) is implemented by a real GitHub connector and a mock; new connectors (Google Workspace, Microsoft 365) can be added without touching the domain.",
      "**Explainability:** each layer has one responsibility, which makes the code easy to defend for a small team.",
      "**Reads and writes separated:** pages read through query functions (`src/infra/db/queries.ts`); every change goes through a domain service inside a database transaction (unit of work).",
    ]),
    h2("4.2 Components and services"),
    ...table(
      "Components and services",
      ["Component", "Layer", "Responsibility", "FRs"],
      [
        ["Login page and session actions (`src/app/login`)", "Boundary", "Login form, logout, session cookie", "FR-01"],
        ["Dashboard (`src/app/(app)/dashboard`)", "Boundary", "Role-aware KPIs, orphaned access alert", "FR-08, FR-10"],
        ["Employee pages and actions", "Boundary", "Register, view and offboard employees", "FR-04, FR-06"],
        ["Task queue page and actions", "Boundary", "Filters, mark done/failed, retry automation", "FR-05, FR-07"],
        ["Admin pages and CSV route", "Boundary", "Systems, templates, settings, audit log, CSV export", "FR-02, FR-03, FR-08, FR-09"],
        ["UI components (`src/components`)", "Boundary", "Sidebar by role, status badges (colour + text), forms", "FR-01, NFR-05"],
        ["RBAC (`domain/rbac`)", "Control", "Permission matrix per role, used by pages and actions", "FR-01, NFR-01"],
        ["Login service (`domain/auth`)", "Control", "Credential check (bcrypt), login/logout audit", "FR-01"],
        ["Catalog and settings services", "Control", "Systems, templates, orphan threshold", "FR-02, FR-03, FR-08"],
        ["Lifecycle service (`domain/employees`)", "Control", "Onboarding, offboarding, status transitions", "FR-04, FR-06"],
        ["Task generation and task service (`domain/tasks`)", "Control", "GRANT/REVOKE generation, completion rules, automation, retry", "FR-04–FR-07"],
        ["Orphan detection (`domain/alerts`)", "Control", "Orphaned access rule with threshold N", "FR-08"],
        ["Audit (`domain/audit`)", "Control", "Audit events, secret redaction, CSV export", "FR-09, NFR-07"],
        ["Domain types and ports", "Entity", "Records, repository interfaces, `UnitOfWork`, `AccessConnector`", "All"],
        ["Prisma repositories, unit of work, queries (`infra/db`)", "Infrastructure", "Persistence and read models on SQLite", "All"],
        ["GitHub connectors (`infra/github`)", "Infrastructure", "Real (Octokit) and mock connector, error mapping", "FR-07, NFR-03"],
        ["Session (`infra/session`)", "Infrastructure", "iron-session cookie, current user, `authorize`", "FR-01, NFR-01"],
      ],
      [2.4, 1, 2.6, 1.1],
      17,
    ),
    ...figure(diagram("component-diagram"), "Component diagram (BCE layers, connector and GitHub API)", 16, 12),
    h2("4.3 Business processes and data flows"),
    p(
      "**Onboarding (Figure 4).** HR registers the employee with a role template. The domain generates one GRANT task per active system of the template. Manual tasks go to the IT queue; the GitHub task is executed immediately by the connector. When every GRANT task is DONE, the employee becomes ACTIVE. Every step writes an audit entry.",
    ),
    ...figure(diagram("onboarding-process"), "Onboarding business process", 9, 19),
    p(
      "**Offboarding (Figure 5).** HR enters the end date. Open GRANT tasks are cancelled, and one REVOKE task is generated for each system whose GRANT task was DONE. The GitHub revocation runs automatically. If a REVOKE task is still PENDING or FAILED more than N days after the end date, it is flagged as orphaned access on the admin dashboard until IT completes it; then the employee becomes OFFBOARDED.",
    ),
    ...figure(diagram("offboarding-process"), "Offboarding business process", 9, 19),
    h2("4.4 Sequence: onboarding with GitHub automation"),
    p(
      "Figure 6 shows the interaction for FR-04 and FR-07. The external GitHub call is made **outside** the database transaction, so a slow or failing API never keeps a transaction open; its result is then stored in a second short transaction (task DONE or FAILED, plus audit entry).",
    ),
    ...figure(diagram("sequence-onboarding"), "Sequence diagram — onboarding with GitHub automation", 16, 19),
    h2("4.5 Information model"),
    ...figure(diagram("er-diagram"), "Entity–relationship diagram", 16, 16),
    ...table(
      "Entity dictionary",
      ["Entity", "Key attributes", "Relationships", "Data sensitivity"],
      [
        ["User", "id, name, email (unique), passwordHash, role, active", "1:N AccessTask (completed by); 1:N AuditLog (actor)", "Personal data; password stored only as bcrypt hash"],
        ["System", "id, name (unique), description, type (MANUAL | AUTOMATED_GITHUB), active", "N:M RoleTemplate; 1:N AccessTask", "Internal configuration"],
        ["RoleTemplate", "id, name (unique), description", "N:M System; 1:N Employee", "Internal configuration"],
        ["Employee", "id, fullName, email (unique), department, githubUsername?, status, startDate, endDate?", "N:1 RoleTemplate; 1:N AccessTask", "Personal data (GDPR): name, email, username, employment dates"],
        ["AccessTask", "id, type (GRANT | REVOKE), status (PENDING | DONE | FAILED), automated, dueDate, completedAt?, notes?, lastError?", "N:1 Employee; N:1 System; N:1 User (completedBy)", "Access-control evidence"],
        ["AuditLog", "id, timestamp, actorId? (null = system), action, entityType, entityId, details (JSON)", "N:1 User (actor, optional)", "Compliance evidence; insert-only; secrets redacted"],
        ["Setting", "key, value (e.g. `orphanThresholdDays` = 3)", "—", "Configuration"],
      ],
      [1, 2.4, 1.9, 1.9],
      17,
    ),
    p(
      "Personal data is limited to what the process needs (data minimisation): employees' names, work emails, department, optional GitHub username and dates. No special categories of data are stored. In a production deployment the retention period of offboarded employees and audit entries must be defined with the company's data protection officer.",
    ),
    h2("4.6 Integrations and interactions: GitHub REST API"),
    p(
      "The only external integration of the MVP is the GitHub REST API, used through Octokit. Authentication uses a **fine-grained personal access token** with the single permission **Administration: Read and write** on the demo repository only (least privilege). The token is read from an environment variable and never logged or shown in the UI. By decision of the team there is only one repository: the project repository itself is the demo target (in a real company the targets would be the company's own repositories).",
    ),
    ...table(
      "GitHub REST API operations",
      ["Operation", "Endpoint", "Result handling"],
      [
        ["GRANT", "`PUT /repos/{owner}/{repo}/collaborators/{username}` with `permission: pull`", "201 (invitation sent; the task note records the access level GitHub reports) or 204 (already a collaborator) → task DONE"],
        ["REVOKE (1)", "`GET /repos/{owner}/{repo}/invitations`, then `DELETE /repos/{owner}/{repo}/invitations/{id}` for the username", "Cancels a pending invitation if one exists"],
        ["REVOKE (2)", "`DELETE /repos/{owner}/{repo}/collaborators/{username}`", "204 → DONE; 404 “not found” is treated as success (idempotent)"],
      ],
      [1, 3.2, 2.4],
    ),
    ...table(
      "Error mapping (readable messages, token never included)",
      ["Condition", "Message stored in the task"],
      [
        ["HTTP 401", "GitHub rejected the token (invalid or expired). Check GITHUB_TOKEN."],
        ["HTTP 403/429 with rate limit", "GitHub API rate limit exceeded. Please retry later."],
        ["HTTP 403", "The GitHub token lacks permission (needs Administration: Read and write on the repository)."],
        ["HTTP 404", "GitHub user '<username>' or the demo repository was not found."],
        ["HTTP 422", "GitHub rejected the username '<username>' (invalid user or cannot be added as collaborator)."],
        ["HTTP 5xx", "GitHub is unavailable at the moment. Please retry later."],
        ["Network error", "Could not reach GitHub (network error). Please retry later."],
      ],
      [1.4, 4],
    ),
    p(
      "**Access level.** The connector requests the lowest level (`pull`, read-only). GitHub applies the requested level only on organisation-owned repositories; collaborators of a repository owned by a personal account always receive write access. Because the team decided to use its own personal repository as the demo target, the invited teammate gets write access during the demo; in a company the target repositories would belong to an organisation and the read-only level would apply. The task note stores the level that GitHub actually reports, so the audit trail is accurate in both cases.",
    ),
    p(
      "Any failure sets the task to FAILED with the message and records `TASK_AUTOMATION_FAILED` in the audit log; the workflow is never blocked and IT can retry (NFR-03). Without a complete configuration (`GITHUB_MODE=real`, token, owner and repository) the application runs in **mock mode**, which succeeds except for usernames containing `fail` (used to demonstrate failures).",
    ),
  ];
}

// ============================================================ 5. Physical architecture

function physicalArchitecture(): Block[] {
  const v = installedVersion;
  return [
    h1("5. Physical Architecture Document"),
    h2("5.1 Technology stack"),
    p("Versions are the exact versions installed in the repository at generation time."),
    ...table(
      "Technology stack",
      ["Layer", "Technology", "Version", "Justification"],
      [
        ["Web framework", "Next.js (App Router) + React", `${v("next")} / ${v("react")}`, "Server-rendered pages and server actions in one project; RBAC checked on the server"],
        ["Language", "TypeScript (strict)", v("typescript"), "Type safety; fewer defects in AI-generated code"],
        ["Styling", "Tailwind CSS", v("tailwindcss"), "Fast, consistent, responsive UI"],
        ["Database access", "Prisma ORM", v("prisma"), "Typed queries, migrations, easy move to PostgreSQL"],
        ["Database", "SQLite", "(embedded via Prisma)", "Zero-installation database for an MVP and a demo"],
        ["Authentication", "bcryptjs + iron-session", `${v("bcryptjs")} / ${v("iron-session")}`, "Password hashing and encrypted, signed cookies without extra services"],
        ["GitHub integration", "Octokit (`@octokit/rest`)", v("@octokit/rest"), "Official GitHub REST client"],
        ["Validation", "Zod", v("zod"), "Input validation at the boundary"],
        ["Unit/integration tests", "Vitest (V8 coverage)", v("vitest"), "Fast TypeScript tests with coverage thresholds"],
        ["E2E and accessibility", "Playwright + axe-core", `${v("@playwright/test")} / ${v("@axe-core/playwright")}`, "Browser tests, screenshots, video, WCAG checks"],
        ["Code quality", "ESLint (jsx-a11y) + Prettier", `${v("eslint")} / ${v("prettier")}`, "Consistent style, accessibility lint rules"],
        ["CI", "GitHub Actions", "—", "Automated pipeline on every push/PR to main"],
        ["Containers", "Docker + Docker Compose", "Node 22 (Debian bookworm) image", "One-command start (NFR-06)"],
        ["Deliverables", "docx, pptxgenjs, Mermaid CLI", `${v("docx")} / ${v("pptxgenjs")} / ${v("@mermaid-js/mermaid-cli")}`, "Regenerable Word, slides and diagrams"],
      ],
      [1.3, 1.7, 1.4, 2.8],
      17,
    ),
    h2("5.2 Infrastructure and deployment model"),
    p(
      "The MVP runs as a **single Node.js process** (Next.js server) with an embedded SQLite database file. Two deployment options are supported: (1) **local** with `npm run setup` and `npm run dev` on Windows/PowerShell, and (2) **Docker Compose**, which builds a multi-stage image, stores the database in a named volume (`onboard-data`), applies migrations on every start and seeds demo data on the first start. Secrets are provided through a `.env` file that is never committed. Continuous integration runs on GitHub Actions.",
    ),
    ...figure(diagram("deployment-diagram"), "Deployment diagram", 16, 12),
    ...table(
      "Environment variables",
      ["Variable", "Default", "Purpose"],
      [
        ["`DATABASE_URL`", "`file:./dev.db`", "SQLite file, relative to `prisma/` (Docker: `file:/data/onboard.db`)"],
        ["`SESSION_SECRET`", "—", "≥ 32 characters; signs and encrypts the session cookie"],
        ["`COOKIE_SECURE`", "`false`", "Set to `true` when served over HTTPS"],
        ["`GITHUB_MODE`", "`mock`", "`mock` (no API calls) or `real`"],
        ["`GITHUB_TOKEN`", "empty", "Fine-grained token, Administration: Read and write on the demo repository only"],
        ["`GITHUB_OWNER`", "`rodrigoyr2005`", "Owner of the demo repository"],
        ["`GITHUB_DEMO_REPO`", "`UAX-OnBoard`", "Demo repository (this repository)"],
      ],
      [1.5, 1.4, 3.6],
    ),
    p(
      "**CI pipeline** (`.github/workflows/ci.yml`, on push and pull request to `main`): `npm ci` → lint → format check → type-check → Prisma migrate and seed on a fresh SQLite file → Vitest with coverage (fails under 80 % lines on `src/domain`) → `next build` → Playwright E2E in mock mode → upload of test reports as artifacts.",
    ),
    h2("5.3 Database architecture"),
    ...bullets([
      "**Engine:** SQLite through Prisma; 7 tables (`User`, `System`, `RoleTemplate`, `Employee`, `AccessTask`, `AuditLog`, `Setting`) plus the join table for the template–system many-to-many relation.",
      "**Indexes:** `AccessTask(status, type, dueDate)` for the task queue and KPIs, `AccessTask(employeeId)` for the employee page, `AuditLog(timestamp)` for the audit log; unique indexes on user, employee, system and template identifiers.",
      "**Migrations:** versioned Prisma migrations in `prisma/migrations`, applied with `prisma migrate deploy` (also at container start).",
      "**Immutability:** the initial migration adds two SQLite triggers that abort any `UPDATE` or `DELETE` on `AuditLog` (NFR-07), so the audit log is insert-only even outside the application.",
      "**Backup approach:** the database is a single file (Docker: the `onboard-data` volume). Backups are file copies taken while the application is stopped, or SQLite's online backup command; in production, scheduled backups would be handled by the managed database service.",
      "**Path to production:** change the Prisma provider to PostgreSQL and regenerate migrations; the domain and the queries are not affected. The audit-log triggers must be rewritten in PostgreSQL syntax (or replaced by revoking `UPDATE/DELETE` privileges on the table).",
    ]),
    h2("5.4 Security"),
    ...table(
      "Security controls",
      ["Area", "Control", "Requirement"],
      [
        ["Authentication", "Email + password; bcrypt hashes with cost 12; generic error message to avoid user enumeration; failed logins audited", "FR-01, NFR-01"],
        ["Sessions", "iron-session cookie: encrypted and signed, httpOnly, SameSite=Lax, Secure over HTTPS, 8-hour lifetime; the user is reloaded from the database on every request (deactivated users lose access)", "NFR-01"],
        ["Authorisation", "RBAC permission matrix checked server-side in every page (`requirePermission`), server action (`authorize`) and the CSV route", "FR-01, NFR-01"],
        ["Least privilege (GitHub)", "Fine-grained token limited to one repository and one permission; the connector requests the lowest collaborator level (`pull`), see section 4.6", "FR-07"],
        ["Secrets", "Only via environment variables; `.env` is git-ignored; the token is never logged; secret-like keys are redacted from audit details", "NFR-01"],
        ["Input validation", "Zod schemas on every form and query parameter; Prisma parameterised queries (no SQL injection)", "NFR-01"],
        ["Browser protections", "Security headers on every response: `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` (clickjacking), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`; React escapes all output (no raw HTML); server actions only accept same-origin requests (CSRF)", "NFR-01"],
        ["Audit", "Insert-only audit log (database triggers); CSV export protected against spreadsheet formula injection", "FR-09, NFR-07"],
        ["Compliance", "Supports ISO/IEC 27001 access control (provisioning, de-provisioning and review of access rights with evidence) and GDPR principles (minimisation, accountability)", "—"],
      ],
      [1.3, 4.2, 1.1],
      17,
    ),
    p(
      "**Verification.** These controls are tested automatically: an end-to-end suite requests every protected page as an anonymous user and as each role and checks the redirect to the login or the access-denied page, checks the cookie flags, rejects a tampered cookie and checks the security headers (section 6).",
    ),
    p("**Known security limitations of the MVP** (accepted for a course MVP and listed here so that they are not mistaken for finished features):"),
    ...bullets([
      "No rate limiting or account lockout on the login form, and no multi-factor authentication or single sign-on; failed logins are only recorded in the audit log.",
      "Users are created by the seed script: there is no user administration or password change screen.",
      "The session is a stateless encrypted cookie, so a session cannot be revoked individually before it expires (8 hours); deactivating the user blocks it at once.",
      "HTTPS is expected to be provided by a reverse proxy in front of the container (`COOKIE_SECURE=true`); the MVP itself serves HTTP for the local demo.",
      "The demo passwords are public by design and must never be used outside a demonstration.",
    ]),
    h2("5.5 Scalability and performance"),
    p(
      "The application layer is stateless (the session lives in the encrypted cookie), so it can be scaled horizontally behind a load balancer once the database moves to PostgreSQL; SQLite is appropriate for a single instance. The task queue, KPIs and audit log rely on the indexes listed above, and the dashboard KPIs are computed with `COUNT` queries rather than loading rows.",
    ),
    ...(perf
      ? [
          p(
            `NFR-02 was measured with \`scripts/perf-check.ts\` on ${perf.generatedAt} with ${perf.employees} employees and ${perf.tasks} tasks (${perf.samples} requests per page, local production build):`,
          ),
          ...table(
            "NFR-02 performance results (target: p95 < 500 ms)",
            ["Page", "p50 (ms)", "p95 (ms)", "Max (ms)", "Result"],
            perf.pages.map((pg) => [pg.path, String(pg.p50), String(pg.p95), String(pg.max), pg.p95 < 500 ? "Pass" : "Fail"]),
            [2, 1, 1, 1, 1],
          ),
        ]
      : [p("NFR-02 (p95 < 500 ms with 200 employees and ~1,500 tasks) is a stretch goal and has **not been measured** yet; no result is claimed.")]),
    h2("5.6 Logical to physical mapping"),
    ...table(
      "Logical → physical mapping",
      ["Logical component", "Physical element"],
      [
        ["Boundary (pages, actions, components)", "Next.js App Router in the Node.js process (`src/app`, `src/components`), served on port 3000"],
        ["Control + Entity (domain)", "TypeScript modules in `src/domain`, running in the same Node.js process"],
        ["Repositories, unit of work, queries", "Prisma Client in `src/infra/db` → SQLite file (`prisma/dev.db` locally, Docker volume `/data`)"],
        ["AccessConnector", "`src/infra/github`: Octokit over HTTPS to `api.github.com` (real) or in-process mock"],
        ["Session", "Encrypted cookie in the browser + `SESSION_SECRET` from `.env`"],
        ["Configuration and secrets", "`.env` file / container environment"],
        ["Quality pipeline", "GitHub Actions runners (Ubuntu) executing the CI workflow"],
      ],
      [2, 4],
    ),
  ];
}

// ============================================================ 6. Testing report

function testingReport(): Block[] {
  const byFile = new Map<string, typeof tests>();
  for (const t of tests) byFile.set(t.file, [...(byFile.get(t.file) ?? []), t]);
  const fileRows = [...byFile.entries()].map(([file, list]) => {
    const ids = [...new Set(list.flatMap((t) => `${t.suite} ${t.title}`.match(/\b(N?FR-\d\d)\b/g) ?? []))].sort();
    return [list[0]!.level, `\`${file}\``, ids.join(", ") || "—", String(list.length), String(list.filter((t) => t.passed).length)];
  });
  const levelRow = (name: string, list: typeof tests, tool: string) => [
    name,
    tool,
    String(new Set(list.map((t) => t.file)).size),
    String(list.length),
    String(list.filter((t) => t.passed).length),
    String(list.filter((t) => !t.passed).length),
  ];
  const traceRows = REQUIREMENT_IDS.map((id) => {
    const t = testsFor(id);
    const passed = t.filter((x) => x.passed).length;
    let result = t.length > 0 ? (passed === t.length ? "Pass" : "Fail") : "—";
    let evidence = t.length > 0 ? `${t.length} tests (${["Unit", "Integration", "E2E"].map((l) => `${l}: ${t.filter((x) => x.level === l).length}`).join(", ")})` : "";
    if (id === "NFR-04") {
      evidence = `Coverage gate in Vitest config; ${pct(coveragePct("lines"))} lines`;
      result = coveragePct("lines") >= 80 ? (ciGreen ? "Pass (local and CI on main)" : "Pass (local); CI on main pending") : "Fail";
    }
    if (id === "NFR-06") {
      evidence = "Docker image built and container smoke-tested (login + orphan alert); `npm run setup` + `npm run dev`";
      result = "Pass (manual)";
    }
    if (id === "NFR-02") {
      evidence = perf ? "`scripts/perf-check.ts`" : "Stretch goal";
      result = perf ? (perf.pages.every((x) => x.p95 < 500) ? "Pass" : "Fail") : "Not measured";
    }
    return [id, evidence, t.length > 0 ? `${passed}/${t.length}` : "—", result];
  });
  const defectRows = aiLog.flatMap((e) =>
    (e.fields["Problems found and how they were fixed"] ?? "")
      .split("\n")
      .map((l) => l.replace(/^- /, "").trim())
      .filter(Boolean)
      .map((d) => [e.heading.match(/Milestone \d/)?.[0] ?? e.heading.replace(/^\d{4}-\d{2}-\d{2} — /, "").split(":")[0]!.trim(), d]),
  );
  return [
    h1("6. Testing Report"),
    h2("6.1 Strategy"),
    p(
      "Testing follows the **V-Model**: each requirement is verified at the level that matches its specification (section 2.6). Every test suite is named with the requirement ID it verifies (e.g. `FR-04 onboarding generates grant tasks`), which makes the traceability automatic.",
    ),
    ...table(
      "Test levels and tools",
      ["Level", "What is tested", "Tool"],
      [
        ["Unit", "Domain rules with in-memory repositories and a fake connector: task generation, status transitions, orphan detection, RBAC, audit events, CSV, GitHub connector and error mapping, validation", "Vitest"],
        ["Integration", "Onboarding/offboarding services on a real SQLite test database with the mock connector; transaction rollback; database-level immutability of the audit log", "Vitest + Prisma"],
        ["System (E2E)", "Full user journeys in a real browser against a production build in mock mode: login per role, onboarding, IT queue, offboarding, orphan alert, audit log and CSV export, RBAC denials", "Playwright"],
        ["Accessibility", "WCAG 2.1 A/AA rules on the key pages, including a 360 px viewport", "axe-core in Playwright"],
        ["Acceptance", "The demo script (section 17 of the specification), recorded in the backup video and presented in the pitch with screenshots of the running application", "Playwright video + screenshots (slides 8–11)"],
      ],
      [1.1, 4, 1.3],
    ),
    h2("6.2 Test environment"),
    ...bullets([
      `Node.js ${process.versions.node}; Linux container (cloud development environment); Chromium bundled with Playwright ${installedVersion("@playwright/test")}.`,
      "Unit and integration tests: a dedicated SQLite file (`prisma/test.db`) recreated before each run.",
      "E2E: production build (`next build` + `next start` on port 3100), fresh seeded database (`e2e.db`), `GITHUB_MODE=mock`, one worker.",
      `Run dates: Vitest ${testTotals.vitestRun}; Playwright ${testTotals.e2eRun}.`,
    ]),
    h2("6.3 Test inventory"),
    ...table(
      "Test inventory per file",
      ["Level", "File", "Requirements", "Tests", "Passed"],
      fileRows,
      [0.9, 2.8, 2, 0.6, 0.7],
      17,
    ),
    h2("6.4 Results"),
    p("All figures below are taken from the reports in `docs/test-results/` produced by the latest real runs."),
    ...table(
      "Test results per level",
      ["Level", "Tool", "Files", "Tests", "Passed", "Failed"],
      [
        levelRow("Unit", testTotals.unit, "Vitest"),
        levelRow("Integration", testTotals.integration, "Vitest"),
        levelRow("System / E2E (incl. accessibility)", testTotals.e2e, "Playwright + axe"),
        ["**Total**", "", String(testTotals.files), `**${testTotals.all.length}**`, `**${testTotals.passed}**`, `**${testTotals.failed}**`],
      ],
      [2.2, 1.4, 0.7, 0.7, 0.7, 0.7],
    ),
    ...(coverage
      ? table(
          "Coverage of the domain layer (`src/domain`, threshold 80 % lines)",
          ["Metric", "Covered / total", "Coverage"],
          (["lines", "statements", "functions", "branches"] as const).map((k) => [
            k[0]!.toUpperCase() + k.slice(1),
            `${coverage!.total[k].covered} / ${coverage!.total[k].total}`,
            pct(coverage!.total[k].pct),
          ]),
          [1, 1, 1],
        )
      : []),
    ...table(
      "Accessibility results (axe-core, WCAG 2.1 A/AA)",
      ["Page", "Violations", "Serious", "Critical"],
      axe.map((a) => [a.page, String(a.violations), String(a.serious), String(a.critical)]),
      [2, 1, 1, 1],
    ),
    ...(ciGreen && ci
      ? [
          p(
            `**CI status.** The workflow \`.github/workflows/ci.yml\` runs the same steps on GitHub Actions (install, lint, format check, type-check, migrate and seed, unit and integration tests with coverage, build, E2E with axe, upload of reports) on every push and pull request to \`main\`. The latest recorded run on \`main\` (${ci.date}, commit \`${ci.commit}\`) **passed every step**: ${ci.url}`,
          ),
        ]
      : [
          p(
            "**CI status.** The workflow `.github/workflows/ci.yml` runs the same steps on every push and pull request to `main`. No run on `main` is recorded yet; every step was executed locally with the results above.",
          ),
          placeholder("add the link and date of the first green CI run on main"),
        ]),
    h2("6.5 Requirement → tests → result"),
    ...table("Traceability of tests to requirements", ["Requirement", "Evidence", "Passed", "Result"], traceRows, [0.9, 3.6, 0.7, 1.6], 17),
    h2("6.6 Defects and issues found during development"),
    p(
      `The AI log records ${defects.length} problems found during development, including defects detected by the automated tests (for example the audit “previous values” defect in M1) and issues found when running the application. Each was fixed before the milestone was committed:`,
    ),
    ...table("Defects and issues found and fixed", ["Milestone", "Problem and fix"], defectRows, [0.9, 5.5], 17),
    h2("6.7 Conclusion"),
    p(
      `All ${testTotals.all.length} automated tests pass (${testTotals.unit.length} unit, ${testTotals.integration.length} integration, ${testTotals.e2e.length} end-to-end), line coverage of the domain layer is ${pct(coveragePct("lines"))} (target ≥ 80 %), and axe reports ${axeSeriousCritical} serious or critical violations on the key pages (target 0). Every functional requirement is covered by at least one automated test. ${perf ? `The stretch performance requirement NFR-02 was measured: the worst p95 is ${Math.max(...perf.pages.map((x) => x.p95))} ms (target < 500 ms). ` : ""}${ciGreen ? "The CI pipeline is green on \`main\`. " : ""}Open verification items: ${ciGreen ? "" : "the first CI run on \`main\`, "}the real-GitHub check with a token before the pitch${perf ? "" : ", and the stretch performance measurement (NFR-02)"}.`,
    ),
  ];
}

// ============================================================ 7. User guide

function userGuide(): Block[] {
  return [
    h1("7. User Guide"),
    h2("7.1 Purpose"),
    p(
      "This guide explains how to install OnBoard on a Windows computer and how each role (HR, IT, security admin) uses it. All commands are for **PowerShell**.",
    ),
    h2("7.2 Requirements"),
    ...bullets([
      "Windows 10/11 with PowerShell, **Node.js 22 LTS** and npm, and Git.",
      "Optional: **Docker Desktop** to run with one command.",
      "Optional (real GitHub mode): a GitHub account with admin rights on the demo repository and a teammate's GitHub username.",
    ]),
    h2("7.3 Installation"),
    h3("Quick start — one-click launcher (Windows)"),
    p(
      "With Node.js 20 or newer installed (LTS from nodejs.org), extract the whole zip and double-click `start-demo.cmd` in the extracted folder (if SmartScreen warns, choose More info → Run anyway). The launcher runs `scripts/start-demo.mjs` with Node.js, so no PowerShell execution policy is involved. It installs the dependencies and builds the application on the first run, creates `.env` with a random session secret (GitHub in mock mode), resets the demo data, starts the application and opens http://localhost:3000. Close the window to stop it; double-click it again to restart with fresh demo data.",
    ),
    h3("Option A — npm"),
    ...code(
      [
        "git clone https://github.com/rodrigoyr2005/UAX-OnBoard.git",
        "cd UAX-OnBoard",
        "npm install",
        "Copy-Item .env.example .env",
        "npm run setup        # creates the SQLite database, applies migrations, loads demo data",
        "npm run dev          # open http://localhost:3000",
      ].join("\n"),
    ),
    p("Edit `.env` and set `SESSION_SECRET` to a random string of at least 32 characters. It can be generated in PowerShell with:"),
    ...code("-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 48 | ForEach-Object { [char]$_ })"),
    p("`npm run setup` can be run again at any time to reset the demo data. The seeded orphaned access is dated five days before the reset."),
    p("For a demonstration, run the production build instead of the development server (faster, no development overlay): `npm run build` and then `npm start`."),
    h3("Option B — Docker Compose"),
    ...code(["Copy-Item .env.example .env   # set SESSION_SECRET", "docker compose up --build", "# open http://localhost:3000; reset with: docker compose down -v"].join("\n")),
    h2("7.4 Demo accounts"),
    ...table(
      "Demo accounts",
      ["Role", "Email", "Password"],
      [
        ["HR", "`hr@onboard.local`", "`Demo1234!`"],
        ["IT", "`it@onboard.local`", "`Demo1234!`"],
        ["Security admin", "`admin@onboard.local`", "`Demo1234!`"],
      ],
      [1, 2, 1],
    ),
    ...figure(shot("01-login"), "Login page", 13, 9),
    h2("7.5 HR: register and offboard an employee"),
    ...numbered([
      "Log in as `hr@onboard.local`. The dashboard shows the employee KPIs.",
      "Open **Employees → Register employee**. Enter full name, work email, department, role template, start date and (optionally) the GitHub username. Click **Register and generate tasks**.",
      "The employee page lists the generated GRANT tasks, one per system of the template, each with a status badge. GitHub tasks are completed automatically.",
      "If the GitHub task failed because the username was missing or wrong, open **Change GitHub username** on the employee page, type the right one and click **Save**: the task is retried at once. After GitHub access has been granted the username is locked, so that the revocation always targets the same account.",
      "To offboard, open the employee, enter the **end date** in the offboarding form and click **Start offboarding**. REVOKE tasks are generated for every access that was granted, and the status changes to OFFBOARDING.",
    ]),
    ...figure(shot("06-employee-new"), "HR — new employee form", 15, 10),
    ...figure(shot("07-employee-created"), "HR — employee created with its GRANT tasks", 15, 10),
    ...figure(shot("09-employee-offboarding"), "HR — employee during offboarding with REVOKE tasks", 15, 10),
    h2("7.6 IT: work the task queue"),
    ...numbered([
      "Log in as `it@onboard.local` and open **Task queue**. By default the queue shows open tasks (pending or failed).",
      "Filter by status (open, overdue, pending, done, failed), type (GRANT/REVOKE), system or employee. The queue lists up to 300 tasks at a time and says so when the filters match more.",
      "After making the change in the target system, click **Done**. If it cannot be done, write a note and click **Failed**.",
      "For failed GitHub tasks, click **Retry**. The employee's status updates automatically when all their tasks are done.",
    ]),
    ...figure(shot("08-task-queue"), "IT — task queue with filters and actions", 15, 10),
    h2("7.7 Security admin: systems, templates, settings and audit"),
    ...bullets([
      "**Systems:** create, edit, deactivate or reactivate systems; choose MANUAL or AUTOMATED_GITHUB.",
      "**Templates:** create and edit role templates by selecting their systems.",
      "**Settings:** change the orphaned access threshold N (default 3 days) and check the GitHub mode (mock or real).",
      "**Audit log:** filter by action, entity, actor and dates; click **Export CSV** to download the filtered entries.",
    ]),
    ...figure(shot("10-admin-systems"), "Admin — systems catalog", 15, 10),
    ...figure(shot("11-admin-templates"), "Admin — role templates", 15, 10),
    ...figure(shot("13-admin-settings"), "Admin — settings (orphan threshold and GitHub mode)", 15, 10),
    ...figure(shot("12-admin-audit"), "Admin — audit log with filters and CSV export", 15, 10),
    h2("7.8 Reading the dashboard and alerts"),
    p(
      "Each role sees the KPIs it can act on: HR sees active, onboarding and offboarding employees; IT sees pending, overdue and failed tasks; the admin sees all KPIs plus **orphaned accesses**. A **red alert** at the top of the admin dashboard lists every REVOKE task still pending or failed more than N days after the employee's end date, with the employee, the system and the days overdue. Status badges always combine colour and text: green = done/active, amber = pending/onboarding, red = failed/orphaned.",
    ),
    ...figure(shot("02-dashboard-admin"), "Admin dashboard with the orphaned access alert", 15, 10),
    h2("7.9 Enabling real GitHub mode"),
    ...numbered([
      "On GitHub: Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.",
      "Resource owner `rodrigoyr2005`; repository access: only the repository `UAX-OnBoard`.",
      "Repository permissions: **Administration → Read and write**; choose a short expiry (e.g. 7 days).",
      "In `.env` set `GITHUB_MODE=\"real\"` and `GITHUB_TOKEN=\"<token>\"` (never commit `.env`) and restart the application. Settings shows “Real (GitHub REST API)”.",
      "Onboard a Developer with a teammate's GitHub username: they receive an invitation to the repository by email and on github.com. Offboarding removes the access or cancels the pending invitation.",
      "Use an account that is **not** already a collaborator of the repository (and not its owner): otherwise the grant only reports “already has access”, and the revocation would remove that person from the repository.",
      "The repository belongs to a personal account, so GitHub gives collaborators write access regardless of the level requested; the task note shows the level granted (section 4.6).",
    ]),
    h2("7.10 Troubleshooting"),
    ...table(
      "Troubleshooting",
      ["Symptom", "Solution"],
      [
        ["`npm run setup` fails with a Prisma error", "Run `npm install` again (it generates the Prisma client), check `DATABASE_URL` in `.env`, then rerun `npm run setup`."],
        ["Login always fails", "Reset the demo data with `npm run setup`; use the passwords of the demo accounts exactly (`Demo1234!`)."],
        ["Error about `SESSION_SECRET`", "Set a value of at least 32 characters in `.env` and restart."],
        ["A yellow banner says mock mode", "Expected without a token. For real mode see 7.9."],
        ["GitHub task FAILED: token rejected / lacks permission", "Check that the token has Administration: Read and write on the repository and has not expired."],
        ["GitHub task FAILED: user not found or no GitHub username", "HR opens the employee page, uses **Change GitHub username** and saves; the task is retried automatically."],
        ["Port 3000 already in use", "Stop the other process or run `npx next dev -p 3001`."],
      ],
      [2, 4],
    ),
  ];
}

// ============================================================ 8. AI tools

function aiSection(): Block[] {
  const milestoneRows = aiLog.map((e) => {
    const problems = (e.fields["Problems found and how they were fixed"] ?? "").split("\n").filter((l) => l.trim().length > 0).length;
    const id = e.heading.match(/Milestone (\d)/)?.[1];
    const milestone = MILESTONES.find((m) => m.id === `M${id}`);
    return [
      e.heading.replace(/^\d{4}-\d{2}-\d{2} — /, ""),
      milestone?.covers ?? "—",
      String(problems),
      (e.fields["Estimated time saved vs. manual work"] ?? "").replace(/\s*\(estimate\)\.?/, ""),
    ];
  });
  return [
    h1("8. Use of AI Tools and Added Value"),
    h2("8.1 Tools used and for what"),
    ...table(
      "AI and automation tools",
      ["Tool", "Used for", "Output"],
      [
        ["Claude (chat)", "Ideation, business case, requirements with IDs, architecture decisions", "The project specification `CLAUDE.md`"],
        ["`CLAUDE.md` (specification)", "Single source of truth for the agent: scope, requirements, stack, architecture, milestones, checklists and deliverables", "Consistent output across code, docs and slides"],
        ["Claude Code (AI coding agent)", "Implementation, tests, CI, Docker, diagrams, reports, video, this document and the slides", `${codeStats.srcFiles} source files, ${codeStats.testFiles} test files, ${codeStats.diagrams} diagrams, ${codeStats.screenshots} screenshots`],
        ["Vitest, Playwright, axe-core", "Automated verification of the AI-generated code at every milestone", `${testTotals.all.length} automated tests`],
        ["GitHub + GitHub Actions", "Version control, review and CI", "Commit history with requirement IDs; CI workflow"],
      ],
      [1.5, 3, 2],
    ),
    h2("8.2 AI-assisted workflow"),
    p(
      "The workflow is a pipeline in which each stage feeds the next and each milestone ends with an automatic quality gate and a human review:",
    ),
    ...figure(diagram("ai-pipeline"), "AI-assisted development pipeline", 16, 9),
    ...numbered([
      "The team and Claude (chat) produce the specification `CLAUDE.md` with fixed requirement IDs.",
      "Claude Code implements one milestone at a time, following the specification.",
      "The agent runs lint, type-check and all tests; failures are fixed before continuing.",
      "The agent updates the traceability matrix and the AI log, commits (Conventional Commits with requirement IDs) and pushes.",
      "The team reviews the milestone report and the code (human in the loop); CI re-runs everything on `main`.",
    ]),
    h2("8.3 Summary of the AI log per milestone"),
    ...table("AI log summary (full log in Appendix D)", ["Milestone", "Requirements", "Problems found and fixed", "Time saved (estimate)"], milestoneRows, [3.2, 1.6, 1, 1.6], 17),
    h2("8.4 Quantified benefits"),
    ...table(
      "Quantified output and benefits",
      ["Indicator", "Value", "Source"],
      [
        ["Application source files / lines", `${codeStats.srcFiles} / ${codeStats.srcLines.toLocaleString("en-GB")}`, "Repository (`src`)"],
        ["Domain files / lines", `${codeStats.domainFiles} / ${codeStats.domainLines.toLocaleString("en-GB")}`, "Repository (`src/domain`)"],
        ["Test files / lines", `${codeStats.testFiles} / ${codeStats.testLines.toLocaleString("en-GB")}`, "Repository (`tests`)"],
        ["Automated tests (all passing)", `${testTotals.passed} / ${testTotals.all.length}`, "Test reports"],
        ["Domain line coverage", pct(coveragePct("lines")), "Vitest coverage"],
        ["Architecture diagrams", String(codeStats.diagrams), "`docs/architecture`"],
        ["Problems found and fixed during development", String(defects.length), "AI log"],
        ["Estimated time saved (development milestones)", `${timeSaved.low}–${timeSaved.high} hours`, "AI log (estimates, not measurements)"],
      ],
      [2.5, 1.6, 2],
    ),
    p(
      "The time saved is an **estimate** recorded in the AI log at the end of each milestone (effort a student team would need to write the same code, tests and configuration manually); it was not measured with a control group.",
    ),
    p(
      "**Review effort (team estimate).** Over the week and a half of the project, including the preparation of the specification before development started on 17 December, we spent roughly 30 hours as a team (about 10 hours per member) reviewing and testing the AI output (reading the milestone reports, trying the application with each role, checking the Word document and the slides). Compared with the estimated time saved recorded in the AI log, the review effort is clearly smaller, but it was not optional: without it we would not be able to explain or defend the project.",
    ),
    h2("8.5 Limitations and risks found"),
    ...bullets([
      "**The AI makes mistakes.** Examples from the log: an audit entry that recorded the values after an update instead of before; E2E selectors that were ambiguous; a CSS rule incompatible with the installed Tailwind version. They were caught by tests or by running the application, which is why the test suite is essential.",
      "**Specification gaps are filled by the agent.** When `CLAUDE.md` did not say what happens to open GRANT tasks at offboarding, the agent made a decision (cancel them and audit it) and documented it; the team must validate such decisions.",
      "**Tooling guards.** Some tools refuse destructive commands when run by an AI agent without human consent (e.g. resetting the database with Prisma); the agent used a safer alternative instead of bypassing the guard.",
      "**Environment limits.** The cloud environment could not reach the real GitHub API with a token, so real mode is covered by tests with a faked API. The team decided to run the demo in mock mode; real mode has not been tried against github.com.",
      "**Usage limits.** AI usage quotas can interrupt long sessions (risk R2); the milestone structure keeps the work resumable.",
    ]),
    h2("8.6 Human-in-the-loop controls"),
    ...bullets([
      "A precise written specification with fixed requirement IDs and explicit rules (no invented results, no secrets in the repository, ask before adding dependencies).",
      "Automatic quality gates at every milestone: lint, strict type-check, unit/integration/E2E tests, coverage threshold, accessibility checks.",
      "Small commits on a development branch; the team reviews before merging into `main`.",
      "The AI log records what was generated and what went wrong, and leaves a field for the team's review.",
      "The application itself does not call any AI model; AI is used only to build it.",
    ]),
    p("**Review by each team member:**"),
    ...bullets([
      "**Rodrigo Yepes Rubio** wrote and maintained the specification (`CLAUDE.md`), followed every milestone report and asked for changes, such as the quality audit, the README context and the filled-in table of contents.",
      "**Gabriel Hernanz** reviewed the test results, the coverage and the traceability between requirements and tests, and ran the application with the three demo accounts.",
      "**Javier Gómez** joined on 18 December. He reviewed the user interface and the screenshots, and prepared the pitch and the demo rehearsal.",
    ]),
    h2("8.7 Lessons learned"),
    ...numbered([
      "**Scope control:** a strict MVP scope with Must/Should/Stretch priorities made a four-day plan realistic.",
      "**Specification quality:** the quality of the AI output depended directly on the quality of `CLAUDE.md`; fixed IDs and explicit checklists kept code, tests, docs and slides consistent.",
      "**Human review of AI output:** the AI produced working code quickly, but tests and human review were necessary to catch its mistakes and to validate its design decisions.",
    ]),
    p("**Personal reflections:**"),
    ...bullets([
      "**Rodrigo:** The most important thing I learned is that the quality of what the agent produces depends on the quality of the specification. Writing a clear `CLAUDE.md` with fixed requirement IDs took time, but it saved much more later. I also learned not to trust the output blindly: the agent made mistakes, such as reading the previous value for the audit log after it had already been overwritten. The tests caught that one, not us.",
      "**Gabriel:** I was surprised by how many tests the agent generated, and that it linked each one to a requirement. My lesson is that tests are what make AI-generated code trustworthy. Without them, we would only have the agent's word that everything worked.",
      "**Javier:** Joining the project late, the documentation and the AI log let me understand it quickly. I learned that the agent is very fast at producing a first version, but deciding what to show in a 10-minute pitch, and how to explain it, is still our job.",
    ]),
    h2("8.8 Conclusion"),
    p(
      `The AI tools changed the role of the team from writing every line to specifying, reviewing and verifying. With a detailed specification and automatic quality gates, the agent delivered a working MVP with ${testTotals.all.length} passing automated tests, ${pct(coveragePct("lines"))} domain line coverage and the full documentation set, an estimated ${timeSaved.low}–${timeSaved.high} hours faster than manual development. The main added value was speed and consistency; the main risk was trusting output without verification, which the project mitigated with tests, CI and human review.`,
    ),
  ];
}

// ============================================================ appendices

function appendices(): Block[] {
  const trace = traceabilityRows();
  const results = new Map<string, typeof tests>(REQUIREMENT_IDS.map((id) => [id, testsFor(id)]));
  return [
    h1("Appendix A — Repository structure"),
    ...code(repoTree()),
    h1("Appendix B — Full traceability matrix"),
    p("Source: `docs/traceability.md` (implementing files and tests) and the latest test reports (results)."),
    ...table(
      "Full traceability matrix",
      ["Req.", "Implementing files", "Tests", "Result"],
      trace.map((r) => {
        const t = results.get(r.id) ?? [];
        const result = t.length > 0 ? `${t.filter((x) => x.passed).length}/${t.length} passed` : r.id === "NFR-02" && !perf ? "Not measured" : "See 6.5";
        return [r.id, r.files, r.tests, result];
      }),
      [0.7, 3, 3, 0.9],
      15,
    ),
    h1("Appendix C — Environment variables"),
    p("See Table in section 5.2. The template is `.env.example`; the real `.env` file is never committed. Additional variables used only by tests and CI:"),
    ...table(
      "Variables used by tests and CI",
      ["Variable", "Where", "Purpose"],
      [
        ["`DATABASE_URL=file:./test.db`", "Vitest", "Isolated database for integration tests"],
        ["`DATABASE_URL=file:./e2e.db`", "Playwright", "Fresh seeded database for E2E tests"],
        ["`BUILD_STANDALONE=true`", "Dockerfile", "Produces the standalone Next.js server for the image"],
        ["`PUPPETEER_SKIP_DOWNLOAD=1`", "CI", "Skips the Chromium download of the Mermaid CLI"],
      ],
      [2, 1, 3],
    ),
    h1("Appendix D — AI log (full)"),
    p("Verbatim content of `docs/ai-log.md`."),
    ...aiLog.flatMap((e) => [
      new Paragraph({
        keepNext: true,
        spacing: { before: 240, after: 80 },
        children: [new TextRun({ text: e.heading, bold: true, size: 24, color: NAVY })],
      }),
      ...Object.entries(e.fields).flatMap(([key, value]) => {
        const [first, ...rest] = value.split("\n");
        return [
          new Paragraph({ children: [new TextRun({ text: `${key}: `, bold: true }), ...rich(first ?? "")], spacing: { after: 60 } }),
          ...bullets(rest.map((l) => l.replace(/^- /, "")), 1),
        ];
      }),
    ]),
  ];
}


// ============================================================ document

/** Builds the whole document. `pages` maps heading bookmarks to page numbers (null: not measured). */
async function buildDocument(pages: ReadonlyMap<string, number> | null): Promise<Buffer> {
  resetNumbering();
  // The body is built first, so the table of contents knows every heading.
  const body = [
    ...businessCase(),
    ...requirements(),
    ...projectPlan(),
    ...logicalArchitecture(),
    ...physicalArchitecture(),
    ...testingReport(),
    ...userGuide(),
    ...aiSection(),
    ...appendices(),
  ];

  const header = new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: "OnBoard — Access Lifecycle Manager · Documentation package", size: 16, color: "64748B" })],
      }),
    ],
  });
  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ children: ["Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES], size: 16, color: "64748B" }),
        ],
      }),
    ],
  });
  const empty = () => new Header({ children: [new Paragraph({ children: [] })] });

  const doc = new Document({
    creator: PROJECT.team.slice(0, 2).join(", "),
    title: "OnBoard — Documentation package",
    description: "Capstone Project — Checkpoint 3",
    features: { updateFields: pages === null },
    styles: {
      default: {
        document: { run: { font: "Calibri", size: 22 } },
        heading1: { run: { font: "Calibri", size: 34, bold: true, color: NAVY }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true } },
        heading2: { run: { font: "Calibri", size: 28, bold: true, color: NAVY }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true } },
        heading3: { run: { font: "Calibri", size: 24, bold: true, color: ACCENT }, paragraph: { spacing: { before: 200, after: 100 }, keepNext: true } },
      },
      paragraphStyles: [
        { id: "TOC1", name: "toc 1", basedOn: "Normal", next: "Normal", run: { bold: true, color: NAVY }, paragraph: { spacing: { before: 160, after: 40 } } },
        { id: "TOC2", name: "toc 2", basedOn: "Normal", next: "Normal", paragraph: { indent: { left: 240 }, spacing: { after: 20 } } },
        { id: "TOC3", name: "toc 3", basedOn: "Normal", next: "Normal", run: { size: 20 }, paragraph: { indent: { left: 480 }, spacing: { after: 20 } } },
        { id: "Caption", name: "Caption", basedOn: "Normal", run: { size: 18, italics: true, color: "334155" }, paragraph: { spacing: { before: 60, after: 200 } } },
      ],
    },
    numbering: {
      config: [
        {
          reference: "steps",
          levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.START, style: { paragraph: { indent: { left: 540, hanging: 360 } } } }],
        },
      ],
    },
    sections: [
      {
        properties: {
          titlePage: true,
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1418, bottom: 1418, left: 1418, right: 1418, header: 708, footer: 708 } },
        },
        headers: { default: header, first: empty() },
        footers: { default: footer, first: new Footer({ children: [new Paragraph({ children: [] })] }) },
        children: [...cover(), ...contents(pages), ...body],
      },
    ],
  });

  return Packer.toBuffer(doc);
}

/** Letters and digits only, so the comparison ignores spacing, dashes, arrows and ligatures. */
function normalise(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/**
 * Lays the document out with LibreOffice (Carlito is metric-compatible with Calibri) and returns the page on which each
 * heading starts. Returns null when LibreOffice or pdftotext is not installed (then Word fills the numbers in).
 */
function measurePages(docx: Buffer): Map<string, number> | null {
  const dir = mkdtempSync(path.join(os.tmpdir(), "onboard-toc-"));
  try {
    const input = path.join(dir, "layout.docx");
    writeFileSync(input, docx);
    execFileSync("soffice", ["--headless", "--convert-to", "pdf", "--outdir", dir, input], { stdio: "ignore" });
    const text = execFileSync("pdftotext", ["-layout", path.join(dir, "layout.pdf"), "-"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      maxBuffer: 64 * 1024 * 1024,
    });
    const pageLines = text.split("\f").map((page) => page.split("\n").map(normalise));
    const pages = new Map<string, number>();
    let cursor = 1; // index 0 is the cover
    for (const h of headings) {
      const wanted = normalise(h.title);
      let found = -1;
      for (let i = cursor; i < pageLines.length && found < 0; i++) {
        if (pageLines[i]!.includes(wanted)) found = i;
      }
      if (found < 0) {
        console.warn(`Table of contents: heading not found in the layout: "${h.title}"`);
        return null;
      }
      pages.set(h.bookmark, found + 1);
      cursor = found;
    }
    return pages;
  } catch {
    return null;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const samePages = (a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>) =>
  a.size === b.size && [...a].every(([key, page]) => b.get(key) === page);

async function main(): Promise<void> {
  let pages: Map<string, number> | null = null;
  let docx = await buildDocument(null);
  // Measure, write the numbers in, and measure again until the layout no longer changes.
  for (let pass = 0; pass < 3; pass++) {
    const measured = measurePages(await buildDocumentForMeasure(pages));
    if (!measured) break;
    const stable = pages !== null && samePages(pages, measured);
    pages = measured;
    docx = await buildDocument(pages);
    if (stable) break;
  }
  mkdirSync(path.dirname(OUTPUT), { recursive: true });
  writeFileSync(OUTPUT, docx);
  console.log(
    `Written ${path.relative(ROOT, OUTPUT)} (${pages ? `table of contents with page numbers for ${pages.size} headings` : "table of contents filled in by Word on opening"})`,
  );
}

/** The document as laid out for measuring: with the current numbers, or with "0" placeholders on the first pass. */
function buildDocumentForMeasure(pages: ReadonlyMap<string, number> | null): Promise<Buffer> {
  return buildDocument(pages ?? new Map(headings.map((h) => [h.bookmark, 0])));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
