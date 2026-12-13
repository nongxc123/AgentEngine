import { defineRelations, sql } from "drizzle-orm";
import {
	jsonb,
	pgTable,
	smallint,
	timestamp,
	varchar,
} from "drizzle-orm/pg-core";
import type { AGSessionSnapshot } from "./agent-sessions-schema.js";

export const agentSessions = pgTable("agent_sessions", {
	id: varchar("id", { length: 48 }).primaryKey(),
	snapshot: jsonb("snapshot").$type<AGSessionSnapshot>(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.default(sql`CURRENT_TIMESTAMP`),
	isDel: smallint("is_del").notNull().default(0),
});

export const relations = defineRelations({
	agentSessions,
});
