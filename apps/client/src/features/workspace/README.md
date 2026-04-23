# Workspace 模块关键代码说明

本文档用于快速理解 `src/features/workspace` 目录下聊天功能的关键实现与最近修复点。

## 1. 目录职责

- `api.ts`：与后端交互（会话列表、历史消息、流式回答、重命名、删除、上传附件等）。
- `types.ts`：Workspace 相关类型定义。
- `shared.ts`：跨组件同步会话状态（`localStorage` + `CustomEvent`）。
- `hooks/use-workspace-chat.ts`：核心状态与业务逻辑（初始化、发消息、流式更新、会话管理）。
- `components/workspace-chat-view.tsx`：主聊天区 UI（消息区、输入区、附件区、发送控制）。

## 2. 关键流程

### 2.1 初始化

`useWorkspaceChat` 在 `initialize` 中并行加载：

1. 模型列表 `fetchWorkspaceModels`
2. 会话列表 `fetchWorkspaceConversations`

然后按优先级选中会话并加载消息：

- 优先使用 `getWorkspaceActiveConversationId()`（本地存储）
- 其次使用会话列表第一条
- 若无会话则进入“新对话”状态

### 2.2 切换会话与加载消息

- `loadMessages(conversationId)` 负责拉取消息历史。
- 使用 `historyRequestRef` 防抖并发请求，保证仅最后一次请求结果生效，避免快速切换会话导致消息错位。

### 2.3 发送消息（流式）

`handleSend` 的关键步骤：

1. 参数校验（模型是否选择、是否有输入/附件）。
2. 先写入本地用户消息 + 一个 `pending` 的助手消息（乐观更新）。
3. 如有附件先上传，再调用 `streamWorkspaceCompletion`。
4. 在 `onMessageDelta/onReasoningDelta` 中持续更新助手消息内容（流式渲染）。
5. 流结束后回填最终消息信息（`rawId/sender/attachments/pending=false`）。
6. 若是新会话，必要时生成标题并更新会话列表。

## 3. 会话同步机制（跨区域）

通过 `shared.ts` 的 `setWorkspaceActiveConversationId`：

- 写入 `localStorage` 当前会话 ID。
- 按需广播 `WORKSPACE_CONVERSATION_EVENT`，侧边栏与主聊天区都监听该事件并同步 UI。

## 4. 最近两个关键修复

### 4.1 AI 回答后不再每次刷新历史列表

位置：`hooks/use-workspace-chat.ts`（`handleSend` 末尾）

新增判定：

- `shouldRefreshHistoryList = !originConversationId && !streamResult.aborted`

含义：

- 仅在“首次对话创建新会话且未中止”时刷新历史列表；
- 已有会话继续聊天时不再触发刷新，避免不必要的请求和列表闪动。

### 4.2 左侧历史列表选中项自动滚动到可视区

位置：`src/components/layout/workspace-history-list.tsx`

实现方式：

- 使用 `itemRefs` 保存每条历史按钮 DOM。
- 当 `activeConversationId` 变化时执行 `scrollIntoView({ block: 'nearest' })`。
- 解决历史项较多时，选中项在可滚动区域外不可见的问题。

## 5. 维护建议

- 若要调整左侧历史数量，上调 `workspace-history-list.tsx` 中 `HISTORY_MAX_ITEMS`。
- 若出现会话同步异常，优先排查：
  - `shared.ts` 的 `broadcast` 是否按预期传入
  - `WORKSPACE_CONVERSATION_EVENT` 监听是否重复注册
  - `activeConversationId` 与本地存储值是否一致

## 6. 对话模式与联网搜索策略

### 6.1 三种对话模式

- 类型定义：`WorkspaceChatMode = 'daily' | 'complex' | 'multi'`。
- 默认模式：`daily`（日常模式）。
- 模式状态仅保存在页面运行态，不写入本地存储。
- 新建会话时会重置为 `daily`，并恢复默认能力状态（联网搜索开启、知识库关闭）。

### 6.2 模式可用性（第一版）

- 第一版仅开放 `daily`（日常模式）。
- `complex`（复杂任务）与 `multi`（多模型）均为禁用状态，不参与发送策略。
- 鼠标悬停在禁用模式按钮会显示提示：`即将上线`。

### 6.3 输入区样式

- 输入区采用统一卡片样式（浅色背景 + 蓝紫边框 + 圆角 + 阴影），在新对话和会话中都一致。
- 顶部提示文案：`任何想法都可以@AI，陪你一起探索！`。
- 操作区布局为“左侧能力胶囊 + 右侧附件和发送按钮”。

### 6.4 联网搜索与知识库

- 联网搜索按钮文案为“联网搜索”，映射到请求参数 `search_enabled`。
- 知识库映射到 `knowledge_enabled`。
- 联网搜索默认启用，知识库默认关闭。
- 两者保持互斥：
  - 开启联网搜索会关闭知识库；
  - 开启知识库会关闭联网搜索。
