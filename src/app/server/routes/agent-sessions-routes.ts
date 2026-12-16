import type { FastifyInstance } from "fastify";
import {
	type AGlistQuery,
	AGlistQuerySchema,
} from "../schemas/agent-sessions-schema.js";
import { success } from "../schemas/global-schema.js";
import agentSessionsService from "../services/agent-sessions-service.js";

export default async function agentSessionsRoutes(app: FastifyInstance) {
	const sessionService = await agentSessionsService(app);

	app.get<{ Querystring: AGlistQuery }>(
		"/page",
		{ schema: { querystring: AGlistQuerySchema } },
		async (req) => {
			return success(
				await sessionService.listSessionsPage(
					req.query.page ?? 0,
					req.query.size ?? 10,
				),
			);
		},
	);

	app.post("/new", async () => {
		const session = await sessionService.ensureSession(null);

		return success({
			sessionId: session.id,
		});
	});
}
