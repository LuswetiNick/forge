import { runProjectOutbox } from "../src/project-outbox";

const [eventId, ...extra] = process.argv.slice(2);
if (!eventId || extra.length) {
  console.error("Usage: bun run db:run-project-outbox <create-event-uuid>");
  process.exitCode = 1;
} else {
  const result = await runProjectOutbox(eventId);
  console.log(JSON.stringify(result));
  if (!result.ok) process.exitCode = 1;
}
