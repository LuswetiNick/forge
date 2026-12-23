import { describe, expect, test } from "bun:test";
import { apply, rename, replay, type Project } from "./project";

const initial: Project = { id: "synthetic-project", name: "Initial", version: 0 };

describe("Phase 0 pure project contract", () => {
  test("a command decides a fact without mutating current state", () => {
    const event = rename(initial, "  Forge demo  ", 0);
    expect(event).toEqual({
      type: "project.renamed", projectId: initial.id, version: 1, name: "Forge demo",
    });
    expect(initial.name).toBe("Initial");
    expect(apply(initial, event)).toEqual({ id: initial.id, name: "Forge demo", version: 1 });
  });

  test("reject stale command and blank name", () => {
    expect(() => rename(initial, "New", 1)).toThrow("STALE_VERSION");
    expect(() => rename(initial, " ", 0)).toThrow("EMPTY_NAME");
  });

  test("replay matches incrementally applied view", () => {
    const first = rename(initial, "One", 0);
    const view = apply(initial, first);
    const second = rename(view, "Two", 1);
    expect(replay(initial, [first, second])).toEqual(apply(view, second));
  });

  test("reject a fact for another stream or out of order", () => {
    const event = rename(initial, "Next", 0);
    expect(() => apply(initial, { ...event, projectId: "other" })).toThrow("WRONG_STREAM");
    expect(() => apply(initial, { ...event, version: 2 })).toThrow("EVENT_VERSION_GAP");
    expect(() => apply(apply(initial, event), event)).toThrow("EVENT_VERSION_GAP");
  });
});
