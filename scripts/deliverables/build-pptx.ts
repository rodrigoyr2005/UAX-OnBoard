/**
 * Builds the pitch deck deliverables/OnBoard_Pitch.pptx (CLAUDE.md section 16) and the spoken
 * script deliverables/pitch-script.md from one source, so slides, notes and script never diverge.
 * All numbers come from the shared data module (real test reports, git history, AI log).
 *
 * Usage: npm run build:pptx
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import PptxGenJS from "pptxgenjs";
import {
  MILESTONES,
  PROJECT,
  ROOT,
  asset,
  axe,
  axeSeriousCritical,
  ci,
  ciGreen,
  codeStats,
  coveragePct,
  defects,
  milestoneCommit,
  perf,
  pngSize,
  testTotals,
  timeSaved,
} from "./lib/data";

const OUT_PPTX = path.join(ROOT, "deliverables", "OnBoard_Pitch.pptx");
const OUT_SCRIPT = path.join(ROOT, "deliverables", "pitch-script.md");

// ------------------------------------------------------------------ palette and layout

const NAVY = "0B1F3A";
const NAVY_SOFT = "1E3A5F";
const ACCENT = "0F766E";
const ACCENT_LIGHT = "CCFBF1";
const RED = "B91C1C";
const AMBER = "B45309";
const GREEN = "15803D";
const INK = "1E293B";
const MUTED = "475569";
const BG = "F8FAFC";
const FONT = "Calibri";
const W = 13.333;

const RODRIGO = "Rodrigo Yepes Rubio";
const GABRIEL = "Gabriel Hernanz";
const MEMBER3 = "Javier Gómez";

const cov = coveragePct("lines");
const covText = `${cov.toFixed(cov % 1 === 0 ? 0 : 2)} %`;
const devMilestones = MILESTONES.filter((m) => /^M[1-4]$/.test(m.id));
const devDone = devMilestones.filter((m) => milestoneCommit(m)).length;

// ------------------------------------------------------------------ slide content (single source)

interface SlideSpec {
  title: string;
  seconds: number;
  presenter: string;
  /** Spoken text, read aloud at ~130 words per minute. */
  script: string;
  /** Extra notes for the presenter (not read aloud). */
  cues?: string;
}

/**
 * The demo (CLAUDE.md section 17) is presented with screenshots of the running application, one slide per step,
 * so the pitch does not depend on a laptop, a network or a live database. The screenshots are taken by
 * `npm run screenshots` (tests/screenshots/pages.spec.ts) from the real app in mock mode.
 */
interface DemoStep {
  role: string;
  seconds: number;
  title: string;
  images: [string, string];
  captions: [string, string];
  takeaway: string;
  /** Short points shown under a screenshot that leaves room for them. */
  notice: string[];
  say: string;
  cues: string;
}

const DEMO_STEPS: DemoStep[] = [
  {
    role: "HR",
    seconds: 45,
    title: "Register Ana García",
    images: ["1a-register-form", "1b-grant-tasks"],
    captions: ["HR fills in one form (Developer template)", "5 GRANT tasks · GitHub done automatically"],
    takeaway: "One form → five grant tasks. GitHub access is granted by the connector, with no human action.",
    notice: ["The role template decides the systems", "The GitHub username enables the automation", "Every task is due on the start date"],
    say: "Let me show you the whole lifecycle with screenshots of the running application. Hannah, from HR, registers our new developer, Ana García: name, work email, department, the Developer role template, her start date and her GitHub username. That is all HR types. When she clicks Register, OnBoard generates five grant tasks, one per system in the template, all due on her first day. Look at GitHub: it is already done, marked as automated. The connector granted the access by itself. Today it runs in mock mode; with a token, the same code calls the real GitHub API.",
    cues: "Left: point at the role template and the GitHub username. Right: point at the green Done badge and the “automated” label of GitHub, and the note “Invitation sent to @ana-garcia-dev”.",
  },
  {
    role: "IT",
    seconds: 35,
    title: "IT completes the tasks",
    images: ["2a-it-queue", "2b-employee-active"],
    captions: ["IT task queue, filtered by employee", "5/5 grants done → status Active"],
    takeaway: "When the last task is done, Ana becomes Active: computed by the domain rules, never set by hand.",
    notice: [],
    say: "Now Ivan, from IT. He works from one queue that he can filter by status, type, system or employee. Here are the four manual tasks for Ana: Email, Jira, Slack and VPN. He clicks Done on each one, or Failed with a note if something goes wrong. When the last task is done, Ana becomes Active automatically. Nobody sets the status by hand.",
    cues: "Left: point at the Employee filter and the Done / Failed buttons. Right: point at the green Active badge and the 100 % progress bar.",
  },
  {
    role: "HR",
    seconds: 35,
    title: "Offboard Ana",
    images: ["3a-offboarding-started", "3b-revoke-tasks"],
    captions: ["HR starts offboarding with the end date", "5 REVOKE tasks · GitHub removed automatically"],
    takeaway: "One click → a revoke task for every access that was granted. Nothing can be forgotten silently.",
    notice: ["End date = last working day", "Only what was granted is revoked", "Offboarded when every revoke is done"],
    say: "Some time later, Ana leaves the company. HR opens her page, enters her last working day and clicks Start offboarding. OnBoard generates one revoke task for every access that was granted: five revoke tasks. Again, GitHub is already revoked by the connector. The other four go to the IT queue, and Ana only becomes Offboarded when all of them are done.",
    cues: "Left: point at the message “5 revoke tasks generated” and the Offboarding status. Right: point at GitHub Done (automated) and the four pending revokes.",
  },
  {
    role: "Admin",
    seconds: 35,
    title: "Orphan alert and audit log",
    images: ["4a-orphan-alert", "4b-audit-log"],
    captions: ["Admin dashboard: orphaned access alert", "Insert-only audit log, exportable as CSV"],
    takeaway: "A forgotten revocation raises a red alert, and every action can be proven with the audit log.",
    notice: ["Sofía left 5 days ago: VPN still open", "Alert threshold: 3 days (configurable)", "Audit: who, what, when, insert-only"],
    say: "But what if IT forgets one? That is the case of Sofía Herrera. She left five days ago and her VPN access is still open, so the security admin sees this red orphaned access alert as soon as they log in. And every action we just saw is in the audit log, including the automated GitHub actions. It cannot be edited or deleted, and it can be exported as CSV as audit evidence.",
    cues: "Left: point at “Sofía Herrera still has VPN access · left 5 days ago”. Right: point at the System row (automated GitHub revoke), the IT rows and the Export CSV button.",
  },
];

const SLIDES: SlideSpec[] = [
  {
    title: "Title",
    seconds: 20,
    presenter: MEMBER3,
    script: `Good morning. We are Rodrigo Yepes, Gabriel Hernanz and ${MEMBER3}, and this is OnBoard, an access lifecycle manager for small and medium-sized companies. It is our capstone project for Planning and Management of IT Projects.`,
  },
  {
    title: "The problem",
    seconds: 50,
    presenter: MEMBER3,
    script:
      "Think about the first day of a new employee. They need email, VPN, chat, project tools and code repositories. In most small companies these accesses are requested by email or tracked in a spreadsheet, so it takes days. The last day is worse: when someone leaves, some accesses are simply forgotten. Those orphaned accounts stay active, and a former employee, or an attacker who steals their password, can still get in. Large companies solve this with identity governance platforms, but they are expensive and complex. A company with fifty or two hundred employees usually has no identity team and no affordable tool. That is our gap.",
  },
  {
    title: "Our solution",
    seconds: 50,
    presenter: MEMBER3,
    script:
      "OnBoard makes sure every employee gets the right access on day one and loses all of it on their last day, with alerts when something is forgotten and an audit trail to prove it. Three ideas make it work. First, role templates: HR registers a developer once, and OnBoard creates one access task per system. Second, orphaned access alerts: if a revocation is still open a few days after someone leaves, the security admin sees a red alert. Third, automation: for GitHub, access is granted and removed automatically through a connector for the GitHub API.",
  },
  {
    title: "Users & MVP scope",
    seconds: 40,
    presenter: MEMBER3,
    script:
      "There are three roles. HR registers joiners and leavers. IT works through a queue of grant and revoke tasks. The security admin manages systems and templates, and reviews alerts and the audit log. Every permission is checked on the server, not only hidden in the menu. The MVP covers the whole lifecycle, the alerts, the audit log with CSV export and GitHub automation. Connectors for other systems, notifications and HR imports are on the roadmap.",
  },
  {
    title: "Project planning",
    seconds: 50,
    presenter: MEMBER3,
    script: `We had four days, from Thursday the seventeenth to this pitch. We broke the work into six work packages and six milestones: foundation, employee lifecycle, GitHub and audit, quality, documentation and the pitch. Our biggest risks were the short timeline, a GitHub failure during the demo and defects in AI-generated code. Our responses were a strict MVP scope, a mock mode with a backup video, and automated tests at every milestone. Planned versus actual: the git history shows ${devDone} of the ${devMilestones.length} development milestones finished on the first day, which left time for review and rehearsal. Rodrigo will now show you the architecture and the product.`,
  },
  {
    title: "Logical architecture",
    seconds: 50,
    presenter: RODRIGO,
    cues: "The slide is a simplified drawing of docs/architecture/component-diagram (Figure 3 of the documentation). Point left to right: browser, boundary, domain, infrastructure, external systems.",
    script: `Thank you, Javier. The logical architecture is layered, inspired by Boundary, Control, Entity. The boundary is the web interface: pages and server actions that only validate input and check permissions. The control layer is our domain: plain TypeScript with all the business rules, such as which tasks to generate, when an employee becomes active, or what counts as orphaned access. The domain does not know the database or GitHub; it talks to them through interfaces. That is why we can swap the real GitHub connector for a mock, and why the domain has ${covText} line coverage.`,
  },
  {
    title: "Physical architecture",
    seconds: 40,
    presenter: RODRIGO,
    cues: "The slide is a simplified drawing of docs/architecture/deployment-diagram (in the documentation, section 5.2).",
    script:
      "Physically, OnBoard is one Next.js application in TypeScript with a SQLite database through Prisma. It starts with one command using Docker Compose, with the database in a volume and secrets in an environment file that is never committed. The only external call is to the GitHub REST API, with a token limited to one repository. GitHub Actions runs lint, type checks, all tests and the build on every push to main.",
  },
  ...DEMO_STEPS.map(
    (step, i): SlideSpec => ({
      title: `Demo ${i + 1}/${DEMO_STEPS.length} — ${step.title}`,
      seconds: step.seconds,
      presenter: RODRIGO,
      script: step.say,
      cues: [
        step.cues,
        ...(i === 0
          ? ["The demo is shown with screenshots of the real application, so nothing has to run during the pitch. If the jury asks to see it live, run start-demo.cmd after the Q&A or play deliverables/demo-backup.webm."]
          : []),
      ].join("\n"),
    }),
  ),
  {
    title: "AI pipeline",
    seconds: 50,
    presenter: GABRIEL,
    script: `Thank you, Rodrigo. How did we build this in four days? With Claude in chat we worked out the business case, the requirements and the architecture, and we wrote everything into one specification file, CLAUDE dot md, with fixed requirement IDs. Claude Code, an AI coding agent, implemented it milestone by milestone. After each milestone it ran lint, type checks and every test, updated the traceability matrix and our AI log, and pushed to GitHub. The result: ${codeStats.srcFiles} source files, ${testTotals.all.length} automated tests, ${defects.length} problems found and fixed, and an estimated ${timeSaved.low} to ${timeSaved.high} hours saved. The AI made mistakes; the tests caught them.`,
  },
  {
    title: "Testing & quality",
    seconds: 30,
    presenter: GABRIEL,
    script: `Quality in numbers: ${testTotals.passed} of ${testTotals.all.length} automated tests pass, from unit tests to end-to-end tests in a real browser. Line coverage of the domain is ${covText}, above our 80 percent target, and axe finds ${axeSeriousCritical} serious or critical accessibility violations. Every test is named after the requirement it verifies${ciGreen ? ", and the whole pipeline is green on main" : ""}.`,
  },
  {
    title: "Lessons learned",
    seconds: 30,
    presenter: GABRIEL,
    script:
      "Three lessons. One: scope control. A strict MVP with clear priorities made four days realistic. Two: the specification is the product. The better our specification, the better the AI output. Three: never trust AI output without verification. Tests and human review caught the mistakes it made.",
  },
  {
    title: "Roadmap & business value",
    seconds: 30,
    presenter: GABRIEL,
    script:
      "Next steps: connectors for Google Workspace, Microsoft 365 and Slack, notifications, imports from HR systems, a multi-tenant SaaS, and periodic access reviews. The business model is a subscription per active employee per month: affordable for a small company, and it grows with the customer.",
  },
  {
    title: "Thank you / Q&A",
    seconds: 10,
    presenter: GABRIEL,
    script: "Thank you. Everything is in our GitHub repository. We are happy to answer your questions.",
  },
];

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const spokenSeconds = (text: string) => Math.round((words(text) / 130) * 60);
const TOTAL = SLIDES.reduce((n, s) => n + s.seconds, 0);

// ------------------------------------------------------------------ drawing helpers

type Slide = PptxGenJS.Slide;

function fit(file: string, maxW: number, maxH: number) {
  const { width, height } = pngSize(file);
  const scale = Math.min(maxW / width, maxH / height);
  return { w: width * scale, h: height * scale };
}

function image(slide: Slide, file: string, x: number, y: number, maxW: number, maxH: number, border = false) {
  const { w, h } = fit(file, maxW, maxH);
  const ix = x + (maxW - w) / 2;
  const iy = y + (maxH - h) / 2;
  if (border) {
    slide.addShape("rect", { x: ix - 0.03, y: iy - 0.03, w: w + 0.06, h: h + 0.06, fill: { color: "FFFFFF" }, line: { color: "CBD5E1", width: 1 } });
  }
  slide.addImage({ path: file, x: ix, y: iy, w, h });
}

function title(slide: Slide, text: string, subtitle?: string) {
  slide.addText(text, { x: 0.6, y: 0.35, w: 12.1, h: 0.75, fontFace: FONT, fontSize: 32, bold: true, color: NAVY, margin: 0 });
  slide.addShape("rect", { x: 0.6, y: 1.12, w: 1.1, h: 0.07, fill: { color: ACCENT }, line: { color: ACCENT } });
  if (subtitle) {
    slide.addText(subtitle, { x: 0.6, y: 1.28, w: 12.1, h: 0.5, fontFace: FONT, fontSize: 18, color: MUTED, margin: 0 });
  }
}

function card(
  slide: Slide,
  x: number,
  y: number,
  w: number,
  h: number,
  heading: string,
  body: string | string[],
  color = ACCENT,
  opts: { headingSize?: number; bodySize?: number } = {},
) {
  slide.addShape("roundRect", { x, y, w, h, rectRadius: 0.08, fill: { color: "FFFFFF" }, line: { color: "E2E8F0", width: 1 }, shadow: { type: "outer", blur: 4, offset: 1.5, angle: 90, color: "94A3B8", opacity: 0.25 } });
  slide.addShape("rect", { x, y: y + 0.12, w: 0.08, h: h - 0.24, fill: { color }, line: { color } });
  slide.addText(heading, { x: x + 0.25, y: y + 0.12, w: w - 0.4, h: 0.55, fontFace: FONT, fontSize: opts.headingSize ?? 22, bold: true, color, margin: 0, valign: "middle" });
  const lines = Array.isArray(body) ? body : [body];
  slide.addText(
    lines.map((t) => ({ text: t, options: { bullet: Array.isArray(body) ? { indent: 14 } : false, breakLine: true } })),
    { x: x + 0.25, y: y + 0.72, w: w - 0.4, h: h - 0.85, fontFace: FONT, fontSize: opts.bodySize ?? 17, color: INK, valign: "top", margin: 0, paraSpaceAfter: 4 },
  );
}

function stat(slide: Slide, x: number, y: number, w: number, h: number, value: string, label: string, color = ACCENT) {
  slide.addShape("roundRect", { x, y, w, h, rectRadius: 0.08, fill: { color: "FFFFFF" }, line: { color: "E2E8F0", width: 1 } });
  slide.addText(value, { x, y: y + 0.15, w, h: h * 0.55, fontFace: FONT, fontSize: 40, bold: true, color, align: "center", valign: "middle", margin: 0 });
  slide.addText(label, { x: x + 0.15, y: y + h * 0.6, w: w - 0.3, h: h * 0.35, fontFace: FONT, fontSize: 16, color: MUTED, align: "center", valign: "top", margin: 0 });
}

function chip(slide: Slide, x: number, y: number, w: number, text: string, fill: string, color = "FFFFFF", size = 16) {
  slide.addShape("roundRect", { x, y, w, h: 0.42, rectRadius: 0.2, fill: { color: fill }, line: { color: fill } });
  slide.addText(text, { x, y, w, h: 0.42, fontFace: FONT, fontSize: size, bold: true, color, align: "center", valign: "middle", margin: 0 });
}

function box(slide: Slide, x: number, y: number, w: number, h: number, text: string, fill: string, line: string, size = 16, bold = false) {
  slide.addShape("roundRect", { x, y, w, h, rectRadius: 0.05, fill: { color: fill }, line: { color: line, width: 1.25 } });
  slide.addText(text, { x, y, w, h, fontFace: FONT, fontSize: size, bold, color: INK, align: "center", valign: "middle", margin: 3 });
}

function layer(slide: Slide, x: number, y: number, w: number, h: number, heading: string, fill: string, line: string) {
  slide.addShape("rect", { x, y, w, h, fill: { color: fill }, line: { color: line, width: 1.25, dashType: "dash" } });
  slide.addText(heading, { x, y: y + 0.05, w, h: 0.62, fontFace: FONT, fontSize: 16, bold: true, color: line, align: "center", valign: "middle", margin: 2 });
}

function arrow(slide: Slide, x: number, y: number, w: number, h: number, color = MUTED) {
  slide.addShape("line", { x, y, w, h, line: { color, width: 2.5, endArrowType: "triangle" } });
}

function notes(slide: Slide, index: number) {
  const spec = SLIDES[index]!;
  const start = SLIDES.slice(0, index).reduce((n, s) => n + s.seconds, 0);
  const text = [
    `Presenter: ${spec.presenter}`,
    `Target time: ${mmss(spec.seconds)} (from ${mmss(start)} to ${mmss(start + spec.seconds)} of ${mmss(TOTAL)})`,
    "",
    "What to say:",
    spec.script,
    ...(spec.cues ? ["", "Cues:", spec.cues] : []),
  ].join("\n");
  slide.addNotes(text);
}

// ------------------------------------------------------------------ deck

function buildDeck(): PptxGenJS {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = "OnBoard — Access Lifecycle Manager (pitch)";
  pptx.author = `${RODRIGO}, ${GABRIEL}`;
  pptx.company = PROJECT.university;
  pptx.defineSlideMaster({
    title: "CONTENT",
    background: { color: BG },
    objects: [
      { rect: { x: 0, y: 7.2, w: W, h: 0.3, fill: { color: NAVY } } },
      { text: { text: "OnBoard · Access Lifecycle Manager · UAX Capstone 2026/27", options: { x: 0.6, y: 7.2, w: 8, h: 0.3, fontFace: FONT, fontSize: 11, color: "CBD5E1", valign: "middle", margin: 0 } } },
    ],
    slideNumber: { x: 12.3, y: 7.2, w: 0.6, h: 0.3, fontFace: FONT, fontSize: 11, color: "FFFFFF", align: "right", valign: "middle" },
  });

  const shot = (name: string) => asset("docs", "screenshots", `${name}.png`);

  // 1 — Title
  {
    const s = pptx.addSlide();
    s.background = { color: NAVY };
    s.addShape("rect", { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText("OnBoard", { x: 0.9, y: 1.5, w: 11, h: 1.2, fontFace: FONT, fontSize: 66, bold: true, color: "FFFFFF", margin: 0 });
    s.addText("Access Lifecycle Manager", { x: 0.9, y: 2.7, w: 11, h: 0.8, fontFace: FONT, fontSize: 34, color: "5EEAD4", margin: 0 });
    s.addText("Right access on day one. No access after the last day.", { x: 0.9, y: 3.5, w: 11, h: 0.6, fontFace: FONT, fontSize: 22, italic: true, color: "E2E8F0", margin: 0 });
    s.addText(PROJECT.team.join("   ·   "), { x: 0.9, y: 4.8, w: 11.5, h: 0.5, fontFace: FONT, fontSize: 20, color: "FFFFFF", margin: 0 });
    s.addText(`${PROJECT.course} · ${PROJECT.subtitle}`, { x: 0.9, y: 5.35, w: 11.5, h: 0.45, fontFace: FONT, fontSize: 18, color: "CBD5E1", margin: 0 });
    s.addText(`${PROJECT.university} · ${PROJECT.year} · 21 December 2026`, { x: 0.9, y: 5.8, w: 11.5, h: 0.45, fontFace: FONT, fontSize: 18, color: "CBD5E1", margin: 0 });
    notes(s, 0);
  }

  // 2 — Problem
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "The problem", "Access is granted slowly and revoked unreliably");
    card(s, 0.6, 2.0, 3.9, 3.0, "Slow onboarding", "Email, VPN, chat, tools and repositories requested by email or spreadsheet. New hires wait days.", AMBER, { bodySize: 20, headingSize: 24 });
    card(s, 4.72, 2.0, 3.9, 3.0, "Forgotten offboarding", "When people leave, some accounts are never revoked. Nobody notices.", RED, { bodySize: 20, headingSize: 24 });
    card(s, 8.84, 2.0, 3.9, 3.0, "Orphaned accounts", "Former employees, or attackers with their credentials, can still reach company systems.", RED, { bodySize: 20, headingSize: 24 });
    s.addShape("roundRect", { x: 0.6, y: 5.55, w: 12.14, h: 1.1, rectRadius: 0.08, fill: { color: NAVY }, line: { color: NAVY } });
    s.addText("SMEs (20–500 employees) have no identity team and enterprise identity platforms are too expensive and complex for them.", { x: 0.9, y: 5.55, w: 11.6, h: 1.1, fontFace: FONT, fontSize: 20, color: "FFFFFF", valign: "middle", margin: 0 });
    notes(s, 1);
  }

  // 3 — Solution
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Our solution");
    s.addText("“Every employee gets the right access on day one and loses all of it on their last day — with alerts when something is forgotten and an audit trail to prove it.”", { x: 0.6, y: 1.3, w: 12.1, h: 0.9, fontFace: FONT, fontSize: 19, italic: true, color: ACCENT, margin: 0, valign: "middle" });
    const features: [string, string, string, string][] = [
      ["Role templates", "One registration → one task per system", "11-admin-templates", ACCENT],
      ["Orphaned-access alerts", "Red alert when a revocation is overdue", "02-dashboard-admin", RED],
      ["GitHub automation", "Access granted and removed by a connector", "07-employee-created", NAVY_SOFT],
    ];
    features.forEach(([head, body, img, color], i) => {
      const x = 0.6 + i * 4.12;
      s.addShape("roundRect", { x, y: 2.35, w: 3.9, h: 4.6, rectRadius: 0.08, fill: { color: "FFFFFF" }, line: { color: "E2E8F0", width: 1 } });
      chip(s, x + 0.2, 2.5, 0.5, String(i + 1), color);
      s.addText(head, { x: x + 0.8, y: 2.48, w: 3.0, h: 0.48, fontFace: FONT, fontSize: 21, bold: true, color, margin: 0, valign: "middle" });
      s.addText(body, { x: x + 0.2, y: 3.0, w: 3.5, h: 0.75, fontFace: FONT, fontSize: 17, color: INK, margin: 0, valign: "top" });
      image(s, shot(img), x + 0.15, 3.8, 3.6, 3.0, true);
    });
    notes(s, 2);
  }

  // 4 — Users & scope
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Users & MVP scope");
    card(s, 0.6, 1.5, 3.9, 2.2, "HR", ["Registers joiners", "Starts offboarding", "Follows progress"], AMBER);
    card(s, 4.72, 1.5, 3.9, 2.2, "IT", ["Works the task queue", "Done / failed + note", "Retries automation"], ACCENT);
    card(s, 8.84, 1.5, 3.9, 2.2, "Security admin", ["Systems & templates", "Orphan alerts, settings", "Audit log + CSV"], RED);
    card(s, 0.6, 3.95, 6.0, 3.0, "In the MVP", ["Login with roles, server-side RBAC", "Onboarding → GRANT tasks", "Offboarding → REVOKE tasks", "Orphan alerts and dashboard", "GitHub automation + audit log"], GREEN);
    card(s, 6.74, 3.95, 6.0, 3.0, "Roadmap", ["Google Workspace, Microsoft 365, Slack", "Email / chat notifications", "HR system import", "Multi-tenant SaaS, mobile app"], MUTED);
    notes(s, 3);
  }

  // 5 — Planning
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Project planning", "Time-boxed, milestone-driven, AI-assisted");
    const wbs = ["1 Project mgmt", "2 Analysis & design", "3 Development", "4 Testing", "5 Documentation", "6 Pitch"];
    wbs.forEach((label, i) => {
      s.addShape("roundRect", { x: 0.6 + i * 2.04, y: 1.9, w: 1.9, h: 0.65, rectRadius: 0.06, fill: { color: NAVY }, line: { color: NAVY } });
      s.addText(label, { x: 0.6 + i * 2.04, y: 1.9, w: 1.9, h: 0.65, fontFace: FONT, fontSize: 16, bold: true, color: "FFFFFF", align: "center", valign: "middle", margin: 2 });
    });
    const days = ["Thu 17", "Fri 18", "Sat 19", "Sun 20", "Mon 21"];
    const dayX = (i: number) => 2.2 + i * 2.15;
    s.addShape("line", { x: 2.0, y: 3.15, w: 10.6, h: 0, line: { color: "94A3B8", width: 2 } });
    days.forEach((d, i) => {
      s.addShape("ellipse", { x: dayX(i) + 0.75, y: 3.05, w: 0.2, h: 0.2, fill: { color: i === 4 ? RED : NAVY }, line: { color: "FFFFFF" } });
      s.addText(i === 4 ? `${d} · Pitch` : d, { x: dayX(i) - 0.2, y: 2.65, w: 2.1, h: 0.38, fontFace: FONT, fontSize: 16, bold: true, color: i === 4 ? RED : INK, align: "center", margin: 0 });
    });
    s.addText("Planned", { x: 0.6, y: 3.45, w: 1.4, h: 0.42, fontFace: FONT, fontSize: 16, bold: true, color: MUTED, margin: 0, valign: "middle" });
    s.addText("Actual (git)", { x: 0.6, y: 4.45, w: 1.4, h: 0.42, fontFace: FONT, fontSize: 16, bold: true, color: MUTED, margin: 0, valign: "middle" });
    const plannedDay: Record<string, number> = { M1: 0, M2: 1, M3: 2, M4: 3, M5: 3, M6: 3 };
    const perDay = new Map<number, number>();
    for (const m of MILESTONES.filter((x) => x.id !== "Stretch")) {
      const d = plannedDay[m.id]!;
      const k = perDay.get(d) ?? 0;
      perDay.set(d, k + 1);
      chip(s, dayX(d) + (k % 3) * 0.66, 3.45 + Math.floor(k / 3) * 0.48, 0.6, m.id, NAVY_SOFT);
    }
    const actualPerDay = new Map<number, number>();
    for (const m of MILESTONES.filter((x) => x.id !== "Stretch")) {
      const c = milestoneCommit(m);
      if (!c) continue;
      const d = Math.max(0, Math.min(4, Number(c.date.slice(8, 10)) - 17));
      const k = actualPerDay.get(d) ?? 0;
      actualPerDay.set(d, k + 1);
      chip(s, dayX(d) + (k % 3) * 0.66, 4.45 + Math.floor(k / 3) * 0.48, 0.6, m.id, GREEN);
    }
    s.addText("Top risks (P × I)", { x: 0.6, y: 5.55, w: 4, h: 0.4, fontFace: FONT, fontSize: 18, bold: true, color: NAVY, margin: 0 });
    const risks: [string, string, string][] = [
      ["R1 · 20", "4-day timeline → strict MVP scope", RED],
      ["R3 · 12", "GitHub fails in demo → mock + video", AMBER],
      ["R5 · 12", "AI defects → tests at every milestone", AMBER],
    ];
    risks.forEach(([id, text, color], i) => {
      chip(s, 0.6 + i * 4.12, 6.05, 1.15, id, color);
      s.addText(text, { x: 1.85 + i * 4.12, y: 5.95, w: 2.85, h: 0.65, fontFace: FONT, fontSize: 16, color: INK, margin: 0, valign: "middle" });
    });
    notes(s, 4);
  }

  // 6 — Logical architecture (same components as docs/architecture/component-diagram, drawn large for the projector)
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Logical architecture", "Layered Boundary–Control–Entity: business rules isolated from UI, database and GitHub");
    const top = 1.95;
    const height = 4.0;
    box(s, 0.6, 3.35, 1.3, 1.2, "HR · IT · Admin\nbrowser", "FFF7ED", "C2410C");
    layer(s, 2.3, top, 2.5, height, "BOUNDARY\nsrc/app", "F0F9FF", "0369A1");
    ["Pages\n(App Router)", "Server actions\n+ CSV route", "Session +\nRBAC guard"].forEach((t, i) => box(s, 2.45, top + 0.8 + i * 1.05, 2.2, 0.88, t, "E0F2FE", "0369A1"));
    layer(s, 5.2, top, 2.9, height, "CONTROL + ENTITY\nsrc/domain", "F0FDFA", ACCENT);
    ["Domain services\nlifecycle · tasks · catalog", "Business rules\ntasks · status · orphans", "Ports (interfaces)\nrepos · AccessConnector"].forEach((t, i) => box(s, 5.35, top + 0.8 + i * 1.05, 2.6, 0.88, t, "CCFBF1", ACCENT));
    layer(s, 8.5, top, 2.3, height, "INFRASTRUCTURE\nsrc/infra", "F8FAFC", MUTED);
    ["Prisma\nrepositories", "GitHub\nconnector", "Mock\nconnector", "iron-session"].forEach((t, i) => box(s, 8.65, top + 0.78 + i * 0.8, 2.0, 0.68, t, "F1F5F9", MUTED));
    layer(s, 11.15, top, 1.6, height, "EXTERNAL", "FFFBF5", "C2410C");
    box(s, 11.25, top + 0.95, 1.4, 0.9, "SQLite\ndatabase", "FFF7ED", "C2410C");
    box(s, 11.25, top + 2.25, 1.4, 0.9, "GitHub\nREST API", "FFF7ED", "C2410C");
    arrow(s, 1.9, 3.95, 0.4, 0);
    arrow(s, 4.8, 3.95, 0.4, 0);
    arrow(s, 8.1, 3.95, 0.4, 0);
    arrow(s, 10.65, top + 1.12, 0.6, 0.28);
    arrow(s, 10.65, top + 1.92, 0.6, 0.78);
    s.addText("HTTPS  →  validated commands (Zod)  →  dependency injection  →  database and GitHub API", { x: 0.6, y: 6.15, w: 9.2, h: 0.5, fontFace: FONT, fontSize: 16, color: MUTED, margin: 0, valign: "middle" });
    s.addText(`${covText} domain coverage`, { x: 9.95, y: 6.15, w: 2.8, h: 0.5, fontFace: FONT, fontSize: 18, bold: true, color: GREEN, align: "right", margin: 0, valign: "middle" });
    notes(s, 5);
  }

  // 7 — Physical architecture (same elements as docs/architecture/deployment-diagram)
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Physical architecture", "One container, one command: docker compose up");
    box(s, 0.6, 1.9, 2.6, 0.85, "Web browser\nHR · IT · Admin", "FFF7ED", "C2410C");
    arrow(s, 1.9, 2.75, 0, 0.75);
    s.addText("HTTP :3000 + session cookie", { x: 2.05, y: 2.9, w: 3.2, h: 0.45, fontFace: FONT, fontSize: 16, color: MUTED, margin: 0 });
    layer(s, 0.6, 3.5, 4.7, 3.4, "Docker host (Windows / Linux)", "F8FAFC", NAVY);
    box(s, 0.8, 4.15, 4.3, 0.95, "Container: Next.js · Node 22 · port 3000\nmigrations + seed on start", "E0F2FE", "0369A1");
    box(s, 0.8, 5.35, 2.05, 1.25, "Volume\nSQLite database", "CCFBF1", ACCENT);
    box(s, 3.05, 5.35, 2.05, 1.25, ".env secrets\n(never committed)", "FEF3C7", AMBER);
    layer(s, 6.15, 1.9, 2.45, 5.0, "GitHub (cloud)", "F8FAFC", NAVY);
    box(s, 6.3, 2.6, 2.15, 1.05, "Repository\nUAX-OnBoard", "F1F5F9", MUTED);
    box(s, 6.3, 4.1, 2.15, 1.05, "REST API\napi.github.com", "FFF7ED", "C2410C");
    box(s, 6.3, 5.6, 2.15, 1.05, "Actions CI\ntests · build · E2E", "F1F5F9", MUTED);
    arrow(s, 5.1, 4.62, 1.2, 0);
    s.addText("HTTPS\n+ token", { x: 5.3, y: 3.75, w: 0.85, h: 0.8, fontFace: FONT, fontSize: 16, color: MUTED, margin: 0, align: "center" });
    const stack = ["Next.js + TypeScript", "Tailwind CSS", "SQLite via Prisma", "iron-session + bcrypt", "Octokit (GitHub REST)", "Docker Compose", "GitHub Actions CI", "Vitest · Playwright · axe"];
    s.addText("Stack", { x: 8.95, y: 1.9, w: 3.8, h: 0.45, fontFace: FONT, fontSize: 20, bold: true, color: NAVY, margin: 0 });
    stack.forEach((t, i) => chip(s, 8.95, 2.45 + i * 0.55, 3.8, t, i % 2 === 0 ? NAVY : ACCENT));
    notes(s, 6);
  }

  // 8–11 — Demo, one slide per step, with screenshots of the running application
  DEMO_STEPS.forEach((step, i) => {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, `Demo ${i + 1}/${DEMO_STEPS.length} · ${step.title}`);
    chip(s, 8.2, 0.5, 3.0, "Real app · mock mode", NAVY_SOFT, "FFFFFF", 16);
    chip(s, 11.33, 0.5, 1.4, step.role, ACCENT, "FFFFFF", 18);
    // Each screenshot gets the width it needs to fill the height; a narrow one leaves more room to the other.
    const top = 1.85;
    const maxH = 4.1;
    const gap = 0.25;
    const total = 12.13 - gap;
    const files = step.images.map((name) => asset("docs", "screenshots", "demo", `${name}.png`));
    const natural = files.map((file) => {
      const { width, height } = pngSize(file);
      return (maxH * width) / height;
    });
    const [n0, n1] = [natural[0] ?? total, natural[1] ?? total];
    const widths = n0 < total / 2 ? [n0, total - n0] : n1 < total / 2 ? [total - n1, n1] : [total / 2, total / 2];
    let x = 0.6;
    files.forEach((file, k) => {
      const w = widths[k] ?? total / 2;
      s.addText(step.captions[k] ?? "", { x, y: 1.35, w, h: 0.4, fontFace: FONT, fontSize: 17, bold: true, color: NAVY, margin: 0 });
      const size = fit(file, w, maxH);
      image(s, file, x, top, w, size.h, true);
      const free = maxH - size.h;
      if (k === 0 && step.notice.length > 0 && free > 1.4) {
        s.addText(
          step.notice.map((t) => ({ text: t, options: { bullet: { indent: 16 }, breakLine: true } })),
          { x: x + 0.1, y: top + size.h + 0.3, w: w - 0.2, h: free - 0.3, fontFace: FONT, fontSize: 18, color: INK, valign: "top", margin: 0, paraSpaceAfter: 6 },
        );
      }
      x += w + gap;
    });
    s.addShape("roundRect", { x: 0.6, y: 6.15, w: 12.13, h: 0.85, rectRadius: 0.08, fill: { color: NAVY }, line: { color: NAVY } });
    s.addText(step.takeaway, { x: 0.9, y: 6.15, w: 11.6, h: 0.85, fontFace: FONT, fontSize: 19, color: "FFFFFF", valign: "middle", margin: 0 });
    notes(s, 7 + i);
  });

  // 9 — AI pipeline
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "AI pipeline", "Chat → CLAUDE.md → Claude Code → tests → CI, with human review at every milestone");
    const steps: [string, string, string][] = [
      ["Claude (chat)", "idea, business case, requirements", "FFF7ED"],
      ["CLAUDE.md", "specification with FR / NFR IDs", "FEF3C7"],
      ["Claude Code", "code, tests, diagrams, docs, slides", "CCFBF1"],
      ["Automated checks", "lint · types · Vitest · Playwright · axe", "E0F2FE"],
      ["GitHub + Actions", "commit per milestone, CI", "F1F5F9"],
      ["Human review", "by the team", "FEE2E2"],
    ];
    steps.forEach(([head, body, fill], i) => {
      const x = 0.6 + i * 2.06;
      box(s, x, 2.0, 1.75, 1.7, "", fill, "94A3B8");
      s.addText(head, { x, y: 2.05, w: 1.75, h: 0.5, fontFace: FONT, fontSize: 16, bold: true, color: NAVY, align: "center", valign: "middle", margin: 2 });
      s.addText(body, { x, y: 2.5, w: 1.75, h: 1.15, fontFace: FONT, fontSize: 16, color: INK, align: "center", valign: "top", margin: 3 });
      if (i < steps.length - 1) arrow(s, x + 1.75, 2.85, 0.31, 0);
    });
    s.addText("↺  failures fed back to Claude Code · decisions fed back into the specification", { x: 0.6, y: 3.85, w: 12.1, h: 0.45, fontFace: FONT, fontSize: 16, italic: true, color: MUTED, align: "center", margin: 0 });
    stat(s, 0.6, 4.5, 2.85, 2.2, String(codeStats.srcFiles), "source files generated");
    stat(s, 3.7, 4.5, 2.85, 2.2, String(testTotals.all.length), "automated tests");
    stat(s, 6.8, 4.5, 2.85, 2.2, String(defects.length), "problems found and fixed", AMBER);
    stat(s, 9.9, 4.5, 2.85, 2.2, `${timeSaved.low}–${timeSaved.high} h`, "time saved (estimate)", GREEN);
    notes(s, 11);
  }

  // 10 — Testing & quality
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Testing & quality", "Every test named after the requirement it verifies (V-Model)");
    stat(s, 0.6, 1.95, 3.9, 2.4, `${testTotals.passed}/${testTotals.all.length}`, "automated tests passing", GREEN);
    stat(s, 4.72, 1.95, 3.9, 2.4, covText, "domain line coverage (target ≥ 80 %)", GREEN);
    stat(s, 8.84, 1.95, 3.9, 2.4, String(axeSeriousCritical), `serious/critical axe violations (${axe.length} page states)`, GREEN);
    const levels: [string, number][] = [
      ["Unit", testTotals.unit.length],
      ["Integration (SQLite)", testTotals.integration.length],
      ["End-to-end (Playwright)", testTotals.e2e.length],
    ];
    levels.forEach(([label, n], i) => {
      s.addShape("roundRect", { x: 0.6 + i * 4.12, y: 4.7, w: 3.9, h: 0.8, rectRadius: 0.06, fill: { color: ACCENT_LIGHT }, line: { color: ACCENT_LIGHT } });
      s.addText(`${label}: ${n}`, { x: 0.6 + i * 4.12, y: 4.7, w: 3.9, h: 0.8, fontFace: FONT, fontSize: 18, bold: true, color: ACCENT, align: "center", valign: "middle", margin: 0 });
    });
    s.addText("CI (GitHub Actions): lint → format → type-check → migrate + seed → tests + coverage → build → E2E", { x: 0.6, y: 5.9, w: 12.1, h: 0.5, fontFace: FONT, fontSize: 18, color: INK, margin: 0 });
    s.addText(ciGreen && ci ? `✓ Green on main (run of ${ci.date}, commit ${ci.commit})` : "Runs on every push and pull request to main", { x: 0.6, y: 6.4, w: 12.1, h: 0.45, fontFace: FONT, fontSize: 16, bold: ciGreen, color: ciGreen ? GREEN : MUTED, margin: 0 });
    notes(s, 12);
  }

  // 11 — Lessons learned
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Lessons learned");
    const lessons: [string, string, string][] = [
      ["Scope control", "A strict MVP with Must / Should / Stretch priorities made 4 days realistic.", ACCENT],
      ["Specification quality", "The better the specification (CLAUDE.md), the better the AI output.", NAVY_SOFT],
      ["Human review of AI output", "The AI made mistakes; tests and human review caught them.", RED],
    ];
    lessons.forEach(([head, body, color], i) => {
      const y = 1.6 + i * 1.8;
      s.addShape("ellipse", { x: 0.6, y, w: 1.3, h: 1.3, fill: { color }, line: { color } });
      s.addText(String(i + 1), { x: 0.6, y, w: 1.3, h: 1.3, fontFace: FONT, fontSize: 44, bold: true, color: "FFFFFF", align: "center", valign: "middle", margin: 0 });
      s.addText(head, { x: 2.2, y: y + 0.05, w: 10.4, h: 0.6, fontFace: FONT, fontSize: 26, bold: true, color, margin: 0 });
      s.addText(body, { x: 2.2, y: y + 0.65, w: 10.4, h: 0.6, fontFace: FONT, fontSize: 20, color: INK, margin: 0 });
    });
    notes(s, 13);
  }

  // 12 — Roadmap & business value
  {
    const s = pptx.addSlide({ masterName: "CONTENT" });
    title(s, "Roadmap & business value");
    const roadmap = ["Workspace, M365, Slack", "Notifications", "HR import", "Multi-tenant SaaS", "Access reviews"];
    roadmap.forEach((t, i) => {
      const x = 0.6 + i * 2.46;
      s.addShape("roundRect", { x, y: 1.75, w: 2.1, h: 1.45, rectRadius: 0.08, fill: { color: i % 2 === 0 ? NAVY : NAVY_SOFT }, line: { color: NAVY } });
      s.addText(`${i + 1}`, { x: x + 0.1, y: 1.8, w: 0.5, h: 0.45, fontFace: FONT, fontSize: 18, bold: true, color: "5EEAD4", margin: 0 });
      s.addText(t, { x: x + 0.1, y: 2.15, w: 1.9, h: 0.95, fontFace: FONT, fontSize: 17, bold: true, color: "FFFFFF", align: "center", valign: "middle", margin: 0 });
      if (i < roadmap.length - 1) arrow(s, x + 2.1, 2.47, 0.36, 0, ACCENT);
    });
    card(s, 0.6, 3.75, 6.0, 2.9, "Business model", ["SaaS subscription", "Priced per active employee per month", "Low entry cost for SMEs, grows with the customer"], ACCENT);
    card(s, 6.74, 3.75, 6.0, 2.9, "Value for the customer", ["Productive from day one", "No forgotten access after the last day", "Audit evidence (ISO/IEC 27001, GDPR)"], GREEN);
    notes(s, 14);
  }

  // 13 — Thank you
  {
    const s = pptx.addSlide();
    s.background = { color: NAVY };
    s.addShape("rect", { x: 0, y: 0, w: 0.25, h: 7.5, fill: { color: ACCENT }, line: { color: ACCENT } });
    s.addText("Thank you", { x: 0.9, y: 1.7, w: 11.5, h: 1.2, fontFace: FONT, fontSize: 60, bold: true, color: "FFFFFF", margin: 0 });
    s.addText("Questions?", { x: 0.9, y: 2.9, w: 11.5, h: 0.8, fontFace: FONT, fontSize: 34, color: "5EEAD4", margin: 0 });
    s.addText(PROJECT.repoUrl, { x: 0.9, y: 4.2, w: 11.5, h: 0.6, fontFace: FONT, fontSize: 24, color: "FFFFFF", margin: 0, hyperlink: { url: PROJECT.repoUrl } });
    s.addText(PROJECT.team.join("   ·   "), { x: 0.9, y: 5.3, w: 11.5, h: 0.5, fontFace: FONT, fontSize: 20, color: "CBD5E1", margin: 0 });
    notes(s, 15);
  }

  return pptx;
}

// ------------------------------------------------------------------ pitch script (markdown)

/** Consecutive slides of the same presenter, e.g. "Part 1 — Javier Gómez: slides 1–5 (0:00–3:30)". */
function parts(): string {
  const runs: { presenter: string; first: number; last: number; start: number; end: number }[] = [];
  let clock = 0;
  SLIDES.forEach((s, i) => {
    const run = runs[runs.length - 1];
    if (run && run.presenter === s.presenter) {
      run.last = i + 1;
      run.end = clock + s.seconds;
    } else {
      runs.push({ presenter: s.presenter, first: i + 1, last: i + 1, start: clock, end: clock + s.seconds });
    }
    clock += s.seconds;
  });
  return runs
    .map((r, k) => `**Part ${k + 1} — ${r.presenter}:** slides ${r.first}–${r.last} (${mmss(r.start)}–${mmss(r.end)}, ${mmss(r.end - r.start)})`)
    .join("  \n");
}

function buildScript(): string {
  let cumulative = 0;
  const timing = SLIDES.map((s, i) => {
    cumulative += s.seconds;
    return `| ${i + 1} | ${s.title} | ${s.presenter} | ${mmss(s.seconds)} | ${mmss(cumulative)} | ${words(s.script)} | ${mmss(spokenSeconds(s.script))} |`;
  });
  const body = SLIDES.map((s, i) => {
    const parts = [`### ${i + 1}. ${s.title} — ${mmss(s.seconds)}`, "", `**Presenter:** ${s.presenter}`, ""];
    parts.push(`> ${s.script}`);
    if (s.cues) parts.push("", `_Cues:_ ${s.cues.replace(/\n/g, " ")}`);
    return parts.join("\n");
  });
  const spokenTotal = SLIDES.reduce((n, s) => n + spokenSeconds(s.script), 0);
  return `# OnBoard — Pitch script (10 minutes)

${PROJECT.subtitle} · ${PROJECT.course} · ${PROJECT.university} · Pitch: ${PROJECT.pitchDate}

Generated by \`npm run build:pptx\` from the same source as the speaker notes of \`OnBoard_Pitch.pptx\`, so the
script and the slides always match. Numbers come from the latest real test reports and the AI log.

## Timing

Reading speed assumed: ~130 words per minute. The demo (slides 8–11, ${mmss(DEMO_STEPS.reduce((n, d) => n + d.seconds, 0))}) is
presented with screenshots of the running application, one slide per step of the demo script, so the pitch does not
depend on a laptop, the network or a live database.

| # | Slide | Presenter | Target | Cumulative | Words | Read-aloud estimate |
|---|---|---|---|---|---|---|
${timing.join("\n")}
| | **Total** | | **${mmss(TOTAL)}** | | | read-aloud total: ${mmss(spokenTotal)} |

${parts()}

If a presenter is absent on the day, another member takes their slides (the notes of every slide contain the full script).

## Before the pitch (checklist)

1. Laptop on power, notifications off, slides tested on the projector (screenshots readable from the back of the room).
2. Open \`OnBoard_Pitch.pptx\` in presenter view (notes visible to the presenter). The demo slides (8–11) are
   screenshots of the real application, taken by \`npm run screenshots\` in **mock mode** (team decision): nothing has
   to run during the pitch.
3. Optional, only if the jury asks to see the application live after the Q&A: double-click \`start-demo.cmd\` before
   the pitch (it resets the demo data and opens the browser on the login page), or keep the backup video
   \`deliverables/demo-backup.webm\` (the same four steps, recorded from the real application) ready to play.

## Script

${body.join("\n\n")}

## Likely questions (prepared answers)

- **Why only GitHub is automated?** It has a free, well-documented API and shows the full pattern (grant, revoke, errors, retry). Other systems are tracked as manual tasks; new connectors implement the same \`AccessConnector\` interface.
- **Why is the demo in mock mode?** So that a ten-minute pitch does not depend on a token or on the network. Real mode is the same code path, selected with \`GITHUB_MODE=real\` and a fine-grained token; it is covered by unit tests against a faked GitHub API (grant, revoke, cancelled invitation, error messages).
- **What access would an employee get on GitHub?** The connector asks for the lowest level (read). GitHub only applies that on organisation repositories; our demo repository is personal, so collaborators get write access. The task note records the level GitHub reports, and offboarding removes it.
- **What if HR types the wrong GitHub username?** The task fails with a readable error; HR corrects the username on the employee page and OnBoard retries the task. Once access is granted the username is locked, so the revocation always targets the same account.
- **Is the application itself secure?** Passwords are hashed with bcrypt, the session cookie is encrypted and httpOnly, every page and action checks the role on the server, and automated tests request every protected page as each role. Known limits of the MVP: no login rate limiting, no MFA or SSO.
- **What happens if GitHub is down?** The task becomes FAILED with a readable error, the workflow is not blocked, and IT can retry (NFR-03). Overdue revocations are flagged as orphaned access.
- **How do you know the AI code is correct?** ${testTotals.all.length} automated tests named after the requirements, ${covText} line coverage on the domain, CI, and human review of every milestone; the AI log lists the mistakes found.
- **Is the audit log really immutable?** Yes: database triggers reject any update or delete of audit entries, and the application has no edit or delete function (NFR-07).
${perf ? `- **Is it fast enough?** With ${perf.employees} employees and ${perf.tasks} tasks, the slowest page answers in ${Math.max(...perf.pages.map((x) => x.p95))} ms at the 95th percentile, against a target of 500 ms (NFR-02, \`npm run perf:check\`).\n` : ""}- **Why SQLite?** Zero installation for an MVP and a demo; Prisma allows moving to PostgreSQL by changing the provider.
- **What about personal data (GDPR)?** Only the data the process needs is stored (name, work email, department, optional GitHub username, dates); retention would be defined with the company.

## Rehearsal guide

1. Rehearse the full pitch with a timer at least twice; each presenter keeps to the target time of their slides.
2. Rehearse the four demo slides alone at least three times: for each slide, say the text and point at the two
   elements named in the cues (left screenshot, then right screenshot). Keep each step to its target time.
3. Try the application once yourself (\`start-demo.cmd\`) following the same four steps, so you can answer questions
   about what happens between the screenshots.
`;
}

async function main(): Promise<void> {
  if (TOTAL > 600) throw new Error(`Pitch is ${mmss(TOTAL)}, longer than 10:00`);
  mkdirSync(path.dirname(OUT_PPTX), { recursive: true });
  await buildDeck().writeFile({ fileName: OUT_PPTX });
  writeFileSync(OUT_SCRIPT, buildScript());
  console.log(`Written ${path.relative(ROOT, OUT_PPTX)} and ${path.relative(ROOT, OUT_SCRIPT)} (total ${mmss(TOTAL)})`);
  for (const [i, s] of SLIDES.entries()) {
    console.log(`${String(i + 1).padStart(2)} ${s.title.padEnd(26)} target ${mmss(s.seconds)}  words ${String(words(s.script)).padStart(3)}  read ${mmss(spokenSeconds(s.script))}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
