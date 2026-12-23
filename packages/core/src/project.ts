// Phase 0 learning model: deliberately pure and not persisted.
export type Project = Readonly<{ id: string; name: string; version: number }>;
export type ProjectRenamed = Readonly<{
  type: "project.renamed";
  projectId: string;
  version: number;
  name: string;
}>;

// Decide creates a fact, but does not commit it or mutate the view.
export function rename(
  project: Project,
  desiredName: string,
  expectedVersion: number,
): ProjectRenamed {
  if (expectedVersion !== project.version) throw new Error("STALE_VERSION");
  const name = desiredName.trim();
  if (!name) throw new Error("EMPTY_NAME");
  return { type: "project.renamed", projectId: project.id, version: project.version + 1, name };
}

// Apply reconstructs a view purely from a valid ordered fact.
export function apply(project: Project, event: ProjectRenamed): Project {
  if (event.projectId !== project.id) throw new Error("WRONG_STREAM");
  if (event.version !== project.version + 1) throw new Error("EVENT_VERSION_GAP");
  if (!event.name.trim()) throw new Error("INVALID_EVENT");
  return { id: project.id, name: event.name, version: event.version };
}

export function replay(initial: Project, events: readonly ProjectRenamed[]): Project {
  return events.reduce(apply, initial);
}
