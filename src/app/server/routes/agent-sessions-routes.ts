import type { FastifyInstance } from "fastify";
import {
	type AGlistQuery,
	AGlistQuerySchema,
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
}
