import {
  applyProjectEvent,
  decideProject,
  emptyProject,
  replayProject,
  type ProjectCommand,
  type ProjectEvent,
  type ProjectEventContext,
  type ProjectState,
} from "@forge/core/project";
import { expect, test } from "bun:test";

const id = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";
const context = Object.freeze({
  eventId: "00000000-0000-4000-8000-000000000003",
  requestId: "00000000-0000-4000-8000-000000000004",
  at: "2026-12-24T01:02:03.004Z",
  actor: Object.freeze({ kind: "system", id: "phase-0-fixture" }),
} satisfies ProjectEventContext);
const create = Object.freeze({
  type: "project.create",
  projectId: id,
  expectedVersion: 0,
  name: "Ore",
} satisfies ProjectCommand);
const rename = Object.freeze({
  type: "project.rename",
  projectId: id,
  expectedVersion: 1,
  name: "Copper",
} satisfies ProjectCommand);
const absent = Object.freeze(emptyProject(id));
const created = Object.freeze({
  status: "created", id, name: "Ore", version: 1,
} satisfies ProjectState);
const creation = Object.freeze({
  ...context,
  type: "project.created",
  schemaVersion: 1,
  streamId: id,
  streamVersion: 1,
  payload: Object.freeze({ name: "Ore" }),
} satisfies ProjectEvent);
const renamed = Object.freeze({
  ...creation,
  eventId: "00000000-0000-4000-8000-000000000005",
  requestId: "00000000-0000-4000-8000-000000000006",
  type: "project.renamed",
  streamVersion: 2,
  payload: Object.freeze({ name: "Copper" }),
} satisfies ProjectEvent);

test("empty replay yields absence and a create decision is deterministic with frozen inputs", () => {
  expect(replayProject(id, [])).toEqual({ ok: true, value: absent });
  const decision = decideProject(absent, create, context);
  expect(decision).toEqual({ ok: true, value: creation });
  expect(decideProject(absent, create, context)).toEqual(decision);
  expect(applyProjectEvent(absent, creation)).toEqual({ ok: true, value: created });
  expect(absent).toEqual({ status: "absent", id, version: 0 });
});

test("decision rejects wrong stream before a stale version or invalid transition", () => {
  expect(decideProject(absent, { ...rename, projectId: otherId }, context))
    .toEqual({ ok: false, code: "WRONG_STREAM" });
  expect(decideProject(absent, rename, context)).toEqual({ ok: false, code: "STALE_VERSION" });
  expect(decideProject(created, create, context)).toEqual({ ok: false, code: "STALE_VERSION" });
});

test("decision rejects invalid transitions at the current version", () => {
  expect(decideProject(absent, { ...rename, expectedVersion: 0 }, context))
    .toEqual({ ok: false, code: "PROJECT_NOT_FOUND" });
  expect(decideProject(created, { ...create, expectedVersion: 1 }, context))
    .toEqual({ ok: false, code: "PROJECT_ALREADY_EXISTS" });
  expect(decideProject(created, { ...rename, name: created.name }, context))
    .toEqual({ ok: false, code: "NAME_UNCHANGED" });
});

test("decision allows the last safe version and rejects version exhaustion", () => {
  const limit = Number.MAX_SAFE_INTEGER;
  const result = decideProject(
    { ...created, version: limit - 1 },
    { ...rename, expectedVersion: limit - 1 },
    context,
  );
  expect(result).toEqual({
    ok: true,
    value: { ...context, type: "project.renamed", schemaVersion: 1, streamId: id,
      streamVersion: limit, payload: { name: rename.name } },
  });
  expect(decideProject({ ...created, version: limit }, { ...rename, expectedVersion: limit }, context))
    .toEqual({ ok: false, code: "VERSION_LIMIT" });
});

test("application rejects wrong streams, gaps and repeated versions", () => {
  expect(applyProjectEvent(absent, { ...renamed, streamId: otherId }))
    .toEqual({ ok: false, code: "WRONG_STREAM" });
  expect(applyProjectEvent(created, { ...renamed, streamVersion: 3 }))
    .toEqual({ ok: false, code: "UNEXPECTED_STREAM_VERSION" });
  expect(applyProjectEvent(created, creation))
    .toEqual({ ok: false, code: "UNEXPECTED_STREAM_VERSION" });
  expect(replayProject(id, [renamed, creation]))
    .toEqual({ ok: false, code: "UNEXPECTED_STREAM_VERSION", index: 0 });
});

test("application rejects invalid facts even when their versions are contiguous", () => {
  expect(applyProjectEvent(absent, { ...renamed, streamVersion: 1 }))
    .toEqual({ ok: false, code: "INVALID_TRANSITION" });
  expect(applyProjectEvent(created, { ...creation, streamVersion: 2 }))
    .toEqual({ ok: false, code: "INVALID_TRANSITION" });
  expect(applyProjectEvent(created, { ...renamed, payload: creation.payload }))
    .toEqual({ ok: false, code: "INVALID_TRANSITION" });
  expect(replayProject(id, [creation, renamed, creation]))
    .toEqual({ ok: false, code: "UNEXPECTED_STREAM_VERSION", index: 2 });
  expect(created).toEqual({ status: "created", id, version: 1, name: "Ore" });
});
