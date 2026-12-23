import { pgTable, text, uuid } from "drizzle-orm/pg-core";

export const fixtures = pgTable("p0_db_fixture", {
  id: uuid("id").primaryKey(),
  sample: text("sample").notNull(),
});
