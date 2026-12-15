import type { FastifyInstance } from "fastify";
import agentSessionsRepositories from "../repositories/agent-sessions-repositories.js";
import type {
	AGSessionSnapshot,
	AgentSessionRow,
} from "../schemas/agent-sessions-schema.js";

export default async function agentSessionsService(app: FastifyInstance) {
	const sessionRepositories = await agentSessionsRepositories(app);

	/** 确保会话存在 */
	async function ensureSession(
		sessionId: string | null,
	): Promise<AgentSessionRow> {
		if (sessionId === null || sessionId === "") {
			return await sessionRepositories.insert(crypto.randomUUID());
		}

		const existing = await sessionRepositories.findById(sessionId);
		if (existing) {
			return existing;
		}

		return await sessionRepositories.insert(sessionId);
	}

	/** 保存会话快照 */
	async function saveSnapshot(
		sessionId: string,
		snapshot: AGSessionSnapshot,
	): Promise<void> {
		await sessionRepositories.updateSnapshot(sessionId, snapshot);
	}

	/** 查询全部会话 */
	async function listSessions(): Promise<AgentSessionRow[]> {
		return await sessionRepositories.list();
	}

	/** 分页查询会话 */
	async function listSessionsPage(
		page: number,
		size: number,
	): Promise<{
		list: AgentSessionRow[];
		total: number;
		page: number;
		size: number;
	}> {
		const { list, total } = await sessionRepositories.listPage(
			size,
			(page - 1) * size,
		);

		return { list, total, page, size };
	}

	return {
		ensureSession,
		saveSnapshot,
		listSessions,
		listSessionsPage,

		createSession: ensureSession,
	};
}
