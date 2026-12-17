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
| Team               | Rodrigo Yepes Rubio · Gabriel Hernanz · [Team member 3 — TBC]                                                |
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

## Quick start (Windows PowerShell)

```powershell
npm install
Copy-Item .env.example .env
npm run setup
npm run dev
```

Open http://localhost:3000 and sign in with `hr@onboard.local`, `it@onboard.local` or `admin@onboard.local`
(password `Demo1234!`).

The complete README (features, screenshots, architecture, Docker, tests, real GitHub mode) is finalised in Milestone 4.
