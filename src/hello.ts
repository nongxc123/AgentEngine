import {
	createAgentSession,
	ModelRuntime,
	SessionManager,
} from "@earendil-works/pi-coding-agent";

async function main() {
	const modelRuntime = await ModelRuntime.create();
	const models = await modelRuntime.getAllAvailable();

	console.log(
		"可用模型：",
		models.map((m) => `${m.provider}/${m.id}`),
	);

	const { session } = await createAgentSession({
		modelRuntime,
		// @ts-expect-error
		model: models[0],
		tools: [],
		sessionManager: SessionManager.inMemory(),
	});

	const unsubscribe = session.subscribe((event) => {
		if (
			event.type === "message_update" &&
			event.assistantMessageEvent.type === "text_delta"
		) {
			process.stdout.write(event.assistantMessageEvent.delta);
		}
	});

	try {
		await session.prompt("你好，请用一句话介绍自己。");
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
