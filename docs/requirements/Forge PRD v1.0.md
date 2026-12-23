# Forge — Product Requirements Document

**Version:** 1.0  
**Status:** Final product requirements baseline for Phase 0 (23 December 2026). Implementation and live acceptance remain pending.  
**Architectural and feature reference only (comparison revision recorded in the matrix):** [ski043/marshal-factory-v2](https://github.com/ski043/marshal-factory-v2)  
**Product type:** Personal software factory and engineering command centre  
**Deployment model:** Self-hosted, single-owner instance

**Implementation strategy (owner decision):** A new Forge repository, implemented independently from first principles. Do not fork, clone as a starting codebase, port or copy upstream source/assets, migrations, tests, deployment files or UI. Inspect the reference to understand behaviour, constraints and trade-offs; implement Forge-owned contracts and tests against public specifications. Ordinary third-party dependencies remain allowed, subject to their licenses. See the companion parity matrix v1.0 and Engineering Implementation Plan v1.1.

---

## Baseline governance

This document defines **what** Forge must do. The companion Engineering Implementation Plan v1.1 defines **how and when**, and the parity matrix v1.0 defines the 212 individually traceable acceptance criteria. Together they are the final planning baseline, not evidence of completed implementation.

- Greenfield, learning-first execution, single owner, agreed technology baseline, all four agents, and all 26 product scope areas are fixed product decisions.
- Local engineering discovery may begin. This baseline does not authorise paid services, subscription purchases, live credentials, external resource creation, repository writes, production changes, or autonomous dispatch. Obtain approval for the specific cost, scope and target beforehand.
- Technical defaults in the implementation plan are starting hypotheses to validate through Phase 0. Ratify them with an architecture decision record (ADR); changes that affect product scope, cost or safety require explicit owner approval.
- Requirements are complete only when the corresponding original acceptance criteria are verified. Provider or budget blockers remain documented; no scope is silently dropped and no fake test is represented as live verification.
- Change requests state rationale, impacted requirement IDs, design, cost/security consequences, revised tests and owner decision. Update all affected documents together. Keep version history.

## 1. Product vision

Forge is a personal software factory that helps one developer plan, build, test, review, deploy, monitor and improve software across multiple repositories.

It combines project management, coding-agent orchestration, isolated execution environments, GitHub integration, deployment management, engineering intelligence and a searchable engineering knowledge base.

Forge should make it possible to move from an idea or backlog item to a verified pull request and deployment without manually coordinating every step.

It is not a project management application with an AI chatbot attached. It is an engineering system in which planning, execution, verification, delivery and learning share the same project and repository context.

### 1.1 Core principles

1. **Personal ownership:** one owner, one private workspace. No teams, invitations, organizations, roles or multi-tenancy.
2. **Full factory capability:** achieve behavioural parity with the reference's core functionality and four-agent support through original implementation.
3. **Human control:** automation operates within explicitly configured permissions and limits.
4. **Isolation:** coding agents execute in dedicated, restricted environments.
5. **Durability:** work must survive application, workflow and sandbox failures.
6. **Cost discipline:** free options first, strict spending controls and no unapproved cost increases.
7. **Evidence over assumptions:** project health, test results and engineering metrics must be grounded in actual data.
8. **Provider flexibility:** retain the agreed architectural principles and technologies while implementing replaceable execution and deployment adapters.
9. **Progressive autonomy:** begin with manual delegation and introduce more automation without removing human oversight.
10. **Learning-first engineering:** understand and explain each subsystem before building it; use small vertical slices, ADRs, original tests, and owner review. AI assistance must not substitute for understanding.

## 2. Product objectives and success criteria

| Objective | Success measure |
|---|---|
| Centralised engineering workspace | Projects, repositories, tasks, jobs and deployments accessible from Forge |
| Reliable agent execution | No lost or duplicated jobs after recoverable component failures; checkpoint-bound work loss is explicit |
| Useful agent output | Agents deliver verified changes and pull requests |
| Human control | Owner can answer, steer, interrupt, take over and hand back work |
| Cost predictability | New billable commitments are admitted only within the configured ceiling and reservations; external charges and billing uncertainty are reconciled |
| Safe automation | No production-impacting operation or elevated permission without the required approval |
| Repository understanding | Agents receive relevant, current repository context |
| Engineering visibility | Project health, deployment history and engineering metrics are evidence-based |
| Knowledge retention | Important explanations, decisions and runbooks remain searchable |
| Low-friction onboarding | Existing repositories can be imported and new projects created through guided setup |

The initial financial target is **KES 1,000 per month maximum**, prioritising free tiers and existing Render credits. The system must not assume that this target is achievable on every combination of hosting and agent providers. It must expose actual and projected costs and stop new spending commitments when limits are reached.

## 3. Target user and operating model

### 3.1 Target user

One developer who owns and operates Forge and uses it to manage personal software projects.

### 3.2 Account model

- One designated owner account.
- GitHub OAuth and passkey authentication.
- No public registration.
- No invitations, member accounts, team roles or organisation management.
- All projects and connected services belong to the owner.
- Sensitive account and configuration changes are audited.

### 3.3 Core hierarchy

**Projects → Repositories → Tasks and backlog → Agent jobs → Attempts and turns**

A project can contain multiple repositories. Tasks belong to a project and may be associated with one or more repositories where cross-repository work is necessary.

A task is not an agent job. One task can have several jobs, each targeting one repository; each job can have several attempts, and each attempt can have several turns. Cross-repository tasks coordinate repository-specific jobs through explicit dependencies and completion policy; they do not share a writable sandbox or assume an atomic multi-repository merge. Preserve the history of each attempt, its changes, cost, verification and outcome.

Human tasks and agent-executable tasks share the same backlog. A human task can be promoted to an agent task when appropriate.

## 4. Product scope

All capabilities in this section are part of the intended Forge product. Delivery is phased, but implementation phases must not silently remove agreed functionality.

### 4.1 Project management workspace

Forge provides its own integrated project management system.

**Capabilities**

- Create, edit, archive and search projects.
- Associate multiple repositories with a project.
- Create and organise tasks.
- Backlog and Kanban board.
- Milestones and progress tracking.
- Task priorities, labels, dependencies and descriptions.
- Human-owned and agent-executable tasks.
- Activity timelines and task history.
- Task-to-job linking.
- Multiple attempts per task.
- Project-level risks, blockers and next actions.

The board must distinguish between the state of a task and the state of an agent job.

### 4.2 AI project planning

Forge can help turn ideas into actionable project plans.

Given a project idea, Forge should be able to propose:

- A project brief.
- Milestones and deliverables.
- Tasks and subtasks.
- Dependencies and sequencing.
- Priorities.
- Technical risks and assumptions.
- Suggested architecture.
- Implementation specifications.
- Agent-ready tasks.
- Recommended next actions.

Forge should track progress against the plan and suggest adjustments when actual progress differs from expectations.

Planning is advisory. It cannot authorise additional spending, grant permissions or start work beyond the configured delegation rules.

### 4.3 Agent orchestration

Forge must independently implement behavioural parity with all four coding-agent integrations from the reference:

1. Claude Code
2. OpenAI Codex
3. Cursor
4. Grok Build

All agents use the Agent Client Protocol (ACP) integration model where supported.

**Authentication**

Each provider must support both authentication methods where currently supported by the provider and permitted for this use case. Verify each mode with official documentation and a controlled live acceptance run; unavailable or unsupported combinations must be marked accurately, never silently dropped:

- API-key authentication.
- Subscription-login authentication.

Credentials are stored encrypted and never exposed to the dashboard after saving.

**Agent selection**

Agent and model selection can be configured at:

- Global Forge default.
- Project or repository level.
- Individual job level.

The most specific applicable selection takes precedence: job → repository → project → global. Resolve and persist the effective provider, model, credential method, and policy version at dispatch. A change after dispatch requires an explicit new decision.

Forge may recommend another agent when the selected provider is unavailable or reaches a limit. It must not silently switch providers where the change creates a different cost or authentication requirement.

**Agent capabilities**

- Investigate a task.
- Produce an implementation plan.
- Ask questions.
- Implement changes.
- Run checks.
- Report progress and tool activity.
- Request pull-request creation.
- Provide a completion assessment.
- Report usage and cost where available.
- Resume or continue work where the harness supports session continuity.

The factory's reporting interface must be available to every supported agent, regardless of provider.

### 4.4 Delegation and autonomy

Forge supports three delegation modes:

**Manual — default**

The owner explicitly chooses and starts each agent job.

**Rule-based**

Jobs may be dispatched automatically when configured conditions are met. Rules can include project, repository, task label, priority and agent selection.

**Autonomous backlog execution**

Forge can select and execute eligible tasks from a backlog according to explicit owner-defined policies.

All modes must respect:

- Spending limits.
- Global and per-repository concurrency limits.
- Repository permissions.
- Agent and model configuration.
- Quality gates.
- Approval requirements.
- Production safety rules.

Autonomous execution must never imply unrestricted authority.

### 4.5 Agent job lifecycle

Forge will implement an original state machine with the reference lifecycle as a behavioural target and clear human approval boundaries.

Core stages:

1. Queued
2. Triage
3. Investigating
4. Implementing
5. Verifying
6. Pull request
7. Waiting
8. Merged
9. Failed

Each job has a state machine. Only valid transitions are permitted. Waiting reasons (question, review, budget, CI, owner takeover, provider outage) and cancellation/stop intent are explicit; cancellation is not equivalent to a test failure. Attempts and turns have independent lifecycle states.

**Lifecycle requirements**

- A job can have multiple attempts.
- Each attempt has an isolated execution environment.
- Each agent turn is independently tracked.
- Retries must be idempotent.
- A failed attempt must not erase its history.
- Stopping a job must stop its active execution and release its concurrency slot.
- The system must recover jobs whose workflow execution was interrupted.
- The owner can inspect the job's full history.

### 4.6 Questions, steering and takeover

Independently implement the reference's human-intervention capabilities.

The owner can:

- Answer an agent question.
- Steer an agent while it is running.
- Interrupt a running turn.
- Take over a job.
- Hand the job back to the factory.
- Review files and diffs.
- Run restricted one-off commands.
- Request changes to a proposed pull request.
- Retry failed work.

Only one active driver may control a job at a time.

When the owner takes over, automatic advancement, merging and automatic repair turns pause until control is handed back.

The interface must show who or what currently controls the job.

### 4.7 Isolated execution environments

Render Sandboxes are the default remote execution environment.

Each job attempt receives its own isolated sandbox, restored from the appropriate repository warm snapshot.

**Requirements**

- Dedicated sandbox per attempt.
- Base snapshot and warm snapshots per repository.
- Repository setup before agent execution.
- Restricted outbound network access.
- No inbound connections to the sandbox; explicitly prohibit public port exposure. Browser tests use sandbox-local loopback.
- No access to Forge's database.
- No GitHub write credentials inside the agent.
- Secrets supplied only when explicitly required and narrowly scoped.
- Sandbox suspension while awaiting human input.
- Cleanup after successful completion.
- Temporary retention of failed environments for debugging.
- Scheduled cleanup of orphaned sandboxes.

Sandbox execution must be managed through an adapter so the execution provider can be changed without rewriting the job orchestration system.

### 4.8 Repository setup recipes

Every repository can define a `.factory/setup.json` recipe.

The recipe describes:

- Runtime requirements.
- Dependency installation.
- Build commands.
- Lint and type-check commands.
- Test commands.
- Required environment variables and secrets by name.
- Additional network hosts.
- Warm snapshot invalidation rules.
- Repository-specific verification steps.

If a repository has no recipe, Forge can offer an onboarding agent to create one and submit it as a pull request.

Warm snapshots must be rebuilt when the recipe or relevant lockfiles change. Include base image/toolchain versions and relevant setup input versions in the invalidation key. Never capture allocated credentials or sensitive checkout state in reusable snapshots.

### 4.9 GitHub integration

GitHub is the primary source-control integration.

Use a dedicated GitHub App with least-privilege repository access.

**Capabilities**

- Connect selected repositories.
- Read repository content.
- Read issues, pull requests and checks.
- Receive webhooks.
- Create branches.
- Push agent changes through controlled server-side services.
- Create pull requests.
- Read review feedback.
- Read CI results.
- Merge when the configured policy permits.
- Revert factory-created merges when required.
- Track commits and repository activity.

Agents must not receive GitHub App private keys, installation tokens or unrestricted GitHub write credentials. If checkout requires a temporary read-only, single-repository token, only a trusted setup process may use it; revoke it and verify that no credential remains before the agent starts.

GitHub operations that modify remote state must pass through controlled server-side workflows.

### 4.10 External work intake and integrations

Independently implement equivalent intake, write-back and control capabilities for the reference's integrations:

**GitHub Issues**

- A configured `factory` label can file a job.
- Issue replies can answer open agent questions.
- Removing the label or closing an issue can stop work.
- Job status and pull-request links are written back to the issue.

**Linear**

- Optional integration.
- Label-based intake.
- Repository routing.
- Status and comment write-back.
- Question answering and relevant state updates.

**Slack**

- Optional integration.
- `/factory` command.
- Send-to-factory message shortcut.
- Notifications.
- Interactive actions for answering questions, reviewing, retrying and dismissing items.

Slack and Linear are optional integrations. Forge's own project management workspace remains the primary workspace and must work without either service.

### 4.11 Pull requests, reviews and merge safety

The factory opens pull requests after implementation and verification.

The owner reviews and merges work unless the relevant repository policy explicitly permits automation.

Merge policy must support:

- Manual approval.
- Trial mode, recording what automatic merging would have done.
- Configurable automatic merging for trusted repositories.

**Hard safety conditions**

- Required CI checks must pass at the PR head.
- The PR must be conflict-free.
- Required reviews must be present.
- The PR must satisfy repository-specific quality gates.
- The agent's assessment cannot override hard safety checks. Missing or unreadable required checks/reviews are unknown and fail closed. Bind approvals to repository, action, target environment, exact PR head or commit and policy version; invalidate approval on material change. Account for external auto-deploys triggered by merges and treat those merges as production-impacting operations.
- Sensitive changes require human approval.

After an automated merge, Forge monitors the resulting main branch. If the merge causes the configured checks to fail, Forge should attempt the supported recovery or revert procedure and notify the owner. A failed revert becomes a high-priority Inbox item.

The default policy for a new Forge repository is human approval, not automatic production-impacting action.

### 4.12 QA and verification

Forge must provide automated verification before delivering a pull request.

Repository-specific quality gates are configured through `.factory/setup.json`.

Supported checks include:

- Dependency installation.
- Formatting and linting.
- Type checking.
- Unit tests.
- Integration tests.
- End-to-end tests.
- Production builds.
- Repository-specific custom checks.

Forge records:

- Commands executed.
- Exit codes.
- Test results.
- Relevant logs.
- Coverage data where available.
- Verification failures.
- Repair attempts.

**CI repair loop**

When checks fail:

1. Forge captures the relevant failure output.
2. The agent receives the failure context.
3. The agent diagnoses and proposes a repair.
4. The agent implements the repair.
5. Forge reruns the relevant checks.
6. The result is recorded and surfaced to the owner.

Merge eligibility must never bypass required quality gates.

### 4.13 Browser automation and visual verification

Forge supports browser-based testing inside isolated execution environments.

The initial approach uses headless Chrome and `agent-browser` or compatible tooling.

Agents should be able to:

- Start the application inside the sandbox.
- Open the locally running application.
- Exercise configured user journeys.
- Test navigation and forms.
- Test login flows using safe test credentials.
- Capture screenshots.
- Detect functional failures.
- Identify visual regressions.
- Attach screenshots and verification evidence to pull requests.

Repositories can configure their own journeys and quality gates.

Browser automation must use isolated, purpose-built test environments. Agents must never access the owner's personal browser, personal browser profile, cookies or logged-in sessions.

### 4.14 Controlled command interface

The job detail page includes a restricted command interface.

The owner can run individual commands inside the job's sandbox as the restricted sandbox user.

The interface must:

- Stream standard output and standard error.
- Display exit codes.
- Support file and directory inspection.
- Allow diff inspection.
- Record commands and results in the activity timeline.
- Redact secrets.
- Treat sandbox output as untrusted data.

This is not a full interactive terminal or unrestricted host shell.

### 4.15 Deployment management

Forge initially integrates with:

- Render.
- Vercel.

Render remains the primary hosting and remote execution platform for Forge itself. Vercel is an integration for suitable application projects and deployments.

**Deployment visibility**

- Deployment history.
- Deployment status.
- Commit and branch.
- Environment.
- Build and runtime logs where available.
- Preview deployments.
- Deployment metadata.
- Failure information.

**Deployment operations**

- Trigger redeployment.
- Promote releases where supported.
- Roll back deployments where supported.
- Inspect environment configuration.
- Correlate deployments with source commits.
- Diagnose failed deployments.

Production-impacting operations require human approval initially. Later automation may be enabled per project or environment with explicit policies.

### 4.16 Environment management

Forge supports standard environments:

- Development.
- Staging.
- Production.
- Custom environments.

Each environment tracks:

- Deployment target.
- Branch mapping.
- Environment-specific configuration.
- Environment-specific secrets.
- Deployed commit.
- Deployment history.
- Configuration drift.
- Release promotion history.

Production secrets and production-impacting changes are protected by stricter approval policies.

### 4.17 Infrastructure as Code

Forge understands and tracks infrastructure configuration in repositories.

Initial supported formats:

- Dockerfile.
- Docker Compose.
- Render Blueprint (`render.yaml`).
- Vercel project configuration.
- Environment and deployment configuration.

Capabilities include:

- Inspecting infrastructure definitions.
- Validating configuration before deployment.
- Detecting configuration drift.
- Tracking infrastructure changes.
- Reviewing proposed infrastructure modifications.
- Supporting agent-generated infrastructure changes.

Agents may propose infrastructure changes. Production infrastructure modifications require owner approval.

### 4.18 Secrets Manager

Forge includes a central encrypted Secrets Manager.

Secrets can be associated with projects, repositories and environments.

It stores:

- Agent provider credentials.
- Repository-specific secrets.
- Development, staging and production secrets.
- Render credentials.
- Vercel credentials.
- Integration credentials.

Requirements:

- Encryption at rest.
- Secure key management and recovery.
- Secret rotation and revocation.
- Access auditing.
- Automatic log redaction.
- Narrowly scoped secret delivery.
- No secret exposure in browser responses.
- No production secrets supplied to coding agents by default. No reusable high-privilege provider credentials in arbitrary repository code; where a harness must receive credentials, document residual exposure, scope and expire them wherever supported.

The owner must be able to recover the encryption key securely. Losing the only encryption key must not be an undocumented single point of failure.

### 4.19 Codebase intelligence

Forge maintains useful, searchable context about connected repositories.

It should understand:

- Directory and file structure.
- Languages and frameworks.
- Dependencies.
- Application architecture.
- Coding conventions.
- Tests and CI configuration.
- Repository documentation.
- Infrastructure configuration.
- Technical debt and stale dependencies.
- Relationships between repositories in the same project.

**Indexing lifecycle**

1. Initial scan when a repository is connected.
2. Incremental updates from GitHub events.
3. Scheduled reconciliation.
4. Manual full refresh.
5. Targeted retrieval when an agent job needs context.

Cross-repository context is available within the same project where relevant.

Repository exclusions must be configurable. Secrets, private keys, environment files and other sensitive files must not be indexed.

Start with local indexing and PostgreSQL search. A paid vector database is not required until there is a demonstrated need and an approved budget.

### 4.20 Engineering intelligence

Forge provides an evidence-based view of project and delivery health.

**DORA metrics**

1. Change lead time.
2. Deployment frequency.
3. Failed deployment recovery time.
4. Change failure rate.
5. Deployment rework rate.

Metrics are calculated per project or application where the underlying data supports them.

Forge uses GitHub, Render and Vercel data where available. Definitions and calculation windows must be visible. Missing data is displayed as unknown, never interpreted as a healthy result.

**Project health**

- Project health scorecard.
- Prioritised Needs Attention queue.
- CI and test failure visibility.
- Deployment failure visibility.
- Uptime and incident indicators.
- Repository maintenance signals.
- Forge infrastructure health.

**Pipeline Doctor**

Pipeline Doctor analyses CI failures and provides:

- Failure diagnosis.
- Relevant logs.
- Likely cause.
- Suggested repair.
- An option to create an agent repair job.
- Verification of the repair.

**Uptime monitoring**

Where monitoring data is available, Forge correlates uptime changes with deployments and relevant project activity.

Advanced diagnostics are phased after the basic health and monitoring capabilities.

### 4.21 Forge's own observability

Forge must be observable as a production system.

Requirements:

- Structured JSON logs.
- Project, job, attempt and request identifiers.
- Operational metrics.
- OpenTelemetry-compatible tracing.
- Application health checks.
- Database health checks.
- Workflow and runner health.
- Configured alerts.
- Durable audit events.
- System-health dashboard.

Prefer provider-native and free observability features before introducing paid services.

### 4.22 Knowledge Centre and Learning Journal

Forge should preserve useful engineering knowledge generated during work.

The Knowledge Centre includes:

- Learning Journal.
- Operational runbooks.
- Architecture Decision Records.
- Technical explanations.
- Troubleshooting guides.
- Reusable project knowledge.

Completed agent jobs can automatically contribute explanations of:

- What changed.
- Why it changed.
- Important implementation decisions.
- Commands and tests used.
- Failures encountered and how they were resolved.
- Relevant files and pull requests.

The owner can turn explanations into personal notes or reusable runbooks.

Generated knowledge must be grounded in actual job events, code changes, command outputs and other recorded evidence. Forge must distinguish an agent's hypothesis from a verified result.

### 4.23 Notifications and Inbox

The Inbox is the central place for work requiring the owner's attention.

It includes:

- Agent questions.
- Pull requests awaiting review.
- Failed jobs.
- Failed recovery operations.
- Deployment failures.
- Budget warnings.
- Important infrastructure alerts.

**Channels**

- In-app notifications.
- Browser notifications.
- Optional Slack notifications.
- Optional email notifications in a later phase.

Notifications must be configurable and high-signal. Forge should avoid unnecessary alerts for routine activity.

Slack notifications may include safe interactive actions, subject to identity and permission checks.

### 4.24 Local Forge Runner

A local runner is a supported future execution option for the owner's Ubuntu machine.

It uses isolated Docker containers and the same orchestration and ACP interfaces as remote execution.

Requirements:

- Explicitly opt-in per repository or job.
- Least-privilege execution.
- No access to the Forge database.
- No unrestricted host credentials.
- Consistent job and attempt history.
- Configurable execution environment.
- Clear indication when the local machine is unavailable.

Render Sandboxes remain the default initially. Local execution is an optional way to reduce remote execution costs, not a replacement for the factory architecture.

### 4.25 Project templates and scaffolding

Forge provides starter templates for:

- Web applications.
- Backend APIs.
- Full-stack applications.
- Infrastructure projects.

Templates may include:

- Repository structure.
- Framework and language conventions.
- CI/CD workflows.
- Tests and quality gates.
- Docker and deployment configuration.
- `.factory/setup.json`.
- Documentation and README.
- Agent instructions.

The owner can create and maintain custom templates.

AI-assisted scaffolding can generate a starter project from a description, but the result must remain reviewable and editable.

### 4.26 Dashboard and user experience

Forge is a unified engineering command centre.

**Primary navigation**

- Home
- Projects
- Board & Backlog
- Agent Jobs
- Repositories
- Deployments
- Engineering Intelligence
- Knowledge Centre
- Inbox
- Settings

**Home dashboard**

- Project health.
- Active and queued jobs.
- Items requiring attention.
- Recent deployments.
- Spending and budget.
- Milestones.
- Recent activity.
- Notifications.

**Experience requirements**

- Customisable dashboard widgets.
- Global search.
- Dark and light themes.
- Responsive layouts.
- Keyboard shortcuts.
- Accessible controls.
- Rich timelines, diffs and terminal output.
- Clear cost and status indicators.
- Subtle motion and useful feedback.

**Visual direction**

A modern, minimal engineering interface. Dark-first, with an equally considered light theme. Restrained colour, strong typography and an information-dense but uncluttered layout.

Forge should have its own visual identity rather than copying Linear, Vercel or Render.

## 5. Architecture and technology requirements

### 5.1 Technology choices

The agreed reference-informed technology stack is the baseline, not its code. Initialize from clean tooling and independently configure dependencies. Any replacement requires an ADR and owner approval; validate current provider/runtime compatibility during Phase 0.

| Layer | Reference-informed technology | Forge direction |
|---|---|---|
| Language | TypeScript | Adopt |
| Runtime and package manager | Bun | Adopt |
| Monorepo | Bun workspaces | Adopt |
| Dashboard framework | Next.js App Router | Adopt |
| UI | React | Adopt |
| Styling | Tailwind CSS | Adopt |
| UI primitives | Base UI / coss UI approach | Adopt |
| Validation | Zod | Adopt |
| Authentication | Better Auth | Adopt |
| Database | PostgreSQL | Adopt |
| ORM and migrations | Drizzle ORM / drizzle-kit | Adopt |
| Agent protocol | ACP | Adopt |
| Remote execution | Render Sandboxes | Adopt as default |
| Workflow orchestration | Render Workflows | Adopt |
| Hosting configuration | Render Blueprint | Adopt |
| Source control | GitHub App | Adopt |
| Live updates | PostgreSQL LISTEN/NOTIFY and SSE | Adopt |
| Browser verification | Headless Chrome and agent-browser | Adopt as the initial approach |

Exact package versions must be pinned in Forge's own manifests and lockfile. Select compatible versions through Phase 0 prototypes and documentation; do not copy upstream manifests or lockfile.

### 5.2 Proposed greenfield architecture

The reference demonstrates useful separation of responsibilities. Forge proposes the following independently implemented logical modules (start small; extract packages when the dependency boundary is demonstrated):

- `apps/web` — dashboard, authentication, webhooks, server actions and live feeds.
- `apps/workflows` — pipeline tasks and job state transitions.
- `apps/reconcile` — scheduled reconciliation.
- `packages/core` — pure domain logic and state machines.
- `packages/events` — event definitions and codecs.
- `packages/db` — PostgreSQL event store and projections.
- `packages/driver` — sandbox-side agent driver and reporting interface.
- `packages/sandbox` — Render Sandbox integration.
- `packages/github` — GitHub App and controlled GitHub operations.
- `packages/sources` — job intake and source adapters.
- `packages/testing` — test fakes and infrastructure.

Forge implements these boundaries anew, with first-class projects, tasks, deployments, environments, knowledge and intelligence. The exact module names are proposed conventions, not imported files. Enforce boundaries with dependency rules, contract tests and review.

### 5.3 Event-sourced architecture

PostgreSQL remains the durable source of truth.

Requirements:

- Append-only event log.
- Rebuildable projections.
- Idempotent writes.
- Durable job, attempt and turn history.
- Explicit state transitions.
- Crash recovery.
- Auditability.
- Reconciliation of incomplete operations.

The event model must cover owner actions, agent activity, approvals, repository operations, deployments, failures, retries and recovery. The event log is append-only for durable domain and audit events. Separately retain bounded verbose logs, screenshots and artifacts; archive/prune only according to documented policy while keeping stable summary/evidence references. Record which current-state tables are projections and which are independently backed-up authoritative records (credentials, identities, provider receipts).

### 5.4 Workflow reliability

Workflow tasks are the only components that advance job execution and perform controlled external write operations.

The web application records owner intent and starts workflows. It must not independently perform GitHub pushes, merges or other workflow-owned mutations.

Every operation must be safe to retry. Persist intent and an outbox in the same transaction, use deterministic operation keys and leased/fenced execution, reconcile ambiguous remote outcomes before retrying, and persist actual external IDs. A crashed workflow must be able to resume or recover without duplicating external effects; when an external service cannot guarantee idempotency, stop in an explicit unknown state for reconciliation or owner review.

### 5.5 Security boundaries

- Sandboxes are untrusted.
- Agents do not access Forge's database.
- Agents do not receive GitHub write credentials.
- Provider credentials are scoped to approved execution.
- Repository secrets are delivered only when needed.
- Production secrets are not available to coding agents by default.
- Outbound network access is restricted.
- Server actions authorise before acting.
- All external webhook signatures are verified.
- Secrets and sensitive output are redacted.
- Sensitive operations are audited.
- Treat repository text, external tickets, tool output and agent requests as untrusted input; agent requests cannot grant authority or override policy.
- Verify sandbox egress, credential isolation, short-lived capability tokens, artifact redaction, and deny-by-default external write paths with adversarial tests.

### 5.6 Backups and disaster recovery

- Automated PostgreSQL backups.
- Point-in-time recovery where supported.
- Encrypted off-platform backup of critical encryption keys.
- Encryption keys stored separately from database backups.
- Documented recovery procedures.
- Tested database restoration.
- Credential rotation and revocation.
- Scheduled recovery tests.

A database backup without the encryption key required to decrypt credentials is not a complete recovery strategy.

## 6. Cost and resource management

### 6.1 Budget

The initial target is KES 1,000 per month maximum.

Forge should prioritise:

1. Free services and free tiers.
2. Existing Render credits.
3. Provider-native capabilities.
4. Local execution where practical.
5. Paid services only when justified.

Render Sandboxes, persistent hosting, database plans and model usage can exceed this target. The architecture must make those costs visible rather than assume they are free.

### 6.2 Spending controls

The cost system must track:

- Model usage by provider.
- Cost by job and attempt.
- Cost by repository and project.
- Sandbox execution costs where available.
- Hosting and infrastructure costs where available.
- Daily and monthly totals.
- Estimated upcoming spend.

Controls:

- Global monthly budget.
- Per-project budget.
- Per-repository budget.
- Per-job budget where supported.
- Concurrency limits.
- Queueing when capacity is reached.
- Alerts at configured thresholds.
- Pause new dispatch when the budget ceiling is reached.
- Do not abruptly terminate active work solely because a budget threshold is crossed; use safe pause and approval boundaries.
- Explicit owner approval before exceeding the configured ceiling or switching to a more expensive provider.

Where exact provider costs cannot be measured, Forge must label estimates and disclose the uncertainty. Maintain an atomic ledger of confirmed, estimated and reserved spend in a canonical currency, with exchange-rate and price provenance, fixed commitments, credits, subscription treatment and reconciliation. Authorise billable dispatch only if global and applicable scoped budgets have room for a conservative reservation. Set hard time/resource/retry limits, safe pause and an emergency stop. A local policy cannot guarantee an external invoice cap for unmetered/delayed usage; fail closed for unknown costs unless the owner explicitly authorises a bounded exception. Phase 0 must model actual recurring cost, credits and expiry, and no paid provisioning may occur without approval.

## 7. Product settings

The Settings area includes:

- Account and authentication.
- GitHub connection.
- Repository access.
- Agent providers and credentials.
- Default agent and model.
- Execution provider.
- Global and per-repository concurrency.
- Delegation and autonomy policies.
- Merge policies.
- Budget and spending limits.
- Secrets Manager.
- Deployment providers.
- Environment configuration.
- Notification preferences.
- Data retention.
- Backups and recovery.
- System health.

## 8. Delivery phases

All agreed product capabilities remain in scope. Phases establish implementation order and dependencies. All Forge code, tests and configuration are greenfield.

### Phase 0 — Engineering discovery and technical validation

- Create an empty Forge repository with independently authored ADRs, a threat model and learning-oriented engineering workflow.
- Freeze the reference revision for behavioural traceability; analyse interfaces without copying code or UI.
- Build disposable, narrowly scoped prototypes for PostgreSQL append/replay, workflow/reconcile failure recovery, sandbox isolation and lifecycle, ACP protocol and the four providers' authentication/capabilities, and GitHub least-privilege read/write separation.
- Establish local-first development with fakes and disposable repositories, a provider capability matrix, a quoted Render budget including credit expiry and a conservative approved experiment cap before any paid experiment. Measure and reconcile actual usage after each approved experiment.
- Agree repository-scoped execution, event retention, owner recovery, merge/deployment approvals and backup/restore targets in ADRs.

**Exit condition (local discovery):** original runnable local prototypes establish the basic primitives; the owner can explain the architecture and ADRs; critical local security/recovery tests pass. Remote/provider qualification is a separate gate: it requires approved access and budget, reproducible live evidence or an explicit Blocked status and mitigation. A blocked remote experiment does not prevent Phase 1 local development, but prevents the dependent live capability from being accepted or enabled.

### Phase 1 — Foundations

- Personal owner authentication.
- Core Forge dashboard and navigation.
- Project and repository model.
- Integrated project management and backlog.
- GitHub App integration.
- PostgreSQL event store.
- Core job domain types and state-machine contract (full job execution in Phase 2).
- Basic repository metadata and read-only context; indexing in Phase 4.
- Render deployment configuration foundation; live deployment only after affordability and security approval.
- Basic deployment target metadata and read-only links; provider adapters and live deployment history arrive in Phase 4.
- Budget and concurrency foundations.

**Exit condition:** Forge can securely manage projects and repositories, create tasks and track durable work; tested backup/replay, owner-only access and cost guards pass locally. Paid hosting is a separate approval gate, not a prerequisite for local work.

### Phase 2 — Agent factory

- ACP integration.
- Claude Code, Codex, Cursor and Grok Build.
- API-key and provider-supported, permitted subscription-login authentication; unsupported modes explicitly blocked.
- Render Sandboxes.
- Warm snapshots.
- Repository setup recipes.
- Job lifecycle and attempts.
- Live job timelines.
- Questions and answers.
- Steering and interruption.
- Takeover and hand-back.
- Diff and file inspection.
- Pull-request creation.
- Cost tracking, atomic budget reservations and concurrency enforcement before any billable dispatch.
- Durable attempt checkpointing and basic per-repository verification before opening a draft/reviewable pull request; richer CI and browser quality gates follow in Phase 3.

**Exit condition:** all four agents can execute a repository task in isolation and deliver a verified draft/reviewable pull request with a recorded history. Live acceptance is required; unavailable credentials/providers remain explicitly blocked, not verified by fakes.

### Phase 3 — Quality and safe delivery

- Automated quality gates.
- CI repair loop.
- Conflict repair loop.
- Review feedback loop.
- Controlled command interface.
- Browser automation and screenshots.
- Visual verification.
- Merge policies.
- Post-merge recovery.
- Slack and Linear integrations.
- Advanced Inbox actions.

**Exit condition:** clean exact-head tests, CI/conflict/review repair, isolated browser evidence, owner-approved merge/revert on a disposable repository and connected-source acceptance scenarios pass. Manual merge remains the default.

### Phase 4 — Engineering command centre

- Render and Vercel deployment integrations.
- Development, Staging and Production environments.
- Infrastructure as Code support.
- Environment-scoped Secrets Manager enhancements (encryption, access audit, revocation and safe credential handling start in Phases 1–2).
- Project health scorecards.
- DORA metrics.
- Pipeline Doctor.
- Uptime and deployment correlation.
- Forge observability dashboard.
- Basic advisory AI planning, with owner-reviewed plan-to-task conversion; advanced advisory planning in Phase 5.
- Knowledge Centre.
- Learning Journal.
- Architecture Decision Records and runbooks.

**Exit condition:** verified read-only deployment history and approved nonproduction operations through the connected Render/Vercel adapters, scoped environments/IaC, evidence-linked search and knowledge, and grounded metrics with unknown-data handling pass their criteria.

### Phase 5 — Advanced automation

- Rule-based delegation.
- Autonomous backlog execution.
- Advanced AI project planning (basic manual project plans in Phase 1; advisory plan proposals and reviewable conversion to tasks in Phase 4).
- Advanced repository intelligence.
- Local Forge Runner.
- Project templates and AI scaffolding.
- Advanced deployment automation.
- Configurable recovery automation.
- Expanded monitoring and diagnostics.

**Exit condition:** Forge demonstrates policy-bound delegation, reviewable project scaffolding and a secure isolated local runner; all scope is traceable, and remaining blocked criteria prevent claiming complete parity.

## 9. Acceptance criteria

Forge is not considered complete merely because the dashboard renders or an agent can produce a code change.

### 9.1 Account and security

- Only the designated owner can access Forge.
- No public registration or invitations exist.
- Sensitive actions require authorisation.
- Secrets are encrypted and redacted.
- Agents cannot access Forge's database or GitHub write credentials.
- Production credentials are protected.

### 9.2 Job reliability

- Duplicate events do not create duplicate jobs.
- Recoverable workflow crashes do not lose or duplicate durable agent work or logical effects.
- Sandbox suspension or interruption can resume where supported; destructive sandbox loss creates a new attempt from the last safe checkpoint and discloses any unsaved work loss.
- Retries create distinct attempts.
- Stopping a job reliably requests and confirms cancellation. If a provider cannot confirm termination, Forge fences the attempt, blocks further external effects and reconciles the unknown outcome; no resource is assumed released until confirmed.
- Failed attempts remain inspectable for the configured retention period.

### 9.3 Agent support

- All four reference agents can be configured.
- API-key and supported subscription-login flows work.
- Agent and model selection follows configured precedence.
- Agent questions can be answered.
- Steering, interruption, takeover and hand-back work.
- Usage and cost are recorded where supported.

### 9.4 Repository and delivery

- Repositories can be connected through the GitHub App.
- Setup recipes are applied.
- Warm snapshots can be created and refreshed.
- Agents can create branches and pull requests through controlled services.
- CI results are captured.
- Failed checks can enter the repair loop.
- Merge policies enforce hard safety conditions.
- Post-merge recovery is tested.

### 9.5 Browser verification

- A configured application can be started inside an isolated sandbox.
- Browser journeys can be executed.
- Screenshots and results are recorded.
- Evidence can be attached to a pull request.
- Personal browser sessions are never accessed.

### 9.6 Project and engineering intelligence

- Projects can contain multiple repositories.
- Human and agent tasks can coexist.
- Tasks and agent jobs remain distinct.
- Project plans can be created and updated.
- Repository intelligence is refreshable.
- DORA metrics expose definitions and missing data.
- Pipeline Doctor uses actual CI evidence.
- Knowledge entries link back to their supporting work.

### 9.7 Deployment and environments

- Render and Vercel deployments can be inspected where connected.
- Deployment history is associated with commits and environments.
- Development, Staging and Production are distinguishable.
- Production-impacting operations require approval.
- Rollback and recovery actions are recorded.

### 9.8 Cost and observability

- Costs are visible by job, repository and project where measurable.
- Budget thresholds trigger notifications.
- New dispatch pauses at the configured spending ceiling.
- No unapproved provider switch creates additional cost.
- Logs, metrics and audit events are available.
- Backups and recovery procedures are tested.
- Concurrent dispatch cannot over-reserve budget or concurrency; replay cannot double-charge; unmetered costs remain explicitly unknown.
- Proposed initial recovery targets (ratify in Phase 0): RPO ≤24 hours for local/off-platform backups and RTO ≤4 hours in a restore drill; stricter targets only with a validated budget. Test duplicate deliveries, process failures and sandbox loss; no duplicate remote mutations. Durable checkpoints define the maximum recoverable work loss.

## 10. Risks and constraints

| Risk | Mitigation |
|---|---|
| Render costs exceed the target budget | Free-first design, credits, budget controls and optional local runner |
| Agent providers change authentication or usage reporting | Provider adapters, explicit capability reporting and credential management |
| Sandbox limitations constrain browser testing | Isolated test processes and provider-compatible browser tooling |
| Agent-generated code is unsafe or incorrect | Quality gates, review, isolated execution and approval policies |
| Repository indexing exposes sensitive data | Exclusion rules and secret-aware indexing |
| Event store grows over time | Configurable retention for bulky logs and artifacts while preserving required history |
| Automation performs an unsafe action | Explicit permissions, human approval and audit events |
| Provider outage interrupts execution | Durable workflows, retries and recoverable job states |
| Encryption-key loss makes credentials unrecoverable | Separate encrypted backups and tested recovery procedures |
| Scope becomes too large for one implementation phase | Phased delivery without removing agreed product capabilities |

## 11. Explicit non-goals

Forge is not intended to become:

- A hosted multi-tenant SaaS.
- A team collaboration or organisation-management platform.
- A general-purpose task manager disconnected from software projects.
- A replacement for GitHub.
- A replacement for coding-agent providers.
- An unrestricted cloud shell.
- An agent with unrestricted access to personal accounts or browser sessions.
- A system that deploys production changes without configured approval.
- A system that silently incurs costs beyond the owner's limits.

## 12. Reference and implementation notes

The reference repository is a behavioural and architectural study source only. Forge is an independently authored implementation; no upstream files, source trees, tests, schemas, lockfiles, deployment YAML, or visual assets are brought into the new repository.

The following upstream documents are useful for study and feature traceability (pin their revision in the parity matrix; original Forge specifications and verified current provider contracts determine implementation):

- `prd.md`
- `docs/architecture.md`
- `docs/tech-stack.md`
- `docs/turn-contract.md`
- `AGENTS.md`
- `render.yaml`
- Package manifests and `bun.lock`

The approved Forge PRD and ADRs govern Forge behaviour. Upstream code explains reference behaviour; public provider documentation and experiments validate current compatibility. Resolve disagreements in an ADR, not by copying implementation details.

Where Forge implements an equivalent, adapted or additional capability, record it with a requirement ID, original acceptance test, verification status and evidence. Reference code existence is never evidence that Forge implements or passes that capability.

**Product direction:** Build an original personal software factory and engineering command centre from first principles, attaining agreed behavioural parity and extending it without weakening execution, cost or security guarantees. Each increment must be understandable, demonstrable and independently tested.
