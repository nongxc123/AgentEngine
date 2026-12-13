import {
	createAgentSession,
	ModelRuntime,
	type SessionHeader,
	SessionManager,
} from "@earendil-works/pi-coding-agent";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import {
	type AGlistQuery,
	AGlistQuerySchema,
	type AGSendMessageBody,
	AGSendMessageSchema,
	type AGSessionSnapshot,
} from "../schemas/agent-sessions-schema.js";
import { success } from "../schemas/global-schema.js";
import { agentSessions } from "../schemas/table-schema.js";

export default async function agentSessionsRoutes(app: FastifyInstance) {
	app.get("", async () => {
		const result = await app.db
			.select()
			.from(agentSessions)
			.orderBy(agentSessions.createdAt);
		return success(result);
	});

	app.get<{ Querystring: AGlistQuery }>(
		"/page",
		{ schema: { querystring: AGlistQuerySchema } },
		async (req) => {
			const page = req.query.page ?? 1;
			const size = req.query.size ?? 10;
			const offset = (page - 1) * size;

			const total = await app.db.$count(agentSessions);

			const list = await app.db
				.select()
				.from(agentSessions)
				.orderBy(agentSessions.createdAt)
				.limit(size)
				.offset(offset);

			return success({
				list,
				total,
				page,
				size,
			});
		},
	);

	app.post("/new", async () => {
		const sessionId = crypto.randomUUID().toString();

		await app.db.insert(agentSessions).values({
			id: sessionId,
			snapshot: null,
		});

		return success({
			sessionId: sessionId,
		});
	});

	app.post<{ Body: AGSendMessageBody }>(
		"/send",
		{ schema: { body: AGSendMessageSchema }, sse: "only" },
		async (req, reply) => {
			// 加载会话
			const sessionId = req.body.sessionId ?? crypto.randomUUID();
			const message = req.body.message;

			// 加载会话
			let session = (
				await app.db
					.select()
					.from(agentSessions)
					.where(eq(agentSessions.id, sessionId))
			)[0];

			if (!session) {
				[session] = await app.db
					.insert(agentSessions)
					.values({ id: sessionId, snapshot: null })
					.returning();
			}

			// 恢复会话
			const chatSessionSnapshot = session?.snapshot;
			const sessionManager = chatSessionSnapshot
				? SessionManager.inMemory(process.cwd(), undefined, [
						chatSessionSnapshot.header,
						...chatSessionSnapshot.entries,
					])
				: SessionManager.inMemory(process.cwd(), { id: sessionId });

			// 恢复分支
			if (chatSessionSnapshot) {
				if (chatSessionSnapshot.leafId === null) {
					sessionManager.resetLeaf();
				} else {
					sessionManager.branch(chatSessionSnapshot.leafId);
				}
			}

			// 创建会话
			const modelRuntime = await ModelRuntime.create();
			const models = await modelRuntime.getAllAvailable();
			const { session: chatSession } = await createAgentSession({
				modelRuntime,
				// @ts-expect-error
				model: models[0],
				tools: [],
				sessionManager: sessionManager,
			});
			// 智能体输出
			let pendingSend: Promise<void> = Promise.resolve();
			let sendError: unknown;
			let sendFailed = false;
			const unsubscribe = chatSession.subscribe((event) => {
				if (
					event.type === "message_update" &&
					event.assistantMessageEvent.type === "text_delta"
				) {
					const text = event.assistantMessageEvent.delta;

					pendingSend = pendingSend
						.then(async () => {
							if (sendFailed || !reply.sse.isConnected) {
								return;
							}
							await reply.sse.send({
								event: "delta",
								data: { text: text },
							});
						})
						.catch((error) => {
							sendFailed = true;
							sendError = error;
						});
				}
			});

			// 发送消息
			try {
				// 发送会话信息
				await reply.sse.send({
					event: "session",
					data: { sessionId: sessionId },
				});
				// 发送消息
				await chatSession.prompt(message);
				// 等待消息发送完成
				await pendingSend;
				if (sendFailed) throw sendError;
				// 通知前端输出完成
				if (reply.sse.isConnected) {
					await reply.sse.send({
						event: "done",
						data: { sessionId: sessionId },
					});
				}
			} catch (error) {
				req.log.error({ err: error }, "智能体响应错误");

				// 等待消息完成
				await pendingSend;
				if (reply.sse.isConnected) {
					try {
						// 发送错误信息
						await reply.sse.send({
							event: "error",
							data: { message: "生成失败，请稍后重试" },
						});
					} catch (sendError) {
						req.log.error({ err: sendError }, "发送错误事件失败");
					}
				}
			} finally {
				// 将本轮消息写入快照
				const header = sessionManager.getHeader();
				if (!header) {
					req.log.error("会话 header 缺失");
				}

				const curSnapshot: AGSessionSnapshot = {
					sdkVersion: "1.9.1",
					header: sessionManager.getHeader() ?? ({} as SessionHeader),
					entries: sessionManager.getEntries(),
					leafId: sessionManager.getLeafId(),
				};
				await app.db
					.update(agentSessions)
					.set({ snapshot: curSnapshot })
					.where(eq(agentSessions.id, sessionId));
				// 清理资源
				unsubscribe();
				chatSession.dispose();
			}
		},
	);
}
