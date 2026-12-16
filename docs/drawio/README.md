# 绘图资料

本目录用于存放项目的 draw.io 源文件与导出图片。

## 目录约定

- 按业务/主题分组，每个主题一个子目录，例如 `agent-send/`。
- 同一主题的 `.drawio` 源文件与导出的 `.png` 图片放在同一目录。
- 源文件使用 draw.io 多页面组织同一主题下的多张图。

## agent-send

`POST /agent/send` 接口相关绘图：

- `agent-send-diagrams.drawio`：draw.io 源文件，包含 4 页
  1. send 架构图
  2. send 执行流程（时序）
  3. send 处理流程（泳道活动图）
  4. route-service-repository 三层架构
- `agent-send-architecture.png`：第 1 页架构图
- `agent-send-execution-sequence.png`：第 2 页执行流程时序图
- `agent-send-swimlane-activity.png`：第 3 页泳道活动图
- `agent-send-layered-architecture.png`：第 4 页三层架构图

## agent-send-message

`sendMessage()` 与 `agentSessionsService`、`piAgentService`、`event-queue` 的协作，以及 `agent-route` 的 SSE 流式输出：

- `agent-send-message/agent-send-message.drawio`：draw.io 源文件，包含 3 页
  1. 协作架构：组件职责与调用关系
  2. sendMessage 时序：会话恢复/创建、agent 调用、快照保存与队列消费
  3. Route 流式输出：AsyncGenerator 的交给、@fastify/sse 消费与 SSE 帧输出
- `agent-send-message/agent-send-message-architecture.png`：第 1 页协作架构图
- `agent-send-message/agent-send-message-sequence.png`：第 2 页 sendMessage 时序图
- `agent-send-message/agent-send-message-route-streaming.png`：第 3 页 Route 流式输出时序图
