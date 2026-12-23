# Engineering agreement

Read the approved requirements in docs/requirements and the current Phase 0 verification report first.

- Original greenfield implementation only. Reference repository is study material, not source to copy, port or import.
- Single owner; no team tenancy. Separate task, repository-scoped job, attempt and turn.
- Build the smallest useful slice; owner should be able to explain it. Explain design, alternatives, tests, risks and next step. Avoid prebuilding all packages.
- Pure core has no DB, filesystem, network, runtime environment or uncontrolled clock. Inject values at boundaries.
- Database/event and side-effect boundaries require real tests; fake results cannot qualify live providers. Preserve all acceptance criteria.
- No external mutations, credentials, deployments, paid provisioning or remote push without specific owner approval. Default manual delegation/merge and concurrency one; cost cap KES 1,000/month.
- Never put secret values in events, logs, commits, test fixtures or sandbox artifacts. Use synthetic data only in prototypes.
- Record decisions in docs/adr, evidence in docs/verification and learning in docs/learning.
- Run typecheck and tests before proposing a commit. The owner reviews and makes the first commit.
