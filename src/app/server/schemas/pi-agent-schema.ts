import type { AGSessionSnapshot } from "./agent-sessions-schema.js";

/** pi 输出的语义事件类型 */
export type AgentOutputEvent = {
	type: "text_delta";
	delta: string;
};

/** pi 响应结果 */
export type PiTurnResult =
	| { ok: true; snapshot: AGSessionSnapshot }
	| { ok: false; snapshot: AGSessionSnapshot | null; error: unknown };
