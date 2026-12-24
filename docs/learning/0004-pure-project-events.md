# Lesson 0004: From project intent to replay

A command describes what you want to change and the stream version you saw. With an absent project at `0`, the decision proposes a creation fact at `1`. Applying it yields the first named project. A rename changes the name and advances the version without changing the ID. You can run that decision twice with the same values and see the same proposed fact.

One rule trims a name as it enters through a command. An event already records a canonical name, so its decoder rejects extra whitespace. The length test found that Zod's default string limit counted differently from the contract for emoji. The explicit UTF16 bound now accepts sixty emoji and rejects sixty one.

The useful replay exercise combines two failures. Put a valid creation first, a second creation with the next version second, and malformed data third. Raw replay reports `INVALID_TRANSITION` at index `1` and never decodes the third value. The caller receives no partial view. The same replay loop also shows why event timestamps can go backward without changing history order.

For review, you can follow the public imports in `packages/events/src/project.test.ts`. The caller uses the Zod decoder from events and passes it to core. Core folds the facts from an empty state using the same reducer as incremental application. The next question for `F0-005` is what happens when two callers read the same version. Both pure decisions can succeed. Only the real PostgreSQL transaction can choose the committed append and give retries a durable result.
