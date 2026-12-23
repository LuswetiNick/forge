# Forge

Forge is a self-hosted engineering workspace for one developer. It brings project planning, repository-scoped coding-agent work, pull request review, and deployment tracking into one place. The goal is to take a task from the backlog to a verified change while keeping the evidence and decisions attached to the work.

**Status: early development.** The local web foundation and a small TypeScript domain model are available today. The web app is a preview of the stack; project management, persistence, authentication, agent execution, and live integrations are planned. See [Phase 0 verification](docs/verification/phase-0.md) for the latest checks.

## What Forge is designed to do

- **Plan across repositories.** Organize projects, milestones, dependencies, and work for both the owner and coding agents in one backlog.
- **Delegate with clear limits.** Assign work to an agent in an isolated environment scoped to one repository. Review permissions and cost before dispatch, and steer or stop the job while it runs.
- **Review changes with evidence.** See the diff, test results, and CI checks for the exact revision under review before deciding whether to merge or deploy.
- **Keep an engineering record.** Follow deployment history and project health, and find the decisions, runbooks, and lessons behind previous changes.

A project can span several repositories. A task can have multiple jobs, each targeting one repository. Each job keeps its own execution history so the owner can see what changed, what was verified, and what still needs attention. Manual delegation, merge, and deployment are the planned defaults.

## Run locally

Use Bun 1.5.0 and Node.js 24, the versions used to verify the current workspace. The preview requires no database or credentials.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) to try the web foundation preview.

Run the workspace checks from the repository root:

```sh
bun run typecheck
bun run test
bun run build
```

## Repository layout

| Path | Purpose |
| --- | --- |
| [`apps/web`](apps/web) | Next.js App Router preview with React, Tailwind CSS, Base UI, and Zod. |
| [`packages/core`](packages/core) | Pure TypeScript domain logic, currently a versioned project rename model. |
| [`docs/requirements`](docs/requirements) | Product scope, application flows, architecture, and acceptance criteria. |
| [`docs/adr`](docs/adr) · [`docs/verification`](docs/verification) | Architecture decisions and evidence from local checks. |
