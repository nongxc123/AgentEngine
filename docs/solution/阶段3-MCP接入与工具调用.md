# 阶段3：MCP 接入与工具调用

## 前提与目标

完成 [阶段2](./阶段2-Skill加载与能力配置.md) 后，本阶段通过 MCP 给模型接入外部能力。先只接一个只读、结果确定的工具，例如查询测试数据，不必接数据库写入或复杂第三方服务。

最终需要在客户端看到工具开始、参数、执行结果或错误，且调用完成后模型能继续生成回答。

## 先理解调用链

Agent Service 管理连接与配置，Pi 决定是否调用工具，MCP Client 与 MCP Server 通信，Server 执行具体操作。MCP 是协议，不负责所有会话管理，也不自动提供执行沙箱。

先掌握初始化、能力协商、工具发现、工具调用和连接关闭。MCP 还包含资源和提示等概念，本阶段聚焦工具即可。一个 Skill 可以指导模型调用 MCP 工具，但两者是不同的能力入口。

## 建议怎么做

1. 先脱离模型，用 MCP 调试工具连接一个 Server，确认列出的工具和直接调用结果。这样可以区分“协议没接通”和“模型没选择调用”。
2. 阅读 Pi SDK 的 MCP 集成示例，先接入一个 Server 和少量工具。
3. 当前官方文档说明：SDK 会话不会默认加载 CLI 的 MCP 内置扩展，需要显式添加 MCP extension，且连接在 `session_start` 发生，需要按示例绑定扩展。具体工厂和生命周期以锁定版本为准。
4. 将 MCP 的配置与会话能力配置关联。第一版可在会话创建时连接、释放会话时关闭；后续有证据再做连接池。
5. 把工具调用事件映射到自己的事件结构，保留原始错误，避免把工具失败统一改成成功的文本结果。

先用 `direct` 暴露方式理解普通工具调用，再研究 `codemode` 和 `deferred`。当前 Pi 默认 MCP exposure 为 `codemode`，工具可能已经发现，却没有作为普通工具逐个声明给模型；排查时要同时看连接、发现、暴露方式和激活状态。参考：[Pi MCP 文档](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/mcp.md)。

本地 stdio Server 容易实验，但它会启动本机进程。远程 Streamable HTTP Server 不需要在本机启动对应服务，却要处理连接和鉴权。不要只因叫作“远程工具”就假定它不会产生外部写入。

## 需要考虑的边界

- 不同 Server 的同名工具如何区分？界面如何显示来源？
- 无法连接时，是拒绝创建会话，还是创建一个缺少该能力的会话？
- 断开、重连后工具列表变化，已有会话怎样处理？
- 取消 Run 时，是否能取消远端调用？远端动作是否已经发生？
- 大结果如何截断、保留原始内容，以及返回给模型？

第一版不需要自动重试所有调用。只读查询可以研究重试；涉及写入的操作需要先判断重复执行的后果。MCP 工具返回文本、图片、结构化内容时，SDK 的支持范围也要按版本验证。

## 怎么验证

先手工调用，再让模型调用，最后模拟 Server 不可用、结果错误和请求超时。使用同一组输入观察客户端事件顺序，确保某次工具失败不会使整个会话永久失效。

完成标准：能识别工具来源；直接调用与模型调用都成功；出错和取消有明确状态；释放会话后不遗留由服务启动的子进程；凭据不出现在客户端事件或普通日志里。

## 资料从哪里读

1. [Pi SDK：MCP 与 Codemode](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md#codemode-mcp)：先确认 SDK 与 CLI 默认配置的区别。
2. [Pi MCP SDK 示例](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/examples/sdk/14-codemode-mcp.ts)：作为研究接线与生命周期的参考，不必连同全部功能照搬。
3. [MCP 官方文档](https://modelcontextprotocol.io/docs/getting-started/intro)：理解 Client、Server、工具和传输。
4. [MCP Inspector](https://github.com/modelcontextprotocol/inspector)：用于不经过模型的连接与调用排查。
5. [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)：需要自建测试 Server 时参考。主版本会变化，示例与依赖必须匹配。

下一步进入 [阶段4：本地命令执行与任务控制](./阶段4-本地命令执行与任务控制.md)。
