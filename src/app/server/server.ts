import { fastifySSE } from "@fastify/sse";
import Fastify from "fastify";
import db from "./db/db.js";
import agentRoutes from "./routes/agent-routes.js";
import agentSessionsRoutes from "./routes/agent-sessions-routes.js";

const app = Fastify({ logger: true });

// 插件注册
app.register(db);
app.register(fastifySSE);
// 注册路由
app.register(agentSessionsRoutes, { prefix: "/sessions" });
app.register(agentRoutes, { prefix: "/agent" });

app.listen({ port: 3000 }, (err) => {
	if (err) {
		app.log.error(err);
		process.exit(1);
	}
});
