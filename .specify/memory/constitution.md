<!--
Sync Impact Report
- Version change: (template, unversioned) -> 1.0.0
- Modified principles: none (first adoption)
- Added sections: Core Principles I-X, Technical Boundaries, Development Workflow, Governance
- Removed sections: none
- Templates:
  - .specify/templates/plan-template.md: ✅ no change (Constitution Check is filled from this file)
  - .specify/templates/spec-template.md: ✅ no change
  - .specify/templates/tasks-template.md: ✅ updated (tests for rules are mandatory, not optional)
  - .specify/templates/checklist-template.md: ✅ no change
  - CLAUDE.md: ✅ no change (Spec Kit managed block only)
- Deferred TODOs: none
- Source: "Constitution" section of docs/requirements.md (principles 1-10), plus rules
  from docs/tech-stack.md and the project rules given for the whole project.
-->
# Daily Goal Tracker Constitution

## Core Principles

### I. One Bad Day Is Noise
No screen, message or rule MUST treat a single bad day as failure.
A bad day after good days MUST NOT lower a goal's status.

### II. The Owner's Answers Are the Only Source of Scores
No AI, import or background job MUST create or change an answer. Scores come
only from answers the owner gave.

### III. Same Answers, Same Status
Status MUST come from a pure, tested function with no clock, network or
database access inside it. Dates and "now" MUST be passed in as arguments.

### IV. Answers Are Never Lost
Each tap MUST be saved at once. Scores and statuses are derived data and MUST be
rebuildable from answers at any time.

### V. The Night Must Be Easy
A check-in for three goals MUST take under two minutes, using taps only.

### VI. The App Never Calls an AI Service
Claude may call the app. The app MUST NOT call Claude or any AI service, and no
AI SDK may be added.

### VII. Kind Words
The app MUST NOT show the words streak, broken, failed, lost or missed. An
unanswered day is called "not answered". This covers every user-visible text,
including warnings and notifications.

### VIII. Private by Default
There is one owner. The app MUST open with a password, and without it no goal,
answer or setting can be seen or changed.

### IX. Small Releases
Each release MUST be usable on its own and MUST NOT require re-entering a goal
or an answer. Work is done one release at a time, and nothing marked for a later
release is built, stubbed or prepared, except data the requirements say to
store from release 1.

### X. Test First for Rules (NON-NEGOTIABLE)
Automated tests for status, scoring, dates and goal import checks MUST be
written before the code they test, and MUST fail first. Every test vector and
property in "Status rules" of `docs/requirements.md` MUST be an automated test.

## Technical Boundaries

- `docs/requirements.md` is the source of truth for what to build.
  `docs/tech-stack.md` says which tools to use. If they disagree,
  `requirements.md` wins.
- A library not listed in `docs/tech-stack.md` MUST NOT be added without asking
  the owner and giving a one-line reason in the plan.
- Status and scoring live in `packages/core` as pure functions. Only
  `packages/db` talks to the database.
- Scores are compared with whole numbers, not decimals (for example
  `3 * good >= 2 * due`), so that 2 of 3 is a good day.
- Secrets MUST stay out of the repository. Only `.env.example`, with names
  only, is committed. Logs MUST NOT contain the password, answers, notes, goal
  text, keys or notification addresses.

## Development Workflow

- Every spec, plan, task, test and commit message MUST use the requirement IDs
  it covers.
- If the requirement files do not answer something, the question goes to the
  owner and `requirements.md` is updated before work continues. Nothing is
  guessed.
- Each Spec Kit command runs once, and work stops after it for the owner's
  review.
- A release is done only when its acceptance scenarios pass and all earlier
  scenarios still pass.

## Governance

This constitution supersedes other practices in this repository. An amendment
MUST be written down, approved by the owner, and followed by a check that the
templates in `.specify/templates/` still agree with it. Versions follow semantic
versioning: MAJOR for removing or redefining a principle, MINOR for adding a
principle or section or materially expanding guidance, PATCH for wording
fixes. Every plan MUST pass the Constitution Check against this file, and any
violation MUST be justified in the plan's Complexity Tracking table.

**Version**: 1.0.0 | **Ratified**: 2026-12-18 | **Last Amended**: 2026-12-18
