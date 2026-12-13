import { access, constants } from "node:fs/promises";
import {
	createAgentSession,
	ModelRuntime,
	SessionManager,
} from "@earendil-works/pi-coding-agent";

async function createSession() {
	let localSessionPath =
		"/Users/nongxingcai/My/Code/Complex/TechExplore/AgentEngine/src/app/server_demo/sessions/2026-12-13T05-42-16-955Z_01a26dec-5e7a-7068-86dc-4691124cf77e.jsonl";

	try {
		// 查看文件是否存在
		await access(localSessionPath, constants.F_OK);
	} catch {
		console.log("会话不存在，准备新建");

		const session = await SessionManager.create(
			process.cwd(),
			`${process.cwd()}/src/app/server_demo/sessions`,
		);
		localSessionPath = session.getSessionFile() as string;
		console.log("新建预留路径：", localSessionPath);
	}

	return await SessionManager.open(localSessionPath);
}

async function main() {
	const modelRuntime = await ModelRuntime.create();
	const models = await modelRuntime.getAllAvailable();

	const { session } = await createAgentSession({
		modelRuntime,
		// @ts-expect-error
		model: models[0],
		tools: [],
		sessionManager: await createSession(),
	});

	console.log("Session 文件路径：", session.sessionFile);

	const unsubscribe = session.subscribe((event) => {
		if (
			event.type === "message_update" &&
			event.assistantMessageEvent.type === "text_delta"
		) {
			process.stdout.write(event.assistantMessageEvent.delta);
		}
	});

	try {
		await session.prompt("我要你记住的数字是什么？");
		console.log();
	} finally {
		unsubscribe();
		session.dispose();
	}
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
