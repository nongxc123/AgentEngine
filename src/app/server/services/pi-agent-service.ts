import type {
	AgentSession,
	CreateAgentSessionResult,
	SessionHeader,
} from "@earendil-works/pi-coding-agent";
import {
	createAgentSession,
	ModelRuntime,
	SessionManager,
} from "@earendil-works/pi-coding-agent";
import type { AGSessionSnapshot } from "../schemas/agent-sessions-schema.js";
import type {
	AgentOutputEvent,
	PiTurnResult,
} from "../schemas/pi-agent-schema.js";

const SDK_VERSION = "1.9.1";

export default async function piAgentService() {
	/** 创建会话 */
	async function createSession(
		sessionManager: SessionManager,
	): Promise<CreateAgentSessionResult> {
		const modelRuntime = await ModelRuntime.create();
		const models = await modelRuntime.getAllAvailable();
		return await createAgentSession({
			modelRuntime,
			// @ts-expect-error
			model: models[0],
			tools: [],
			sessionManager: sessionManager,
		});
	}

	/** 恢复会话 */
	async function resumeSession(
		sessionId: string,
		snapshot: AGSessionSnapshot | null,
	): Promise<SessionManager> {
		// 恢复会话
		const sessionManager = snapshot
			? SessionManager.inMemory(process.cwd(), undefined, [
					snapshot.header,
					...snapshot.entries,
				])
			: SessionManager.inMemory(process.cwd(), { id: sessionId });

		// 恢复分支
		if (snapshot) {
			if (snapshot.leafId === null) {
				sessionManager.resetLeaf();
			} else {
				sessionManager.branch(snapshot.leafId);
			}
		}

		return sessionManager;
	}

	/** 从 SDK 提取快照信息 */
	function captureSnapshot(sessionManager: SessionManager): AGSessionSnapshot {
		return {
			sdkVersion: SDK_VERSION,
			header: sessionManager.getHeader() ?? ({} as SessionHeader),
			entries: sessionManager.getEntries(),
			leafId: sessionManager.getLeafId(),
		};
	}

	/** 发起消息 */
	async function send(
		message: string,
		chatSession: AgentSession,
		sessionManager: SessionManager,
		onEvent?: (event: AgentOutputEvent) => void,
	): Promise<PiTurnResult> {
		let unsubscribe: (() => void) | undefined;
		let hasListenerError = false;
		let listenerError: unknown;

		try {
			// 订阅输出
			unsubscribe = chatSession.subscribe((event) => {
				// 非增量消息事件，退出
				if (
					event.type !== "message_update" ||
					event.assistantMessageEvent.type !== "text_delta"
				) {
					return;
				}

				// 回调接口，输出消息
				try {
					onEvent?.({
						type: "text_delta",
						delta: event.assistantMessageEvent.delta,
					});
				} catch (error) {
					// 有异常先记录，不停止消息输出
					if (!hasListenerError) {
						hasListenerError = true;
						listenerError = error;
					}
				}
			});

			// 发起对话
			await chatSession.prompt(message);

			if (hasListenerError) {
				throw listenerError;
			}

			return {
				ok: true,
				snapshot: captureSnapshot(sessionManager),
			};
		} catch (error) {
			return {
				// prompt 失败也要返回快照，让 agent-service 能保存这一轮的部分对话
				ok: false,
				snapshot: sessionManager ? captureSnapshot(sessionManager) : null,
				error: hasListenerError ? listenerError : error,
			};
		} finally {
			// 清理资源x
			unsubscribe?.();
			chatSession?.dispose();
		}
	}

	return {
		createSession,
		resumeSession,
		captureSnapshot,
		send,
	};
}
