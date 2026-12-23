# Forge — App Flow Document

**Version:** 1.1 · 23 December 2026  
**Status:** Final reviewed functional interaction baseline for Phase 0. Original UI design, usability and live/provider behaviour await implementation.  
**Normative companions:** Forge PRD v1.0; Engineering Implementation Plan v1.1; Reference Feature and Architecture Parity Matrix v1.0.  
**Design companions:** Technical Requirements Document v1.1; Database Schema Design v1.1.

## 1. Purpose and design principles

PRD v1.0 controls product scope; the parity matrix v1.0 controls acceptance, and the implementation plan v1.1 controls sequencing. This document specifies how the single owner navigates Forge, what each screen must communicate, what actions cause durable changes and how blocked, uncertain or failed operations recover. It does not prescribe a visual clone of the upstream application. Forge is an original dark-first engineering workspace with accessible light theme, responsive design, clear hierarchy and minimal information noise.

**Task is not job:** a task is a product/work item; a job is an attempt to complete scoped work in one repository. A job has execution attempts and turns. Never conflate their lifecycle or show a task as done merely because an agent stops.

**Intent is not outcome:** UI submits a validated intent and shows receipt, then tracks durable events. A queued, retrying, unknown or unconfirmed provider result is not successful. Every action shows actual evidence, current permissions, cost and status appropriate to it.

**Human remains in control:** fresh installation manual delegation, manual merge, manual deployment, concurrency one, no billable work until approved. Agent output cannot approve spending, production changes, secrets or provider switching. Live/provider operations require explicit owner authorisation; for learning use disposable local fakes and fixtures.

## 2. Actors and context

| Actor | Role | Boundary |
|---|---|---|
| Owner | Plan, manage backlog, review, delegate, steer, approve, operate, learn | Sole human account; step-up for sensitive actions |
| Agent | Investigate, edit, test, ask, report, request PR | Restricted sandbox; no privileged external mutation, approval or DB access |
| Workflow/reconciliation | Persist progression, schedule work, verify, manage provider effects and recovery | Authoritative policy checks, scoped ports and audit |
| Verified source | GitHub issue/Linear/Slack event or linked-owner action | Signed, deduped, identity-mapped, scope checked; never trusted free-text authority |
| Provider | GitHub, Render, Vercel, coding-agent provider, local runner | Capability and observed state may be delayed/unknown; normalise, never overclaim |

All main routes require the designated owner. The public surface is limited to authentication callbacks, signature-verified webhook endpoints and minimal infrastructure liveness. No public registration, invitation/team management or personal browser access.

## 3. Navigation map

```mermaid
flowchart TD
  A[Open Forge] --> B{Owner setup complete?}
  B -->|No| S[Secure bootstrap and sign-in]
  B -->|Yes| L[Sign in]
  S --> H[Home]
  L --> H
  H --> P[Projects]
  H --> T[Task board]
  H --> R[Repositories]
  H --> J[Jobs]
  H --> I[Inbox]
  H --> D[Deployments and environments]
  H --> K[Intelligence and knowledge]
  H --> G[Settings]
  P --> PD[Project detail and milestones]
  PD --> T
  PD --> R
  T --> TD[Task detail]
  TD -->|Dispatch scoped task| JD[Job detail]
  J --> JD
  JD --> Y[Timeline, evidence, PR, controls]
  I --> JD
  I --> D
  G --> Q[Identity, integrations, agents, budgets, policies, secrets, health]
  P --> PL[Planning and templates]
  G --> AR[Automation and runner]
```

### 3.1 Route inventory and phases

| Route | Core content and primary action | Phase |
|---|---|---|
| /setup, /login, /settings/account | Secure owner bootstrap, GitHub OAuth/passkeys, session/recovery and linked identity | 1 |
| /home | Real projects, needs attention, upcoming milestones, job/deploy widgets as available, budget/health freshness | 1–4 |
| /projects | Search/filter projects, create/archive, select active project | 1 |
| /projects/[id] | Brief, milestones, linked repos, task progress, blocker/risk/next actions, project activity | 1 |
| /board, /tasks/[id] | Filterable task Kanban/list, details, labels/priority/deps, repo scope, jobs, explicit delegate | 1–2 |
| /repositories, /repositories/[id] | Connect/import selected repos, metadata, scoped config, setup recipe, agent defaults and secret refs | 1–2 |
| /jobs, /jobs/[id] | Jobs board/list; status/stage, attempts/turns, timeline, questions/control, diff/files, checks, PR/evidence/cost | 2–3 |
| /jobs/[id]/commands | Restricted one-off command input/result/exit status; owner control required | 3 |
| /inbox | Deduped questions, review requests, failures, stale approvals, budget and recovery actions | 2–4 |
| /settings/{agents,integrations,budgets,secrets,policies,health,backups} | Capability/connection, limits, metadata-only secrets, manual defaults, recovery and freshness | 1–4 |
| /deployments, /projects/[id]/environments | History/logs/preview, exact commit and target, desired/observed config; approved operations | 4 |
| /intelligence | Repo index/search, quality/coverage, health, DORA, Pipeline Doctor | 4 |
| /knowledge | Searchable learning notes, ADRs, runbooks and evidence-linked knowledge | 4 |
| /planning, /templates | Editable advisory plans/tasks, reviewed scaffold previews and custom templates | 4–5 |
| /automation, /runner | Rules/trial/enable/pause, runner enrollment, offline/lease/health | 5 |

Layout: persistent navigation in wide view, accessible compact navigation on small screens; project/repo context shown where needed; global search initially projects/tasks/jobs, later repository/knowledge. No link to unfinished features as if working; show disabled state with phase/capability if needed, not inert buttons. Every detail route can be revisited/bookmarked subject to session and ownership.

## 4. Shared interaction conventions

| Condition | Required experience |
|---|---|
| Loading | Meaningful skeleton/spinner, no invented values; disable duplicate submit without blocking safe navigation |
| Empty | Explain missing data and relevant primary action (e.g. create first project, connect repository) |
| Validation error | Preserve editable input; field-specific message plus summary; no external call |
| Unauthorized / revoked | Sign in/reconnect or denied result; no resource leakage or unsafe retry |
| Stale/conflict | Refresh exact resource/head/lease; explain changed state; new approval if material change |
| Queued / pending | Show durable intent ID/status and estimated/unknown wait; not success |
| Waiting | Show reason, current driver, required action, dependency/budget/CI/provider status |
| Unknown provider outcome | Explicit uncertain state + last observation time; reconcile existing effect, no blind retry |
| Error / failure | Safe redacted details, correlation ID, evidence and allowed retry/repair/stop option |
| Offline | Preserve acknowledged state, label cached/stale, reconnect from cursor; no pretend mutation |
| Destructive/paid/sensitive | Confirmation describes exact target, effect, cost/cap, policy, expiry and stale conditions |
| Accessibility | Keyboard navigation, focus return, labels, clear status beyond colour, reduced motion, responsive layout and readable contrast |

Use immutable IDs for navigation. Success toast only after durable local receipt for local commands, and observed provider result for external outcome. A command receipt may be Accepted without having performed effect. The same request sent twice returns the original result; stale target returns conflict. For unknown outcome after disconnect, open current record rather than submit a fresh operation.

## 5. AF-01 — Owner onboarding and account recovery

**Entry:** first launch, secure setup token/process not public registration. **Phase:** 1, prototype in 0. **Acceptance:** FG-AUTH-01..08, FG-EX-13/14.

1. Setup path checks if designated owner exists; if complete, redirect to sign-in. If not, use owner-authorised bootstrap configuration.
2. Sign in through verified GitHub OAuth; bind immutable provider account ID to owner; reject mismatch even if username/email similar. Display only safe identity summary.
3. Optionally enrol passkey after authenticated step-up; register challenge/origin/RP according to verified implementation. Record recovery instructions, revocable sessions and key backup reminder without exposing secret.
4. First-run checklist: set owner timezone (proposal Africa/Nairobi), currency KES, monthly limit KES 1,000, manual policies and local profile. Skip provider integration without disabling local project usage.
5. Home empty state offers **Create project** or **Connect repository** only where appropriate.
6. Later sign-in accepts configured owner auth method; expired session redirects to login preserving safe return path. Lost factor uses documented separately protected recovery path, not public bypass. Revocation closes credentials and prevents new actions; active external effects reconcile safely.

```mermaid
flowchart TD
  S[Open application] --> Q{Owner bound?}
  Q -->|No| B[Secure bootstrap]
  Q -->|Yes| L{Configured sign-in method}
  B --> V{Verified designated GitHub ID?}
  L -->|GitHub OAuth| V
  L -->|Enrolled passkey| A{Verified owner-bound assertion?}
  A -->|No| D[Denied or protected recovery]
  A -->|Yes| P
  V -->|No| D
  V -->|Yes| P{Passkey enrollment requested?}
  P -->|Yes| E[Step-up and enroll passkey]
  P -->|No| H[Home]
  E --> H
```

**Exceptions:** provider offline/invalid OAuth state → explicit error with retry; unauthorized identity → no account creation; wrong origin/replayed challenge → denied; no live integrations attached → local setup only. Audit bootstrap, enrolment/revoke, recovery and break-glass procedure without storing sensitive factor data.

## 6. AF-02 — Project creation, repository connection and milestones

**Entry:** Home → Projects → New project. **Phase:** 1. **Acceptance:** FG-TASK-02..09,12, FG-RUN-11, FG-KNOW-01, FG-EX-03/10/15.

1. Enter name, brief/goal, optional description/milestones, project-specific budget/defaults; preview defaults inherited globally. Validate and save project intent.
2. Project detail starts with empty backlog and repository list. Owner can create milestone/task without repo or agent.
3. Connect GitHub App flow: explain selected installation/repository access and whether action is live; verify authorisation and approved target. Complete provider connection outside sandbox; display repo identity, status and observed metadata, not credentials.
4. Select one or more accessible repos; confirm project associations. Duplicate association is idempotent. Explicitly select project when repo belongs to multiple projects.
5. Repo detail shows immutable provider identifier, display name, observed default branch/SHA, connection health, allowed policy, setup recipe, secret metadata and docs links; stale observation labelled.
6. Create milestones with title, optional target date, tasks. Progress is derived from actual task completion policy; no artificial progress percentage.
7. Editing/archive preserves history. Pending work / live resources require explicit handling before archive; archived project/repo/task cannot dispatch. Archive is not delete GitHub data.
8. Project detail displays risks, blockers, next action and later deployment/metrics/knowledge widgets.

**Exceptions:** no accessible repo, revoked App, provider unavailable, ambiguous project mapping, duplicate slug, archived entity; show safe reason and next action. Do not silently connect another repo or dispatch.

## 7. AF-03 — Native task board and planning

**Entry:** Project detail or Board. **Phase:** 1–2; advisory AI 4–5. **Acceptance:** FG-TASK-01..12, FG-EX-03/04/15.

- Create/edit task: title, description, acceptance criteria, priority, status, label, milestone, optional parent task, human/agent intent and one or more project-linked repositories. Dependencies must form a DAG in same project. Human task can be completed without agent job.
- Filter board by project/repo/priority/label/status/assignee-agent; drag or explicit menu commands validate current expected version and allowed transition. Show blocked reason and unmet prerequisites.
- Task states (candidate contract): backlog, ready, in_progress, in_review, done, blocked/on_hold/cancelled; archive timestamp is separate. Owner closure default, optional all required jobs verified/merged. Show active job links and actual attempt history separately.
- Multi-repo work: plan task against repo A and repo B; dispatch repository-specific jobs separately; optionally order them with job dependencies. Show partial delivery and conflicts, never one shared writable cross-repo attempt.
- Manual plan Phase 1: create brief/milestone/subtasks/dependencies and mark risks. Advanced advisory plan Phase 4 generates schema-validated proposal using authorised context; owner edits/rejects/approves conversion to tasks. Phase 5 can suggest adjustment/next work; advisory output never grants execution permissions.
- Done only when explicit task completion policy met. Agent failure leaves task actionable; owner can revise or re-delegate.

```mermaid
stateDiagram-v2
  [*] --> backlog
  backlog --> ready: acceptance and scope clear
  ready --> in_progress: owner starts work
  in_progress --> in_review: deliverable available
  in_review --> done: completion policy met
  in_review --> in_progress: request changes
  ready --> blocked: unmet dependency
  in_progress --> blocked: blocker
  blocked --> ready: resolved
  in_progress --> on_hold: owner pauses
  on_hold --> ready: resume
  backlog --> cancelled: owner cancels
  ready --> cancelled: owner cancels
  done --> [*]
  cancelled --> [*]
```

Diagram illustrates common transitions; actual legal transitions and reason attributes are defined in core policy and tested in Phase 1. Never allow drag/drop to bypass dependency, archive, expected-version or policy checks.

## 8. AF-04 — Configure agents, credentials and budget

**Entry:** Settings → Agents/Budgets/Secrets or repository defaults. **Phase:** base 1, live 2, environment scope 4. **Acceptance:** FG-ACP-02..11, FG-COST-01..12, FG-SEC-01..13.

1. Agents shows Claude Code, Codex, Cursor, Grok Build individually. Each shows connection state, supported auth modes/models, capability (questions/cancel/resume/usage), last verified date, blockers and cost classification. Unsupported or untested not labelled connected.
2. Owner chooses approved provider and API-key or documented supported subscription-login method. Confirm scope and potentially billable action; use write-only credential field or provider-authorised headless/device flow. Never reuse personal browser profile, scrape credentials or show saved secret.
3. Validation occurs in trusted server workflow; status Pending → Connected/Blocked/Invalid/Unknown. Revoke/rotate invalidates future resolution and may affect currently running jobs; surface safely. New secret metadata: name, scope, key version/status, last access, no plaintext.
4. Configure global, project, repo and job defaults; effective choice resolves job > repository > project > global. Preview immutable resolution on dispatch, including method and capability limitations.
5. Budget settings: KES 1,000/month cap, gross/credited/net, confirmed/estimated/unknown, fixed commitments, reservations, thresholds, period and estimated next cost. Until P0-08a owner decides actual basis/credit/entitlement, no paid dispatch.
6. Show concurrency one active executing job default; scope limits, queue and active reservations. Confirm changes to caps/permissions, audit them; no cap increase implied by control. Require explicit bounded funding before live trial.

**Exception:** provider disabled/expired, unsupported model/session/auth, missing quote, unknown or stale estimate, no entitlement, credit expiry, secret scope wrong. Display exact blocker, independent provider recommendation only; never silently switch provider or auth method. Cancel flow without secret persistence where appropriate.

## 9. AF-05 — Delegate a task to an agent

**Entry:** Task detail → Delegate / New job. **Phase:** 2. **Acceptance:** FG-TASK-10..12, FG-ACP-01..11, FG-JOB-01..09, FG-COST.

```mermaid
flowchart TD
  T[Task detail] --> C[Select linked repository and base]
  C --> M[Review effective agent, model, recipe and policy]
  M --> B[Preflight cost, permission, dependency and capacity]
  B -->|Blocked| X[Show reason and safe remediation]
  B -->|Valid| R[Confirm scoped dispatch]
  R --> E[Atomic intent, reservation and queue]
  E -->|Conflict or insufficient budget| X
  E -->|Accepted| J[Job detail - queued]
  J --> W[Workflow claims execution]
  W --> A[Attempt provisioning]
```

Inputs: selected project context/repo, pinned base if available, task acceptance snapshot, expected version, agent/model/auth resolution, recipe version, timeout/retry/verification limits, allowed secret refs/hosts, budget estimate and gross/net uncertainty, request ID. Owner sees what the agent may do and what it may not do (no main/production write, no arbitrary privilege, no spend beyond approved reservation).

Preflight validates owner/permission, exact project/repo membership, task ready/dependencies, repo/agent connection, policy, recipe, spawn capacity and budget. If local fake execution, label clearly. Confirm creates an immutable job and durable intent. Admitted work records reservation + outbox atomically. If capacity is unavailable and policy permits, a queued intent may hold a conservative reservation or remain explicitly unreserved and blocked from execution. Before any billable allocation the worker must atomically reserve applicable budget and claim capacity. Return accepted job ID and show queued; not agent started until observed.

**Failure handling:** button disabled while submit in flight; timeout → search by request ID/open existing job; same key reused for same input. Conflict → refresh and review; unavailable provider or unknown cost → no new billable dispatch; no extra reservation by UI. Changing agent/target after dispatch requires new explicit dispatch decision, not mutable hidden override.

## 10. AF-06 — Job detail and agent lifecycle

**Entry:** Job link or Jobs list. **Phase:** 2–3. **Acceptance:** FG-JOB-01..12, FG-RUN-01..10, FG-ACP-12..13, FG-CTRL-01..18.

A job detail page consists of:
- Header: project/repo, task link, current stage/outcome and waiting reason, effective agent/model/auth mode, current driver, run deadline, provider freshness.
- Actions contextual to policy/state: answer, steer, interrupt, takeover, hand-back, stop, retry, review changes, restricted command, request approved merge. Show disabled reasons rather than unsafe action.
- Primary timeline: attempt creation/provision, updates, commands/audited operations, questions/answers, checks, PR and external effects. Event order and correlation IDs; reconnect SSE without losing acknowledged state.
- Files/diff: commit/base/candidate head, safe path reads, changed files, redacted logs and evidence; no arbitrary filesystem traversal.
- Attempt selector: branch, sandbox identity/state, checkpoints, prior failed/lost attempts, work-loss warning.
- PR/checks: exact head, actual CI status, required/reported checks and reviews, conflict, approval validity, human review.
- Cost panel: reserved/settled/estimated/unknown usage, scoped limits, retention costs and applicable pause reason.

```mermaid
flowchart TD
  Q[Queued] --> T[Triage]
  T --> I[Investigating]
  I --> M[Implementing]
  M --> V[Verifying]
  V -->|Required baseline passed| P[Draft reviewable PR]
  V -->|Failure| F{Repair allowed?}
  F -->|Yes| M
  F -->|No| W[Waiting or failed]
  I -->|Question| W
  M -->|Question, budget, takeover, provider outage| W
  W -->|Owner answer or policy resolves| I
  W -->|Resume prior valid stage| M
  P --> CI[Await CI and owner review]
  CI -->|CI or conflict repair authorised| M
  CI -->|Exact head, gates and approval pass| G[Merged]
  CI -->|Blocked or waiting| W
  Q --> STOP[Stop requested]
  I --> STOP
  M --> STOP
  CI --> STOP
  STOP --> CONF{Termination confirmed?}
  CONF -->|Yes| C[Cancelled]
  CONF -->|No| U[Quarantined - reconcile]
```

Diagram shows common paths; actual state-machine rules and prior-stage resume reason govern transitions. Job → triage, investigating, implementing, verifying, pull_request, waiting, merged/failed/cancelled outcome. Attempt → allocated, provisioning, running, waiting, finishing, retired/failed/terminated. Turn → pending, running, completed/interrupted/failed/expired. A job may wait or remain open after PR handover; task is not automatically complete.

### 10.1 Question, steering and interruption (AF-07)

1. Validated agent report asks question → worker persists open question/wait reason, Inbox dedupes and job opens question panel.
2. Owner reads question context (safe excerpts), enters answer; validate current attempt/turn/question version and authority. Submit once; accepted answer appended and worker schedules compatible next turn.
3. Agent can receive steer during active turn under its capability; if not supported, enqueue bounded next-turn context. User sees whether applied or pending. No guaranteed immediate interruption unless provider proves it.
4. Interrupt records control intent, fences stale reports; confirm turn stopped or isolate/reconcile unknown. Job is not falsely marked cancelled.
5. Review proposed repair/answer; action history persists. Resume session only where supported, otherwise new session labelled with safe summary.
6. If question is stale/answered or task changed, show current latest question and require new review; no duplicate answer event.

### 10.2 Owner takeover and hand-back (AF-08)

1. Owner chooses Take over; confirmation explains stopping/fencing agent, exclusive driver, any residual running process uncertainty, budget.
2. Record takeover requested; workflow cancels/fences current agent and confirms isolation. Until confirmed, owner controls are not enabled; quarantine unknown.
3. Once exclusive lease active, show Owner controlling, pause automation, allow scoped files/diff and restricted command surface. Run one command as restricted execution user with safe cwd/argv, timeout/output caps; show pending, output/exit and audit. No host shell.
4. Hand back: review actual changes/branch/current head, active policy/budget, valid workspace/fence and prerequisite checks; invalidate stale approval. Grant agent lease via server and start new turn as appropriate.
5. If owner session/lease expires, fence it and pause/reconcile; no hidden auto-merge or immediate new owner action. User can reacquire only after confirming current state.

### 10.3 Stop, retry and sandbox loss (AF-09)

Stop requests prohibit new turns and effects. Display Stopping until provider confirms terminate/suspend as policy; unknown outcome becomes Quarantined with Inbox and outstanding resource cost reservation. Only confirmed resource cessation plus reconciliation or conservative retention of outstanding usage/invoice liability permits release of unused reservation. Suspension is not termination; show residual cost. Failed attempt remains inspectable for approved TTL; raw log/artifact expiry shows tombstone plus durable summary.

Retry an eligible failed job → confirm new attempt number, branch, last safe checkpoint, fresh cost estimate and approval. Network/worker failure may reattach **same** still-existing sandbox; deleted sandbox cannot be recreated silently under original attempt ID. New attempt can restore verified safe checkpoint, with work-loss disclosure. Retry exhausted → owner decision; no infinite agent loop.

## 11. AF-10 — Verification, review, merge and revert

**Entry:** Job detail → Checks/PR. **Phase:** baseline 2; full safe delivery 3. **Acceptance:** FG-QA-01..10, FG-CTRL-10..18 (including baseline PR handover in Phase 2; full merge and revert in Phase 3).

1. Agent proposes candidate diff. Trusted workflow validates base/head/recipe, executes baseline checks, gathers actual logs/results. A failed baseline blocks the normal draft PR path. Offer bounded repair or an explicitly unverified local evidence handover; no PR publication exception is assumed.
2. Server pushes deterministic branch and ensures **one** draft PR. UI shows Pending until GitHub readback verifies external PR number/URL and head. Sandbox has no GitHub write token.
3. Independent clean exact-head checks and CI/review results populate verification panel. Show command, exit, actual assertion and provenance; screenshot preview only if recorded. Unknown check/review set blocks merge.
4. Browser verification uses isolated headless environment, safe test credentials, configured journeys and screenshot comparisons. Display actual result and visual diff; intentional difference requires review. No personal browser or public sandbox port.
5. CI failure/conflict/review feedback → show sanitised actual failing evidence, propose repair; if permitted and budgeted, bounded repair turn and new head, re-run checks. Old approval invalidated; conflict not resolved by force-push to protected base.
6. Owner opens Review action. Display repository, exact approved head/commit, change summary and actual diff, all required check/review states, conflict, cost, policy version, environment and production auto-deploy coupling, expiry, control lease. Approval alone cannot override hard check gates.
7. Manual merge default; trial records would-merge decision, auto opt-in only for safe policy class and mandatory approval. New repositories default to manual approval; sensitive and production-impacting effects require human approval; exact target and head re-observed just before action. If changed or permission unknown, fail closed and prompt re-review.
8. Record intent → server workflow controlled merge using exact head → observe actual merge → mark result, task review/closure based on task policy. Post-merge checks health.
9. If broken main due to confirmed Forge-owned merge, only permitted exact-target safe revert under policy/approval; otherwise Inbox. Show ancestry/impact, approval, result and separate work item if manual recovery needed.

```mermaid
flowchart TD
  PR[Draft PR observed] --> H{Exact current head known?}
  H -->|No| B[Blocked - reconcile]
  H -->|Yes| V{Checks/reviews/conflicts pass?}
  V -->|No| R[Wait or bounded repair]
  R --> PR
  V -->|Yes| S{Policy and environment approval?}
  S -->|No| A[Review and approve exact head]
  A --> H
  S -->|Yes| M[Controlled merge intent]
  M --> O{Observed result?}
  O -->|Unknown| B
  O -->|Merged| P[Post-merge observe]
  P -->|Healthy| K[Evidence and completion policy]
  P -->|Failure| F[Recovery review or safe owned revert]
```

## 12. AF-11 — Inbox, notifications and external sources

**Phase:** Inbox 2, source/commands/notifications 3, email optional 5. **Acceptance:** FG-SRC-01..10, FG-CTRL.
- Inbox grouped by Questions, Review, Failure/Recovery, Budget/Connection, Needs Attention. Each condition has stable key, severity, linked project/job/attempt/head/target and current resolution. New condition reopened deliberately; duplicate deliveries not duplicate action.
- Open item shows reason, evidence, last refreshed status and safe next actions. Answer/review/retry/acknowledge/dismiss as policy permits. Dismiss notification does not erase job or override safety. Resolved condition removes active badge; audit retained.
- Configure GitHub Issues, Linear or Slack: verify owner-linked identity, select exact installation/workspace/project/repo routing, signed webhook, label/command rule and notification preferences. Optional integrations may remain disconnected without blocking native workflows.
- GitHub Issues: labelled permitted issue → one normalised durable task/job as configured; write-back actual status/PR; linked owner answer; close/unlabel requests stop per configured policy. Linear: mapped label intake/status/comments/answer. Slack: signed /factory command and shortcut, owner-mapped confirm composer, notifications/interactions for answer/review/retry/dismiss. Review actions link current exact target; stale/foreign actors refused.
- Webhook processing verifies signature/timestamp and source scope before durable acknowledgement/queued intake; owner commands require verified linked actor, while machine-generated check/deploy observations are facts only; repeats return prior receipt. Missed or out-of-order external events reconciled by poll; write-back does not create intake loop.
- Browser notification consent and optional email opt-in; redacted minimal content, links back into owner workspace; no secret/log payload or private repo data where not permitted. Avoid duplicate alerts and clearly mark unknown send outcomes.

## 13. AF-12 — Deployments, environments, IaC and secrets

**Entry:** Deployments or project environments. **Phase:** read-only metadata 1; provider integration 4; advanced automation 5. **Acceptance:** FG-DEP, FG-IAC, FG-SEC-05..08, FG-EX-10/11.

1. Settings → connect Render/Vercel (approved scope, metadata-only credentials), validate provider capabilities. Connect selected project/application target to project/repo/environment and branch; show stale/unknown mapping.
2. Environment page: development/staging/prod/custom, desired config vs observed provider metadata, last actual deployment and commit, release/promotion history, secrets names and scopes. Mark production explicitly. No config secret plaintext.
3. Deployment list: provider ID, exact commit link, state/time, env, preview URL/logs where supported; current/last-observed indicator. Missing provider mapping unknown.
4. IaC: choose repo/commit → inspect Dockerfile/Compose/Render Blueprint/Vercel config; show parsing/validation, desired/observed drift and diff with provenance. Agent suggests change through task/PR, never edits provider infrastructure directly.
5. Operations (redeploy, promote, rollback): provider advertises capability; if absent disable. Preview exact environment/target/commit, proposed action, expected side effect/risk/cost, approval requirement; explicit confirm (production approval mandatory initially). Record intent/approval, workflow calls scoped adapter, reconcile readback. Pending/unknown not success; rollback to known verified supported target only.
6. Failed deploy opens Inbox/Pipeline Doctor with actual redacted log excerpts, correlation and suggested owner-reviewed fix/recovery. Re-run after verified code/head. Auto-deploy coupling affects PR merge approval.
7. Secrets: add name/value write-only scoped repository/environment/provider; review capability and scope; save encrypted. Distinguish unapproved test/prod access; rotate/revoke across bindings and audit. No browser response, event, log or evidence shows plaintext.

## 14. AF-13 — Intelligence, knowledge, learning and operational health

**Phase:** initial metadata/logs 1–2; full 4. **Acceptance:** FG-KNOW, FG-OBS, FG-QA-11/12.
- Repository detail → Index/retrieve authorised snapshot at specific commit. Show scan state/count/last SHA/date, scoped path/exclusion controls, refresh; missing/failed scan is stale/unknown. Search results point to actual path/commit, snippets safe.
- Intelligence dashboard: filter project/repo/environment/time window; show quality/CI/coverage comparability, deployment history, availability and needs attention. DORA cards identify measure/window/source coverage, unknown if missing; show source events behind each number. Avoid invented health score if sources absent.
- Pipeline Doctor: choose CI/deployment failure → actual failed evidence and contextual suspected cause (label hypothesis), suggestions and affected commit; owner may create repair task then explicit scoped dispatch under standard budget/permission.
- Learning Journal: after job inspect generated/editable note about what changed, why, commands/tests, failures and lessons; source links to durable job/PR evidence. Owner reviews/saves as knowledge. Knowledge centre supports search, tags, project scope, ADR version/status and operational runbooks. Raw logs/screenshots may expire; durable summary and evidence status remain.
- Forge health/settings: DB/web/workflow/reconcile heartbeat, provider connection and freshness, quotas/sweeper, webhook lag, budget, latest backup/restore evidence. Show unknown rather than “green” if unreachable; safe runbook links and controlled remediation.

## 15. AF-14 — Automation, templates and local runner

**Phase:** 5. **Acceptance:** FG-ACP-14, FG-RUN-13, FG-EX-05..07/11/16.
- Create delegation rule: eligible project/repo/label/priority/task state, agent/model, permitted scope/time window/cap and dependencies. Dry-run displays matching and refused tasks with reasons, no execution. Trial logs would-dispatch. Enable explicitly within policy/budget; pause/disable/emergency stop visible. Scheduler still applies same admission and safety gates for every intent, not arbitrary prompt.
- Autonomous backlog: review prioritisation, eligibility and cost, start with scoped allowlist; owner can inspect decision and stop. No production auto-operation by default, no budget override.
- Templates: choose original/custom web/API/full-stack/infra template; preview files, recipe/tests/CI/docs and destination; AI advisory scaffold generates editable plan/file list; owner directs reviewed creation; no overwrites without explicit confirmation; verify build before claiming project ready.
- Local runner: Settings → enrol on owner's machine through documented authenticated outbound process. Display runner identity, allowed repo capabilities, lease/resource policy, connection, last seen, offline. Must qualify rootless restricted isolation, no daemon socket/host mounts/Forge DB or unrestricted credentials. Select as execution provider only if approved and compatible; offline queues or requests explicit alternative, never silently switches to paid cloud.
- Advanced deploy/recovery/diagnosis remains policy-bound: staging operations, trace/metric evidence, explicit production approvals, same exact target checks and audit.

## 16. Scenario and acceptance index

| Flow | Key acceptance scenario | Expected result |
|---|---|---|
| AF-01 | Sign in wrong GitHub ID, replay passkey challenge | Denied, no account/invite created |
| AF-02/03 | Link two repos, add dependency cycle, archive repo | DAG violation denied; archived dispatch blocked; history retained |
| AF-04/05 | Two concurrent paid dispatches, last reservation/capacity | Only admissible work accepted; unknown cost blocked |
| AF-05/06 | Duplicate request; refresh mid-turn/SSE disconnect | One job; replay committed timeline with current snapshot |
| AF-07/08 | Stale question, old driver after takeover | Reject conflict/fenced write; one owner lease |
| AF-09 | Sandbox lost, stop response unknown | New attempt from safe checkpoint if authorised; quarantine and reconcile uncertain resource |
| AF-10 | Head changes after approval; CI fails; production auto-deploy | Stale/no-gate approval refused; repair bounded; production gate |
| AF-11 | Bad signature/foreign identity/duplicate delivery | Refused or deduped; no unauthorised mutation |
| AF-12 | Unknown commit/unsupported rollback, stale environment approval | Label unknown; block unsupported action and re-review |
| AF-13 | Missing deployment/incident data, log expiry | Unknown metrics; durable evidence links and expiry label |
| AF-14 | Rule matches blocked task, local runner offline | Dry-run/blocked reason; no unapproved cloud fallback |
| Cross-cutting | Permission, input length, keyboard/contrast, empty/loading/errors | Safe clear UI; controls bound to real intents and state |

Implementation Plan Appendix A maps every exact FG requirement to an epic; the parity matrix holds all 212 acceptance cases. This document adds AF identifiers for flow-level Playwright scenarios and shall not mark any flow Verified until its prescribed tests and evidence exist.

## 17. First implementation slice (Phase 0 then Phase 1)

Prototype only: secure local environment, minimal project/event/append/replay view with fake effect and reconnect cursor. Learn the actual request → validation → DB event → projection → render path. Phase 1: setup/login → Home → Project → task board/detail → local safe intent/DB → event/activity, with repo connection fake initially. Original UI mockups may be designed later; no production pages or provider calls necessary to validate domain flow. Add jobs in Phase 2, not fake job widgets in Phase 1.

**Acceptance status:** Planned. This is a design specification, not a commissioned UI or verified live app.

## 18. Review decision — 23 December 2026

Final reviewed interaction baseline for Phase 0. The passkey branch applies only to an enrolled owner; external machine events do not authorize commands. Queued/unreserved work is which status is shown, not permission to start a paid effect; settlement and terminal execution are distinct. Subtasks are represented explicitly. Every route and diagram is a proposed original UX contract, not a copied interface or verified screen. Phase gates and all 212 matrix acceptance criteria remain unchanged.
