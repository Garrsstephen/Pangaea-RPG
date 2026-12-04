import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const saveSlots = pgTable(
  'save_slots',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    slot: integer('slot').notNull(),
    heroName: text('hero_name').notNull(),
    archetype: text('archetype').notNull(),
    tier: integer('tier').notNull().default(1),
    level: integer('level').notNull().default(1),
    score: integer('score').notNull().default(0),
    payloadJson: text('payload_json').notNull(),
    updatedAt: timestamp('updated_at').defaultNow(),
  },
  (table) => [uniqueIndex('save_slots_user_slot_idx').on(table.userId, table.slot)]
);

export const usersRelations = relations(users, ({ many }) => ({
  saveSlots: many(saveSlots),
}));

export const saveSlotsRelations = relations(saveSlots, ({ one }) => ({
  owner: one(users, {
    fields: [saveSlots.userId],
    references: [users.id],
  }),
}));
