# FlowChat 迁移兼容方案（分析版）

## 模块作用（结合 workflow-header-migration / create-app-compat-plan）

- FlowChat 是工作流构建页的“运行/调试聊天面板”，负责：
  - 用 WebSocket 启动工作流运行、流式接收消息、渲染不同消息类型（answer/output/guide/input/node_run 等）。
  - 根据后端 input_schema 渲染输入框、表单输入、附件上传，并回传用户输入。
  - 支持消息复制/反馈/来源引用（MessageButtons/SourceEntry）以及语音 ASR/TTS（可选）。
- workflow-header-migration 已把 Header 相关 API 迁到 @/servers，并统一 TabsContext；FlowChat 仍停留在 BISHENG 的 context/控制器路径，需同样迁移到 @/servers 与新 context。
- create-app-compat-plan 已指出 locationContext 缺失与上传兼容问题；FlowChat 同样依赖 appConfig（uploadFileMaxSize、dialogTips、dialogQuickSearch、websocketHost），需要同一兼容层支撑。

## 缺失依赖与替代建议（含必要性）

### 核心必需（不替换无法编译/运行）

- `@/contexts/locationContext`
  - 作用：提供 appConfig（uploadFileMaxSize/dialogTips/dialogQuickSearch/websocketHost）。
  - 必要性：ChatFiles/ChatInput/ChatTest/MessageUser 均依赖。
  - 替代：
    新增 locationContext 兼容层，来源为 `config/app.ts` 默认值 + 可选配置接口；

- `@/controllers/API` -> `getChatHistory`
  - 作用：历史消息加载与翻页（messageStore.loadHistoryMsg/loadMoreHistoryMsg）。
  - 必要性：当前 FlowChat 未显式调用 loadHistory，但未来需要；缺失会导致编译失败。
  - 替代：使用 `chatHistoryGet`（`@/servers/api/atai-agent-platform/v1`）封装适配：
    - 新参数：`chat_id` + `flow_id` + `id`(lastMsg) + `page_size`。
    - 返回结构需映射为 WorkflowMessage/ChatMessageType（files/liked/message/extra 等字段）。

- `@/controllers/API/flow` -> `uploadChatFile`
  - 作用：聊天附件上传（含进度）。
  - 必要性：ChatFiles 使用。
  - 替代：
    - 用 `fileUploadPost`（`@/servers`）+ `axiosInstance` 自行上传并透出 progress。
    - 注意返回字段：当前 `fileUploadPost` 返回 `data.result`，而 ChatFiles 使用 `response.file_path`，需统一字段。

- `@/components/bs-comp/chatComponent/Separator`
  - 作用：会话分隔消息（chat end）。
  - 必要性：ChatMessages 渲染依赖。
  - 替代：在 FlowChat 内部新增轻量 Separator 组件（或用 @gce/ui 的 Divider）。

- `@/components/bs-comp/FileView` -> `checkSassUrl`
  - 作用：下载/预览前拼接文件路径。
  - 必要性：ChatFile/MessageBsChoose 下载依赖。
  - 替代：用 `getApiBaseURL()` 或 `__APP_ENV__.BASE_URL` 拼接相对路径（保留全路径直通）。

- `@/components/bs-comp/chatComponent/MessageButtons`、`SourceEntry`
  - 作用：复制/点赞/标注/来源入口。
  - 替代：
    - 完整功能：对接 `chatLikedPost` / `chatCommentPost` / `chatCopiedPost` 等接口。

- `@/pages/ChatAppPage/components/ResouceModal`、`ThumbsMessage`
  - 作用：来源详情、反馈弹窗。
  - 替代：用 @gce/ui Dialog 自建简化版弹窗；或短期直接移除调用。

- `@/pages/ModelPage/manage/tabs/WorkbenchModel` (`useLinsightConfig`/`ModelSelect`)
  - 作用：判断 ASR/TTS 模型是否可用；FlowNode 还依赖 ModelSelect。
  - 替代：
    - 新增 hook 使用 `llmWorkbenchGet`；
    - 未完成前可返回空配置，禁用语音入口。

- `@/components/voiceFunction/*` (`speechToText`/`audioPlayerStore`/`audioPlayButton`)
  - 作用：语音识别与播报。
  - 替代：短期隐藏按钮；中期基于 `llmWorkbenchAsrPost/llmWorkbenchTtsPost` 实现。

- `@/modals/formModal/chatMessage/codeBlock`、`@/workspace/markdown/Echarts`、`@/workspace/markdown/Mermaid`
  - 作用：Markdown 代码高亮 + Mermaid/Echarts 渲染。
  - 替代：
    - 完整：新增 CodeBlock + Mermaid/Echarts 渲染组件（按需引入库）。

### 资源/细节问题

- `/assets/points.png` 不存在；`/assets/user.png` 路径与现有 `src/assets/imgs/user.png` 不一致。
  - 需迁移到 public 或改为 import 静态资源。
- `ChatFiles.tsx` 有一行裸 `getFileExtension`（语法错误），需移除。
- `MessageBs` 的 props typing `ogo` 拼写异常，需修正为 `logo`。

## 迁移兼容落地顺序（建议）

1. **基础兼容层**：补齐 `locationContext` 或在 `config/app.ts` 补充默认字段（dialogTips/dialogQuickSearch/uploadFileMaxSize/websocketHost）。
2. **API 替换**：
   - `getChatHistory` -> `chatHistoryGet` wrapper；
   - `uploadChatFile` -> `fileUploadPost`（含进度 & 返回字段对齐）。
3. **UI 缺口修补**：
   - 新增 `Separator`/`MessageButtons`/`SourceEntry`/`checkSassUrl` 的轻量实现；
   - ResouceModal/ThumbsMessage 用 Dialog 简化替代。
4. **可选增强**：
   - 语音 ASR/TTS（WorkBench 接口）与 Markdown 扩展（CodeBlock/Mermaid/Echarts）。
5. **集成验证**：
   - 重新启用 Header 中 ChatTest（目前注释），确认 wsUrl 与鉴权一致；
   - 验证：流式消息、表单输入、文件上传、历史消息回加载、错误提示。

## 待确认问题

1. `chatHistoryGet` 返回字段与现有 `handleHistoryMsg` 的映射规则（files/message/liked/source/extra）。
2. 上传接口期望的字段名与返回字段（是否为 `result` 或 `file_path`）。
3. WebSocket 运行工作流的正确路径与鉴权方式（`/api/v1/workflow/chat/:id` 是否仍适用）。
4. 语音 ASR/TTS 对接是否需要额外鉴权或模型配置接口。
