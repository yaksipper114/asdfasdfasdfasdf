// server/schema.ts
import {
  pgTable, text, varchar, bigserial, bigint, timestamp, uniqueIndex
} from "drizzle-orm/pg-core";

/** USERS (auth) */
export const users = pgTable("users", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: text("name").notNull().default(""),
  email: varchar("email", { length: 320 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => ({
  emailIdx: uniqueIndex("users_email_unique").on(t.email),
}));

/** APPLICATIONS (your “apps”) */
export const applications = pgTable("applications", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => users.id, { onDelete: "cascade" }),
  college: text("college").notNull().default(""),
  status: text("status").notNull().default("drafting"),  // "drafting" | "submitted"
  deadline: text("deadline").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** DRAFTS per application */
export const drafts = pgTable("drafts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  appId: bigint("app_id", { mode: "number" }).notNull().references(() => applications.id, { onDelete: "cascade" }),
  title: text("title").notNull().default("New Draft"),
  prompt: text("prompt").notNull().default(""),
  content: text("content").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** EXTRACURRICULARS (ECs) */
export const ecs = pgTable("ecs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => users.id, { onDelete: "cascade" }),
  org: text("org").notNull().default(""),
  role: text("role").notNull().default(""),
  impact: text("impact").notNull().default(""),
  location: text("location").notNull().default(""),
  dates: text("dates").notNull().default(""),
  hours: text("hours").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** COMMON APP ESSAY — 1 per user */
export const commonEssays = pgTable("common_essays", {
  userId: bigint("user_id", { mode: "number" }).primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  prompt: text("prompt").notNull().default(""),
  content: text("content").notNull().default(""),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
