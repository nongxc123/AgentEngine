import { drizzle } from "drizzle-orm/node-postgres";
import type { FastifyInstance } from "fastify";
import fastifyPlugin from "fastify-plugin";
import { Pool } from "pg";
import { relations } from "../schemas/table-schema.js";

function connectDb(pool: Pool) {
	return drizzle({ client: pool, relations });
}

async function dbPlugin(app: FastifyInstance) {
	const pool = new Pool({
		host: "localhost",
		port: 5432,
		user: "agentengine",
		password: "agentengine@123",
		database: "agentengine",
	});
	const db = connectDb(pool);

	// 挂载到 fastify
	app.decorate("db", db);
	// fastify 关闭时，同步关闭数据库连接池
	app.addHook("onClose", async () => {
		await pool.end();
	});
}

export type AppDb = ReturnType<typeof connectDb>;

declare module "fastify" {
	interface FastifyInstance {
		db: AppDb;
	}
}

export default fastifyPlugin(dbPlugin, { name: "db" });
