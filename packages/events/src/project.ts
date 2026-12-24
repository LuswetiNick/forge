import type {
  ProjectCommand,
  ProjectEvent,
  ProjectEventContext,
  ProjectResult,
} from "@forge/core/project";
import { z } from "zod";

const uuidSchema = z.uuidv4().refine(id => id === id.toLowerCase());
const instantSchema = z.string().refine(at => {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(at)) return false;
  const instant = new Date(at);
  return Number.isFinite(instant.getTime()) && instant.toISOString() === at;
});

// String.length measures UTF16 code units, as required by the project contract.
const nameSchema = z.string().refine(
  name => name.length >= 1 && name.length <= 120
    && name === name.trim() && !/[\u0000\uD800-\uDFFF]/u.test(name),
);

const commandFields = z.strictObject({
  projectId: uuidSchema,
  expectedVersion: z.int().nonnegative(),
  name: z.string().trim().pipe(nameSchema),
});
const commandSchema = z.discriminatedUnion("type", [
  commandFields.extend({ type: z.literal("project.create") }),
  commandFields.extend({ type: z.literal("project.rename") }),
]) satisfies z.ZodType<ProjectCommand>;

const contextSchema = z.strictObject({
  eventId: uuidSchema,
  requestId: uuidSchema,
  at: instantSchema,
  actor: z.strictObject({ kind: z.literal("system"), id: z.literal("phase-0-fixture") }),
}) satisfies z.ZodType<ProjectEventContext>;

const eventFields = contextSchema.extend({
  schemaVersion: z.literal(1),
  streamId: uuidSchema,
  streamVersion: z.int().positive(),
  payload: z.strictObject({ name: nameSchema }),
});
const eventSchema = z.discriminatedUnion("type", [
  eventFields.extend({ type: z.literal("project.created") }),
  eventFields.extend({ type: z.literal("project.renamed") }),
]) satisfies z.ZodType<ProjectEvent>;

function parse<Value, Code extends string>(
  schema: z.ZodType<Value>,
  input: unknown,
  code: Code,
): ProjectResult<Value, Code> {
  const result = schema.safeParse(input);
  if (!result.success) return { ok: false, code };
  return { ok: true, value: result.data };
}

export function parseProjectId(input: unknown): ProjectResult<string, "INVALID_PROJECT_ID"> {
  return parse(uuidSchema, input, "INVALID_PROJECT_ID");
}

export function parseProjectCommand(input: unknown): ProjectResult<ProjectCommand, "INVALID_COMMAND"> {
  return parse(commandSchema, input, "INVALID_COMMAND");
}

export function parseProjectEventContext(
  input: unknown,
): ProjectResult<ProjectEventContext, "INVALID_CONTEXT"> {
  return parse(contextSchema, input, "INVALID_CONTEXT");
}

export function parseProjectEvent(
  input: unknown,
): ProjectResult<ProjectEvent, "INVALID_EVENT" | "UNSUPPORTED_SCHEMA_VERSION"> {
  if (typeof input === "object" && input !== null && "schemaVersion" in input) {
    const version = input.schemaVersion;
    if (typeof version === "number" && Number.isInteger(version) && version !== 1) {
      return { ok: false, code: "UNSUPPORTED_SCHEMA_VERSION" };
    }
  }
  return parse(eventSchema, input, "INVALID_EVENT");
}
