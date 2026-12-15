import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import type {
	AGSessionSnapshot,
	AgentSessionRow,
} from "../schemas/agent-sessions-schema.js";
import { agentSessions } from "../schemas/table-schema.js";

export default async function agentSessionsRepositories(app: FastifyInstance) {
	/** 按会话 ID 查询 */
	async function findById(
		sessionId: string,
	): Promise<AgentSessionRow | undefined> {
		const [session] = await app.db
			.select()
			.from(agentSessions)
			.where(eq(agentSessions.id, sessionId))
			.limit(1);

		return session;
	}

	/** 新建会话 */
	async function insert(sessionId: string): Promise<AgentSessionRow> {
		const [created] = await app.db
			.insert(agentSessions)
			.values({ id: sessionId, snapshot: null })
			.returning();

		if (!created) {
			throw new Error(`Failed to create agent session: ${sessionId}`);
		}

		return created;
	}

	/** 更新会话快照 */
	async function updateSnapshot(
		sessionId: string,
		snapshot: AGSessionSnapshot,
	): Promise<void> {
		await app.db
			.update(agentSessions)
			.set({ snapshot, updatedAt: new Date() })
			.where(eq(agentSessions.id, sessionId));
	}

	/** 查询全部会话 */
	async function list(): Promise<AgentSessionRow[]> {
		return await app.db
			.select()
			.from(agentSessions)
			.orderBy(agentSessions.createdAt);
	}

	/** 分页查询会话 */
	async function listPage(
		limit: number,
		offset: number,
	): Promise<{ list: AgentSessionRow[]; total: number }> {
		const total = await app.db.$count(agentSessions);
		const list = await app.db
			.select()
			.from(agentSessions)
			.orderBy(agentSessions.createdAt)
			.limit(limit)
			.offset(offset);

		return { list, total };
	}

	return {
		findById,
		insert,
		updateSnapshot,
		list,
		listPage,
	};
}
