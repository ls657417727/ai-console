# Workspace 目录代码说明

更新时间：2026-03-05

## 1. 模块目标
`src/features/workspace` 是工作台聊天模块，负责：
- 会话列表与会话切换
- 消息历史加载与流式回复
- 输入区（模型、能力开关、附件、发送/停止）
- 深度思考（think）内容展示

---

## 2. 目录结构与职责

```text
src/features/workspace
├─ api.ts
├─ index.tsx
├─ README.md
├─ shared.ts
├─ types.ts
├─ hooks
│  └─ use-workspace-chat.ts
└─ components
   ├─ workspace-chat-view.tsx
   ├─ SESSION_MEMORY.md
   └─ modules
      ├─ chat-input-panel.tsx
      ├─ chat-mode-switch.tsx
      ├─ message-attachments.tsx
      ├─ message-row.tsx
      ├─ smart-qa-action-button.tsx
      └─ smart-qa-header.tsx
```

### `index.tsx`
- 模块入口。
- 调用 `useWorkspaceChat()`，把状态和行为透传给 `WorkspaceChatView`。

### `types.ts`
- 核心类型定义：
  - `WorkspaceAssistantModel`（含 `default: boolean`）
  - `WorkspaceConversation`
  - `WorkspaceMessage`
  - `WorkspaceAttachmentDraft / Preview`
  - `WorkspaceChatMode = 'daily' | 'complex' | 'multi'`

### `shared.ts`
- 跨区域会话同步：
  - `WORKSPACE_ACTIVE_CONVERSATION_STORAGE_KEY`
  - `WORKSPACE_CONVERSATION_EVENT`
- 封装：
  - `getWorkspaceActiveConversationId()`
  - `setWorkspaceActiveConversationId(...)`

### `api.ts`
- 对后端接口做统一封装：
  - 模型列表、会话列表、消息历史
  - 流式对话发送
  - 会话重命名/删除
  - 文件上传、标题生成

### `hooks/use-workspace-chat.ts`
- 聊天业务核心（状态机 + 行为）：
  - 初始化：拉模型、拉会话、恢复选中会话
  - 加载历史：`loadMessages`
  - 发送消息：`sendMessage`
  - 重试回复：`regenerateMessage`
  - 新建/选择/重命名/删除会话
  - 能力开关：联网搜索、知识库、深度思考
- 关键状态：
  - `messages / conversations / selectedModelId / activeConversationId`
  - `sending / initialLoading / historyLoading / uploadingAttachments`
  - `searchEnabled / knowledgeEnabled / deepThinkingEnabled`

### `components/workspace-chat-view.tsx`
- 页面编排组件：
  - 顶部 `SmartQaHeader`
  - 中部消息列表 `MessageRow`
  - 底部输入区 `ChatInputPanel`
- 包含消息区自动滚动控制（发送后自动到底；用户主动上滚后暂停跟随）。

### `components/modules/*`
- `chat-input-panel.tsx`：输入框、模型选择、附件、发送/停止、能力开关。
- `message-row.tsx`：单条消息渲染（用户/AI 气泡、操作按钮、深度思考块）。
- `message-attachments.tsx`：附件列表与预览。
- `chat-mode-switch.tsx`：聊天模式切换（当前主要开放 daily）。
- `smart-qa-header.tsx`：会话标题与头部动作。
- `smart-qa-action-button.tsx`：头部通用动作按钮。

---

## 3. 发送与流式渲染主流程

1. `sendMessage` 校验输入与模型。
2. 先写入本地用户消息 + 一条 `pending` 的 assistant 消息（乐观更新）。
3. 如有附件，先上传附件。
4. 调 `streamWorkspaceCompletion`：
   - `onMessageDelta` 追加答案文本
   - `onReasoningDelta` 追加思考文本（think）
5. 流结束后回填最终消息字段（`rawId/sender/category/attachments/pending`）。
6. 新会话场景下更新会话列表和标题。

补充：
- 思考文本通过 `category/type === 'think'` 及流式 delta 驱动展示。
- `regenerateMessage` 会传 `overrideParentMessageId`，指向“用户要重试的那条消息”。

---

## 4. 模型与默认值规则
- 初始化时从模型列表中优先选择：
  1. `default === true` 的模型
  2. 否则选第一个模型
- 这部分逻辑在 `use-workspace-chat.ts` 的 `initialize` 内执行。

---

## 5. 维护建议
- 新增能力开关时，优先在 `use-workspace-chat.ts` 增加状态与发送参数，再由 `chat-input-panel.tsx` 接 UI。
- 消息展示问题优先排查：
  - `use-workspace-chat.ts` 的消息拼接与回填
  - `message-row.tsx` 的渲染分支
- 会话同步问题优先排查：
  - `shared.ts` 的事件广播
  - `activeConversationId` 与本地存储是否一致
