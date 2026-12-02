import { relations } from 'drizzle-orm';
import { index, jsonb, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const clientPlans = pgTable(
  'client_plans',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.uid, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    savingsState: jsonb('savings_state'),
    withdrawalInputs: jsonb('withdrawal_inputs'),
    shareTokenHash: text('share_token_hash').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [index('client_plans_owner_idx').on(table.ownerId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  clientPlans: many(clientPlans),
}));

export const clientPlansRelations = relations(clientPlans, ({ one }) => ({
  owner: one(users, {
    fields: [clientPlans.ownerId],
    references: [users.uid],
  }),
}));

export type UserRecord = typeof users.$inferSelect;
export type ClientPlanRecord = typeof clientPlans.$inferSelect;
