# 阶段2：Skill 加载与能力配置

## 前置准备与本阶段目标

完成 [阶段1](./阶段1-对话与会话管理.md)，至少能创建 Pi session、发出一次 `prompt()`、读取回答并 `dispose()`。本阶段先学会创建和触发一个纯文字 Skill，再考虑服务如何为会话选择能力，不接脚本或插件市场。

准备一个独立实验目录、终端和编辑器。当前官方 [Pi 安装说明](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/README.md#getting-started)要求 Node.js **22.19 或更新版本**；先用 `node --version` 和 `npm --version` 检查。还需要阶段1已验证可用的模型凭据；CLI 可运行 `pi` 后用 `/login`，SDK 凭据见 [Providers](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/providers.md)。只验证 Skill 发现时不需要调用模型。

本文于 2026-12-12 核对官方资料。当前包名为 `@earendil-works/pi-coding-agent`，仓库为 [earendil-works/pi](https://github.com/earendil-works/pi)。本文链接指向会变化的 `main`；**main 的接口不保证已经发布到 npm**。开始前查看 [参考资料核对记录](./参考资料核对记录.md)，选定 npm 精确版本或 commit，并阅读同版本文档和示例，不要把旧包名、npm 包与 main 示例混用。

## 需要安装什么，从哪里开始

若阶段1已经装好 SDK 和 TypeScript 运行器，继续使用，不必重复安装。若只是首次体验 CLI，可按官方 npm 路径安装：

```bash
npm install -g --ignore-scripts @earendil-works/pi-coding-agent
pi --version
```

上面取得当前 npm 发布版；希望可复现时给包名追加你选定的 `@精确版本`。若后面要写 SDK 实验，在自己的实验目录执行 `npm init -y` 和 `npm pkg set type=module`（让含顶层 `await` 的实验按 ES module 运行），再安装：

```bash
npm install --save-exact --ignore-scripts @earendil-works/pi-coding-agent
npm install --save-dev --save-exact tsx typescript
```

先读 [Skills：Create a skill](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md#create-a-skill)，SDK 从 [04-skills.ts](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/examples/sdk/04-skills.ts) 开始。该示例演示发现、过滤和追加 Skill；其中 `/virtual/SKILL.md` 是合成元数据示意，不是可直接触发的真实文件。先做下面的真实目录实验，再研究 override。

## 最小实验：自己建目录、写文件、触发 Skill

以下路径都相对你的实验目录，**不要在服务源码目录里试验**。

1. 在终端进入实验目录，执行 `mkdir -p .pi/skills/requirements-note`。
2. 用编辑器创建 `.pi/skills/requirements-note/SKILL.md`，内容如下。目录名与 `name` 保持一致；文件名必须为 `SKILL.md`，开头的 `---` 是元数据边界。

```markdown
---
name: requirements-note
description: 梳理一个产品想法的目标、约束和待确认问题。用户要求分析需求时使用。
---

将用户想法整理成“目标”“约束”“待确认问题”三部分。
信息不足时明确写出待确认项，不自行编造业务规则。
本实验只生成文字，不执行命令或修改文件。
```

3. 在同一个实验目录运行 `pi`。如出现项目信任提示，确认自己刚写的内容后按界面授权加载；项目资源受信任才会进入发现流程。
4. 输入 `/skill:requirements-note 帮我分析一个家庭记账工具`。这是显式触发；冒号后是 frontmatter 的名称，后面的文字是本次用户请求。
5. 预期回答按三部分组织。查看启动诊断和 Skill 命令是否存在；这能确认发现与显式加载，输出结构本身只能作为模型遵循情况的证据。
6. 修改指令后在 CLI 输入 `/reload`，重新触发。然后新建会话，仅输入“帮我分析一个家庭记账工具”，观察模型是否先读取该 Skill；自动选择有不确定性，不保证每次发生。

Skill 是含说明与可选资源的目录，**不自动注册工具**。启动发现通常仅把名称、描述、路径放入系统提示，完整内容在匹配任务时由模型读取；显式 `/skill:name` 会展开内容。自动读取依赖可用的 `read` 工具；阶段1若禁用了所有工具，先用显式命令实验，不要把没有读文件误认为 Skill 格式无效。[官方加载机制](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md#understand-how-skills-load)

## 接到 SDK：先观察发现，再发起请求

在实验目录新建自己的 `skill-lab.ts`，从官方 04 示例保留 loader 的创建、`reload()` 和 `getSkills()`，去掉虚拟 Skill 与过滤逻辑。核心可以缩成：

```typescript
import {
  createAgentSession, DefaultResourceLoader, getAgentDir, SessionManager,
} from "@earendil-works/pi-coding-agent";

const cwd = process.cwd();
const loader = new DefaultResourceLoader({ cwd, agentDir: getAgentDir() });
await loader.reload();
console.log(loader.getSkills());
const { session } = await createAgentSession({
  cwd, resourceLoader: loader, tools: [],
  sessionManager: SessionManager.inMemory(),
});
try {
  await session.prompt("/skill:requirements-note 分析一个家庭记账工具");
  console.log(session.getLastAssistantText());
} finally { session.dispose(); }
```

在该目录执行 `npx tsx skill-lab.ts`。预期先看到 Skill 元数据及 diagnostics，再看到回答；`tools: []` 用于纯文字的显式展开实验，不表示已验证原生自动按需读取。若锁定版本的项目信任或 loader 配置阻止发现，先按该版本 [Configuration](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/configuration.md) 排查，不要直接复制一个虚拟路径绕过文件加载。

这段代码使用标准发现，会读取用户及项目已有配置。接入自己的服务前，再参考 [04-skills.ts](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/examples/sdk/04-skills.ts) 的 `skillsOverride` 和 [12-full-control.ts](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/examples/sdk/12-full-control.ts) 决定资源来源。不要把实验的默认发现当成服务已隔离个人配置。

## 再自己设计什么，如何验收

服务先支持一个本地 Skill 来源和创建会话时的能力选择即可。你需要自行决定：同名冲突如何处理、修改后旧会话何时生效、Skill 要求的工具没开启时如何反馈，以及如何记录本次加载的文件摘要或版本。无需提前统一所有 Skill 标准。

用同一个请求比较未启用、显式启用、自动匹配和两个冲突 Skill 的行为。完成标准是能列出并选择 Skill、看到格式错误诊断、解释完整内容何时进入上下文，而且没有因 Skill 指令就意外开启 Shell。`allowed-tools` 在当前 Pi 中被解析但忽略，不能用它当权限限制。

## 遇到问题去哪查

- **发现不到**：检查工作目录、`SKILL.md` 大小写、frontmatter 的 `name`/`description`，看 `getSkills().diagnostics`；见 [Skills 格式与校验](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md#write-portable-frontmatter)。
- **能列出却没执行**：先显式 `/skill:requirements-note`，再检查自动读取所需工具；看 [加载机制](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md#understand-how-skills-load)。
- **改了没生效或加载意外来源**：CLI `/reload`，SDK 重新加载资源并按所用版本更新或重建会话；查 [资源设置](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/settings.md#resources) 与 [ResourceLoader 源码](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/resource-loader.ts)。
- **导入报错或字段不存在**：核对 npm 安装版本与示例版本，返回 [SDK](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/sdk.md) 的官方示例索引。

下一步进入 [阶段3：MCP 接入与工具调用](./阶段3-MCP接入与工具调用.md)。
