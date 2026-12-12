# 阶段3：MCP 接入与工具调用

## 前置准备与本阶段目标

完成 [阶段2](./阶段2-Skill加载与能力配置.md)，保留可调用模型的 Pi SDK 实验项目。先掌握“Client 连接 → 列工具 → 直接调用 → 关闭”，再让 Pi 决定何时调用；第一步不需要模型凭据。准备 Node.js 22.19+、npm、编辑器、独立实验目录；HTTP 实验需要两个终端。

本文于 2026-12-12 核对官方资料。Pi 当前包名是 `@earendil-works/pi-coding-agent`，仓库为 [earendil-works/pi](https://github.com/earendil-works/pi)。版本线索见 [参考资料核对记录](./参考资料核对记录.md)。以下 Pi 链接是 `main`，**main 功能不保证已发布到 npm**；锁定版本后，应配套阅读该版本的文档与 examples。

Agent Service 管理连接与配置，Pi 决定工具调用，MCP Client 与 MCP Server 通信，Server 执行动作。MCP 不自动提供执行沙箱。stdio 是 Client 启动的子进程；HTTP 是单独监听端口的服务，Client 只连接 URL。这两种启动方式不要混淆。

## 先选官方起点与依赖版本

从 [MCP TypeScript SDK README 的 greet 示例](https://github.com/modelcontextprotocol/typescript-sdk#getting-started) 和 [Build your first client](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/get-started/first-client.md) 开始。当前 SDK main 是 **v2**，分别安装 `@modelcontextprotocol/server` 和 `@modelcontextprotocol/client`；旧版 `@modelcontextprotocol/sdk` 属于 [v1.x 分支](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x)。不要将 v1 安装命令配 v2 导入。

在新的 MCP 实验目录执行 `npm init -y`、`npm pkg set type=module`，然后：

```bash
npm install --save-exact @modelcontextprotocol/server @modelcontextprotocol/client zod
npm install --save-dev --save-exact tsx typescript
```

`--save-exact` 记录本次取得的 npm 版本，保留 lockfile。下面是 v2 的本机 stdio 小实验，只有一个固定文字工具，不依赖天气 API、数据库或模型。

## 最小实验：先直接调用 MCP API

1. 用编辑器创建 `server.ts`，将官方 greet 示例缩成以下内容。stdio 的 stdout 只用于协议，自己的诊断请写 `console.error()`。

```typescript
import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import * as z from "zod/v4";

const server = new McpServer({ name: "greeting-server", version: "1.0.0" });
server.registerTool("greet", {
  description: "Greet someone by name",
  inputSchema: z.object({ name: z.string() }),
}, async ({ name }) => ({
  content: [{ type: "text", text: `Hello, ${name}!` }],
}));
await server.connect(new StdioServerTransport());
```

2. 同目录创建 `client.ts`。这里的 `command` 是一个程序，`args` 是参数数组；在 Windows 若出现 `npx` 启动错误，按 [Node 的 Windows 子进程说明](https://nodejs.org/api/child_process.html#spawning-bat-and-cmd-files-on-windows) 调整启动器，或用 Node 的绝对路径启动已构建的 JS，别把整条命令塞进 `command`。

```typescript
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({ name: "lab-client", version: "1.0.0" });
try {
  await client.connect(new StdioClientTransport({
    command: "npx", args: ["tsx", "server.ts"],
  }));
  console.log(await client.listTools());
  console.log(await client.callTool({ name: "greet", arguments: { name: "新同学" } }));
} finally { await client.close(); }
```

3. **只运行 `npx tsx client.ts`**，不要先在另一个终端手动运行 stdio Server。`connect()` 会启动 `npx tsx server.ts` 子进程，`close()` 负责关闭。单独运行 stdio Server 后“停着不输出”通常只是等待协议输入，不是一个 HTTP 地址。
4. 预期先看到工具列表，包含 `greet` 和 `name` 的输入 schema；随后结果 `content` 中有 `Hello, 新同学!`，脚本正常退出。
5. 故意传 `{}`，观察参数错误；再改为不存在的工具名，观察协议错误。区分返回 `isError: true` 与调用抛异常；服务应保留这种差异。

想看界面可用 [MCP Inspector](https://github.com/modelcontextprotocol/inspector) 代替自己的 Client：在此目录运行 `npx @modelcontextprotocol/inspector npx tsx server.ts`，打开终端显示的地址，连接后查看 Tools 并填写 `name` 调用。Inspector 此时就是启动 stdio Server 的 Client；不必同时运行自己的 Client。

## HTTP Server 与 Client 分别怎样启动

先完成 stdio，再体验官方可运行的 [tools 示例](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/examples/tools/README.md)。它比上面的单文件实验多了仓库内部共享依赖，**不要只下载两个文件到独立目录**。在另一个学习目录克隆官方 SDK，按仓库的 `packageManager` 使用相应 pnpm，运行 `pnpm install`。然后从 SDK 仓库根目录执行：

```bash
# 终端 A：保持运行，启动 HTTP Server
pnpm --filter @mcp-examples/tools server -- --http --port 3000
# 终端 B：连接、断言并退出
pnpm --filter @mcp-examples/tools client -- --http http://127.0.0.1:3000/mcp
```

官方 [examples 启动说明](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/examples/README.md)给出这两条命令；[server.ts](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/examples/tools/server.ts) 底部的 `parseExampleArgs()` 决定传输和端口，`app.all('/mcp', ...)` 决定路径；[client.ts](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/examples/tools/client.ts) 是工具列表、参数和结果断言的入口。成功时 Client 退出码为 0，Server 仍在终端 A 监听；结束后在 A 用 Ctrl+C 停止。`calc` 参数具体是 `{ op: "add", a: 2, b: 3 }`，预期 `structuredContent.result` 为 5；可在 Inspector 的 Streamable HTTP 模式连接上述 `/mcp` 地址直接验证。这里无需复制完整 Host 产品。

## 接入 Pi：先 CLI 验证，再 SDK 接线

先沿用自己的 greet Server，在实验项目创建 `.pi/mcp.json`：

```json
{
  "mcpServers": {
    "greeting": {
      "command": "npx",
      "args": ["tsx", "server.ts"],
      "exposure": "direct"
    }
  }
}
```

在同一目录运行 `pi`，审阅并授予项目信任后用 `/mcp` 查看状态和工具；然后请求“请调用 greeting 的 greet 工具问候新同学”。如之前已经运行 Pi，配置修改后 `/reload`。配置的文件路径、`command`/`args`/`cwd`、HTTP 的 `url` 和 `exposure` 均在 [Pi MCP：Configure servers](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/mcp.md#configure-servers)。如果 CLI 不能读取尚未信任的项目配置，先在交互会话完成信任，再排查连接；`pi mcp list` 可用于连接诊断。

预期工具名类似 `mcp__greeting__greet`，有参数、工具结果，然后模型继续回答。选 `direct` 是为了先看普通工具调用；当前默认 `codemode` 不会把每个 MCP 工具都声明给模型，所以“已连接但普通工具列表没有出现”未必是连接失败。

SDK 从 [14-codemode-mcp.ts](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/examples/sdk/14-codemode-mcp.ts) 开始。已安装 Pi SDK 的项目不需要再为 Pi 内部连接额外安装官方 MCP SDK；上面的 server/client 包是自建实验用。初学接线只保留：

```typescript
// 其余 import、创建与 finally dispose 按官方 14 示例保留
const resourceLoader = new DefaultResourceLoader({
  cwd: process.cwd(), agentDir: getAgentDir(),
  extensionFactories: [createMcpExtension()],
});
await resourceLoader.reload();
const { session } = await createAgentSession({
  resourceLoader, sessionManager: SessionManager.inMemory(),
});
await session.bindExtensions({}); // session_start 才开始后台连接
await session.prompt("请调用 greeting 的 greet 工具问候新同学");
```

这是接线片段，放进阶段1的运行外壳后，用 `npx tsx 你的实验脚本.ts` 启动。订阅必须放在 `prompt()` 前。SDK 不自动加载 CLI 内置 MCP 扩展，`createMcpExtension()` 与 `bindExtensions({})` 都不可省；连接是异步的，刚绑定就打印 active tools 不能作为连接完成证据。若选 `codemode`/`deferred`，再按完整官方示例加入对应 extension factories。不要保留阶段1 `tools: []` 或 `noTools: "all"` 后又期待 MCP 工具能调用。[SDK MCP 说明](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md#codemode-mcp)

## 自己设计与验收

服务先支持一个 Server：创建会话时连接、释放会话时关闭，映射工具开始、参数、结果或错误事件。自行决定同名工具展示、连接失败是否阻止会话、取消传播和大结果保留方式；不急于连接池和自动重试写操作。远程 Server 不由 Client 启动，是否只读也不能只凭服务端 annotation 判断。

验收顺序是直接 MCP API 成功 → Pi 调用成功 → 参数错误、Server 不可用和超时可解释 → 会话关闭后自己启动的 stdio 子进程被回收。凭据不进入普通事件和日志。

## 遇到问题去哪查

- **启动不了**：`ENOENT` 查程序绝对路径、PATH 和 cwd；stdio 解析失败查 stdout 是否混入普通日志。见 [官方 Client 教程](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/get-started/first-client.md) 与 [SDK Troubleshooting](https://github.com/modelcontextprotocol/typescript-sdk/blob/main/docs/troubleshooting.md)。
- **HTTP 连不上**：检查终端 A 是否仍运行、端口、`/mcp` 路径与传输类型；Pi 不支持 legacy SSE，不要填 `/sse`。
- **Pi 没调用**：先 `/mcp` 查看配置来源、连接、工具与 exposure，再核对 SDK factories、`bindExtensions` 和工具配置。见 [Pi 连接诊断](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/mcp.md#diagnose-connection-problems)。
- **接口不匹配**：确认 MCP v1/v2、Pi npm/main 没混用；回到对应版本 README 和导出声明，不按旧教程猜参数。

下一步进入 [阶段4：本地命令执行与任务控制](./阶段4-本地命令执行与任务控制.md)。
