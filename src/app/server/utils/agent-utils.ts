import type {
	AgentSseEvent,
	AgentSseEventType,
} from "../schemas/agent-schema.js";

export default async function agentUtils() {
	/** 构造 SSE 消息事件 */
	async function buildSseMessage(
		type: AgentSseEventType,
		data: string,
	): Promise<AgentSseEvent> {
		switch (type) {
			case "session":
				return { event: "session", data: { sessionId: data } };
			case "delta":
				return { event: "delta", data: { text: data } };
			case "done":
				return { event: "done", data: { sessionId: data } };
			case "error":
				return { event: "error", data: { message: data } };
		}
	}

	return {
		buildSseMessage,
	};
}
