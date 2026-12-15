import type { FastifyInstance } from "fastify";
import type { AgentSseEvent } from "../schemas/agent-schema.js";
import type { AgentSessionRow } from "../schemas/agent-sessions-schema.js";
import agentUtils from "../utils/agent-utils.js";
import { createEventQueue } from "../utils/event-queue.js";
import agentSessionsService from "./agent-sessions-service.js";
import piAgentService from "./pi-agent-service.js";

export default async function agentService(app: FastifyInstance) {
	const sessionService = await agentSessionsService(app);
	const piService = await piAgentService();
	const agUtils = await agentUtils();

	async function* sendMessage(params: {
		sessionId: string | null;
		message: string;
	}): AsyncGenerator<AgentSseEvent> {
		// 创建会话
		let session: AgentSessionRow;
		try {
			session = await sessionService.ensureSession(params.sessionId);
		} catch (error) {
			app.log.error({ err: error }, "创建会话失败");
			yield agUtils.buildSseMessage("error", "创建会话失败，请稍后重试");
			return;
		}

		// 让前端拿到 sessionId
		yield agUtils.buildSseMessage("session", `${session?.id}`);

		// 恢复会话
		const sessionManager = await piService.resumeSession(
			session.id,
			session.snapshot,
		);

		// 创建pi会话
		const { session: chatSession } =
			await piService.createSession(sessionManager);

		// 创建 SSE 事件队列
		const queue = createEventQueue<AgentSseEvent>();

		// 调用 pi 接口发送消息，处理输出
		piService
			.send(params.message, chatSession, sessionManager, (event) => {
				// 输出消息后的回调方法
				if (event.type === "text_delta") {
					// 将一次消息输出，记为一次 SSE 事件，入队
					queue.push({
						event: "delta",
						data: {
							text: event.delta,
						},
					});
				}
			})
			.then(async (result) => {
				// 输出结束后的处理
				let saveError: unknown;
				// 保存快照
				if (result.snapshot) {
					try {
						await sessionService.saveSnapshot(session.id, result.snapshot);
					} catch (error) {
						saveError = error;
					}
				} else if (result.ok) {
					saveError = new Error("会话快照为空");
				}
				// 如果保存成功，记为结束事件
				if (result.ok && !saveError) {
					queue.push({
						event: "done",
						data: {
							sessionId: session.id,
						},
					});
				} else {
					// 如果保存失败，记为一次错误事件
					app.log.error(
						{
							err: result.ok ? saveError : result.error,
						},
						result.ok ? "会话快照保存失败" : "智能体响应错误",
					);
					queue.push({
						event: "error",
						data: {
							message: "生成失败，请稍后重试 ",
						},
					});
				}
			})
			.catch((error) => {
				// 如果智能体输出过程出现错误的处理，记为一次错误事件
				app.log.error(
					{
						err: error,
					},
					"智能体响应错误",
				);
				queue.push({
					event: "error",
					data: {
						message: "生成失败，请稍后重试",
					},
				});
			})
			.finally(() => queue.close());

		try {
			for await (const message of queue.iterate()) {
				yield message;
			}
		} finally {
			// 如果客户端断开连接就结束，但后台还是会完成消息输出和快照保存
			queue.close();
		}
	}

	return {
		sendMessage,
	};
}
