import type { FastifyInstance } from "fastify";
import {
	type AGSendMessageBody,
	AGSendMessageSchema,
} from "../schemas/agent-sessions-schema.js";
import agentService from "../services/agent-service.js";

export default async function agentRoutes(app: FastifyInstance) {
	const service = await agentService(app);

	app.post<{ Body: AGSendMessageBody }>(
		"/send",
		{ schema: { body: AGSendMessageSchema }, sse: "only" },
		async (req, rep) => {
			return rep.sse.send(
				service.sendMessage({
					sessionId: req.body.sessionId ?? null,
					message: req.body.message,
				}),
			);
		},
	);
}
