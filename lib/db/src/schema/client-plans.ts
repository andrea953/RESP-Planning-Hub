import { pgTable, text, uuid, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const clientPlansTable = pgTable("client_plans", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: text("owner_id").notNull(),
  name: text("name").notNull(),
  savingsState: jsonb("savings_state"),
  withdrawalInputs: jsonb("withdrawal_inputs"),
  shareTokenHash: text("share_token_hash").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [index("client_plans_owner_idx").on(table.ownerId)]);

export const insertClientPlanSchema = createInsertSchema(clientPlansTable).omit({
  id: true, createdAt: true, updatedAt: true,
});
export type InsertClientPlan = z.infer<typeof insertClientPlanSchema>;
export type ClientPlan = typeof clientPlansTable.$inferSelect;