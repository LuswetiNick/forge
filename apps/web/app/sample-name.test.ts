import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleNameSchema } from "./sample-name";

test("trims a sample name and accepts the minimum length", () => {
  assert.equal(sampleNameSchema.parse("  Ore  "), "Ore");
});

test("accepts the maximum length", () => {
  assert.equal(sampleNameSchema.safeParse("a".repeat(32)).success, true);
});

test("rejects blank and short names", () => {
  for (const value of ["", "   ", " ab "]) {
    assert.equal(sampleNameSchema.safeParse(value).success, false);
  }
});

test("rejects names longer than the limit and values that are not strings", () => {
  assert.equal(sampleNameSchema.safeParse("a".repeat(33)).success, false);
  assert.equal(sampleNameSchema.safeParse(123).success, false);
});
