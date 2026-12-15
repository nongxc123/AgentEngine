import type {
	SessionEntry,
	SessionHeader,
} from "@earendil-works/pi-coding-agent";
import type { agentSessions } from "./table-schema.js";

export type AGlistQuery = {
	page?: number;
	size?: number;
};

export const AGlistQuerySchema = {
	type: "object",
	properties: {
		page: { type: "integer", minimum: 1, default: 1 },
		size: { type: "integer", minimum: 1, maximum: 100, default: 20 },
	},
};

export type AGSendMessageBody = {
	sessionId?: string;
	message: string;
};

export const AGSendMessageSchema = {
	type: "object",
	required: ["message"],
	properties: {
		sessionId: { type: "string" },
		message: { type: "string", minLength: 1 },
	},
};

export interface AGSessionSnapshot {
	sdkVersion: string;
	header: SessionHeader;
	entries: SessionEntry[];
	leafId: string | null;
}

export type AgentSessionRow = typeof agentSessions.$inferSelect;
