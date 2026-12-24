export type ProjectState =
  | Readonly<{ status: "absent"; id: string; version: 0 }>
  | Readonly<{ status: "created"; id: string; name: string; version: number }>;

export type ProjectCommand = Readonly<{
  projectId: string;
  expectedVersion: number;
  name: string;
}> & (Readonly<{ type: "project.create" }> | Readonly<{ type: "project.rename" }>);

export type ProjectEventContext = Readonly<{
  eventId: string;
  requestId: string;
  at: string;
  actor: Readonly<{ kind: "system"; id: "phase-0-fixture" }>;
}>;

export type ProjectEvent = ProjectEventContext & Readonly<{
  streamId: string;
  streamVersion: number;
  schemaVersion: 1;
  payload: Readonly<{ name: string }>;
}> & (Readonly<{ type: "project.created" }> | Readonly<{ type: "project.renamed" }>);

type Success<Value> = Readonly<{ ok: true; value: Value }>;
type Failure<Code extends string> = Readonly<{ ok: false; code: Code }>;
export type ProjectResult<Value, Code extends string> = Success<Value> | Failure<Code>;

type DecisionError =
  | "WRONG_STREAM"
  | "STALE_VERSION"
  | "PROJECT_ALREADY_EXISTS"
  | "PROJECT_NOT_FOUND"
  | "NAME_UNCHANGED"
  | "VERSION_LIMIT";

type HistoryError = "WRONG_STREAM" | "UNEXPECTED_STREAM_VERSION" | "INVALID_TRANSITION";
type ReplayResult<Code extends string> =
  | Success<ProjectState>
  | (Failure<HistoryError | Code> & Readonly<{ index: number }>);

export function emptyProject(projectId: string): ProjectState {
  return { status: "absent", id: projectId, version: 0 };
}

export function decideProject(
  state: ProjectState,
  command: ProjectCommand,
  context: ProjectEventContext,
): ProjectResult<ProjectEvent, DecisionError> {
  if (command.projectId !== state.id) return { ok: false, code: "WRONG_STREAM" };
  if (command.expectedVersion !== state.version) return { ok: false, code: "STALE_VERSION" };

  if (command.type === "project.create") {
    if (state.status === "created") return { ok: false, code: "PROJECT_ALREADY_EXISTS" };
  } else {
    if (state.status === "absent") return { ok: false, code: "PROJECT_NOT_FOUND" };
    if (command.name === state.name) return { ok: false, code: "NAME_UNCHANGED" };
  }

  if (state.version === Number.MAX_SAFE_INTEGER) return { ok: false, code: "VERSION_LIMIT" };

  const { eventId, requestId, at, actor } = context;
  return {
    ok: true,
    value: {
      type: command.type === "project.create" ? "project.created" : "project.renamed",
      schemaVersion: 1,
      streamId: state.id,
      streamVersion: state.version + 1,
      eventId,
      requestId,
      at,
      actor,
      payload: { name: command.name },
    },
  };
}

export function applyProjectEvent(
  state: ProjectState,
  event: ProjectEvent,
): ProjectResult<ProjectState, HistoryError> {
  if (event.streamId !== state.id) return { ok: false, code: "WRONG_STREAM" };
  if (event.streamVersion !== state.version + 1) {
    return { ok: false, code: "UNEXPECTED_STREAM_VERSION" };
  }

  if (event.type === "project.created") {
    if (state.status === "created") return { ok: false, code: "INVALID_TRANSITION" };
  } else {
    if (state.status === "absent" || event.payload.name === state.name) {
      return { ok: false, code: "INVALID_TRANSITION" };
    }
  }

  return {
    ok: true,
    value: {
      status: "created",
      id: state.id,
      name: event.payload.name,
      version: event.streamVersion,
    },
  };
}

function replayEvents<Input, Code extends string>(
  projectId: string,
  events: readonly Input[],
  decode: (event: Input) => ProjectResult<ProjectEvent, Code>,
): ReplayResult<Code> {
  let state = emptyProject(projectId);
  for (const [index, input] of events.entries()) {
    const event = decode(input);
    if (!event.ok) return { ...event, index };

    const nextState = applyProjectEvent(state, event.value);
    if (!nextState.ok) return { ...nextState, index };
    state = nextState.value;
  }
  return { ok: true, value: state };
}

export function replayProject(projectId: string, events: readonly ProjectEvent[]): ReplayResult<never> {
  return replayEvents<ProjectEvent, never>(projectId, events, event => ({ ok: true, value: event }));
}

// The caller supplies a validated stream ID and the decoder for the source format.
export function replayRawProject<Code extends string>(
  projectId: string,
  events: readonly unknown[],
  decode: (event: unknown) => ProjectResult<ProjectEvent, Code>,
): ReplayResult<Code> {
  return replayEvents(projectId, events, decode);
}
