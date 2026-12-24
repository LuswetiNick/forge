import {
  applyProjectEvent,
  decideProject,
  emptyProject,
  replayProject,
  replayRawProject,
  type ProjectCommand,
  type ProjectEvent,
  type ProjectEventContext,
  type ProjectResult,
} from "@forge/core/project";
import {
  parseProjectCommand,
  parseProjectEvent,
  parseProjectEventContext,
  parseProjectId,
} from "@forge/events/project";
import { expect, test } from "bun:test";

const id = "00000000-0000-4000-8000-0000000000aa";
const context = {
  eventId: "00000000-0000-4000-8000-000000000001",
  requestId: "00000000-0000-4000-8000-000000000002",
  at: "2026-12-24T12:00:00.000Z",
  actor: { kind: "system", id: "phase-0-fixture" },
} satisfies ProjectEventContext;
const create = {
  type: "project.create", projectId: id, expectedVersion: 0, name: "Ore",
} satisfies ProjectCommand;
const creation = {
  ...context,
  type: "project.created",
  streamId: id,
  streamVersion: 1,
  schemaVersion: 1,
  payload: { name: "Ore" },
} satisfies ProjectEvent;

function valueOf<Value>(result: ProjectResult<Value, string>): Value {
  if (!result.ok) throw new Error(result.code);
  return result.value;
}

test("validated commands decide facts that rebuild from JSON by stream version", () => {
  const projectId = valueOf(parseProjectId(id));
  const initial = Object.freeze(emptyProject(projectId));
  const createCommand = Object.freeze(valueOf(parseProjectCommand({ ...create, name: " Ore " })));
  const createContext = Object.freeze(valueOf(parseProjectEventContext(context)));
  const first = valueOf(decideProject(initial, createCommand, createContext));
  expect(first).toEqual(creation);
  expect(replayRawProject(projectId, [first], parseProjectEvent))
    .toEqual({ ok: true, value: { status: "created", id, name: "Ore", version: 1 } });
  const created = Object.freeze(valueOf(applyProjectEvent(initial, first)));
  const second = valueOf(decideProject(created, valueOf(parseProjectCommand({
    type: "project.rename", projectId, expectedVersion: 1, name: " Copper  Ore ",
  })), valueOf(parseProjectEventContext({
    ...context,
    eventId: "00000000-0000-4000-8000-000000000003",
    requestId: "00000000-0000-4000-8000-000000000004",
  }))));
  const afterRename = Object.freeze(valueOf(applyProjectEvent(created, second)));
  const third = valueOf(decideProject(afterRename, valueOf(parseProjectCommand({
    type: "project.rename", projectId, expectedVersion: 2, name: "Iron",
  })), valueOf(parseProjectEventContext({
    ...context,
    eventId: "00000000-0000-4000-8000-000000000005",
    requestId: "00000000-0000-4000-8000-000000000006",
    at: "2026-12-24T11:59:59.999Z",
  }))));

  expect(second).toEqual({
    ...creation,
    type: "project.renamed",
    streamVersion: 2,
    eventId: "00000000-0000-4000-8000-000000000003",
    requestId: "00000000-0000-4000-8000-000000000004",
    payload: { name: "Copper  Ore" },
  });
  const incremental = valueOf(applyProjectEvent(afterRename, third));
  expect(incremental).toEqual({ status: "created", id, name: "Iron", version: 3 });

  const raw: unknown[] = [first, second, third].map(event => JSON.parse(JSON.stringify(event)));
  const decoded = raw.map(event => valueOf(parseProjectEvent(event)));
  expect(decoded).toEqual([first, second, third]);
  expect(valueOf(replayProject(projectId, decoded))).toEqual(incremental);
  expect(valueOf(replayRawProject(projectId, raw, parseProjectEvent))).toEqual(incremental);
  expect(valueOf(replayRawProject(projectId, raw, parseProjectEvent))).toEqual(incremental);
  expect(created).toEqual({ status: "created", id, name: "Ore", version: 1 });
});

test("command trimming preserves case and internal space; name lengths use UTF16", () => {
  for (const name of ["X", "A".repeat(120), "😀".repeat(60), "Copper  Ore"]) {
    expect(parseProjectCommand({ ...create, name: ` \t${name}\n ` }))
      .toEqual({ ok: true, value: { ...create, name } });
    expect(parseProjectEvent({ ...creation, payload: { name } }).ok).toBe(true);
  }

  const normalized = valueOf(parseProjectCommand({
    ...create, type: "project.rename", expectedVersion: 1, name: " Ore ",
  }));
  const current = valueOf(applyProjectEvent(emptyProject(id), valueOf(parseProjectEvent(creation))));
  expect(decideProject(current, normalized, valueOf(parseProjectEventContext(context))))
    .toEqual({ ok: false, code: "NAME_UNCHANGED" });
});

test.each(["", " \t", "A".repeat(121), "😀".repeat(61), "A\0B", "\uD800", "\uDC00", 42])(
  "rejects invalid name for both a command and a fact: %p",
  name => {
    expect(parseProjectCommand({ ...create, name })).toEqual({ ok: false, code: "INVALID_COMMAND" });
    expect(parseProjectEvent({ ...creation, payload: { name } }))
      .toEqual({ ok: false, code: "INVALID_EVENT" });
  },
);

test.each([" Ore", "Ore ", "Ore\n"])("event parsing does not trim %p", name => {
  expect(parseProjectEvent({ ...creation, payload: { name } }))
    .toEqual({ ok: false, code: "INVALID_EVENT" });
});

test.each([null, 123, "not-a-uuid", id.toUpperCase(), `${id}\n`,
  "00000000-0000-7000-8000-0000000000aa", "00000000-0000-4000-7000-0000000000aa"])(
  "rejects a noncanonical UUIDv4 at every ID field: %p",
  invalidId => {
    expect(parseProjectId(invalidId)).toEqual({ ok: false, code: "INVALID_PROJECT_ID" });
    expect(parseProjectCommand({ ...create, projectId: invalidId }).ok).toBe(false);
    expect(parseProjectEventContext({ ...context, eventId: invalidId }).ok).toBe(false);
    expect(parseProjectEventContext({ ...context, requestId: invalidId }).ok).toBe(false);
    expect(parseProjectEvent({ ...creation, streamId: invalidId }).ok).toBe(false);
  },
);

test.each([
  "0000-12-24T12:00:00.000Z", "10000-12-24T12:00:00.000Z", "2025-02-29T12:00:00.000Z",
  "2026-04-31T12:00:00.000Z", "2026-12-24T24:00:00.000Z", "2026-12-24T12:00:60.000Z",
  "2026-12-24T12:00:00.000+00:00", "2026-12-24T12:00:00Z", `${context.at}\n`, 0,
])("rejects an invalid or noncanonical timestamp: %p", at => {
  expect(parseProjectEventContext({ ...context, at })).toEqual({ ok: false, code: "INVALID_CONTEXT" });
  expect(parseProjectEvent({ ...creation, at })).toEqual({ ok: false, code: "INVALID_EVENT" });
});

test.each(["0001-01-01T00:00:00.000Z", "2024-02-29T12:00:00.001Z", "9999-12-31T23:59:59.999Z"])(
  "accepts calendar and year boundaries: %p",
  at => expect(parseProjectEventContext({ ...context, at }).ok).toBe(true),
);

test("rejects missing fields, unknown fields and unexpected discriminators", () => {
  for (const command of [null, [create], { ...create, type: "project.remove" },
    { ...create, unexpected: true }, { type: create.type, projectId: id, name: "Ore" }]) {
    expect(parseProjectCommand(command)).toEqual({ ok: false, code: "INVALID_COMMAND" });
  }
  for (const input of [null, [context], { ...context, unexpected: true },
    { ...context, requestId: undefined }, { ...context, actor: { ...context.actor, unexpected: true } },
    { ...context, actor: { ...context.actor, kind: "owner" } },
    { ...context, actor: { kind: "system" } }]) {
    expect(parseProjectEventContext(input)).toEqual({ ok: false, code: "INVALID_CONTEXT" });
  }
  for (const event of [null, [creation], { ...creation, type: "project.create" },
    { ...creation, cursor: "1" }, { ...creation, eventId: undefined },
    { ...creation, actor: { ...context.actor, unexpected: true } },
    { ...creation, payload: { ...creation.payload, unexpected: true } },
    { ...creation, payload: {} }]) {
    expect(parseProjectEvent(event)).toEqual({ ok: false, code: "INVALID_EVENT" });
  }
});

test("distinguishes unsupported integer schema versions from malformed version fields", () => {
  for (const schemaVersion of [0, 2, -1]) {
    expect(parseProjectEvent({ ...creation, schemaVersion }))
      .toEqual({ ok: false, code: "UNSUPPORTED_SCHEMA_VERSION" });
  }
  for (const schemaVersion of [undefined, null, "1", 1.5, NaN]) {
    expect(parseProjectEvent({ ...creation, schemaVersion }))
      .toEqual({ ok: false, code: "INVALID_EVENT" });
  }
});

test.each([-1, 1.5, "1", Number.MAX_SAFE_INTEGER + 1, Infinity, NaN])(
  "rejects unsafe or invalid stream versions: %p",
  version => {
    expect(parseProjectCommand({ ...create, expectedVersion: version }))
      .toEqual({ ok: false, code: "INVALID_COMMAND" });
    expect(parseProjectEvent({ ...creation, streamVersion: version }))
      .toEqual({ ok: false, code: "INVALID_EVENT" });
  },
);

test("only the expected version accepts zero; both accept the largest safe integer", () => {
  expect(parseProjectCommand({ ...create, expectedVersion: 0 }).ok).toBe(true);
  expect(parseProjectEvent({ ...creation, streamVersion: 0 }).ok).toBe(false);
  expect(parseProjectCommand({ ...create, expectedVersion: Number.MAX_SAFE_INTEGER }).ok).toBe(true);
  expect(parseProjectEvent({ ...creation, streamVersion: Number.MAX_SAFE_INTEGER }).ok).toBe(true);
});

test("raw replay reports the first decode failure with its index and no state", () => {
  expect(replayRawProject(id, [], parseProjectEvent)).toEqual({ ok: true, value: emptyProject(id) });
  expect(replayRawProject(id, [creation, null, creation], parseProjectEvent))
    .toEqual({ ok: false, code: "INVALID_EVENT", index: 1 });
  expect(replayRawProject(id, [creation, { ...creation, schemaVersion: 2 }], parseProjectEvent))
    .toEqual({ ok: false, code: "UNSUPPORTED_SCHEMA_VERSION", index: 1 });
});

test("raw replay stops decoding after the first transition failure", () => {
  const invalidTransition = { ...creation, streamVersion: 2 };
  const events = Object.freeze([Object.freeze(creation), Object.freeze(invalidTransition), null]);
  const visited: unknown[] = [];
  const result = replayRawProject(id, events, input => {
    visited.push(input);
    return parseProjectEvent(input);
  });
  expect(result).toEqual({ ok: false, code: "INVALID_TRANSITION", index: 1 });
  expect(visited).toEqual([creation, invalidTransition]);
  expect(replayRawProject(id, [creation, { ...creation, streamVersion: 3 }], parseProjectEvent))
    .toEqual({ ok: false, code: "UNEXPECTED_STREAM_VERSION", index: 1 });
});
