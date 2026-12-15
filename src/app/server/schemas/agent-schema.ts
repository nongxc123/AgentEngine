/** SSE 消息事件类型 */
export type AgentSseEventType = "session" | "delta" | "done" | "error";

/** SSE 消息事件数据映射 */
interface AgentSseEventDataMap {
	session: { sessionId: string };
	delta: { text: string };
	done: { sessionId: string };
	error: { message: string };
}

/** SSE 消息事件 */
export type AgentSseEvent = {
	[K in AgentSseEventType]: { event: K; data: AgentSseEventDataMap[K] };
}[AgentSseEventType];
