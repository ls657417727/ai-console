# 提示词资源模块 - 开发步骤

## 范围摘要

- 在 `resource/prompt/index.tsx` 实现提示词列表页（卡片 + 搜索 + 创建）。
- 在 `resource/prompt/view-page.tsx` 实现提示词创建/编辑页。
- 增加提示词卡片 + 复制弹窗 + 优化流式对话弹窗。
- 对接 `/atai-agent-platform/api/v1/promptTemplate` 接口。

## 接口参考（来自 `servers`）

- `promptTemplatePageGet({ current, size, name?, type? })` -> 获取模板列表。
- `promptTemplateDetailGet({ id })` -> 获取详情。
- `promptTemplateCreatePost({ name, content, type, description? })` -> 新建。
- `promptTemplateUpdatePost({ id, name, content, description? })` -> 更新。
- `promptTemplateDeletePost({ ids })` -> 批量删除。
- `promptTemplateCopyPost({ id, name })` -> 复制模板。
- `promptTemplateOptimizePost({ demand, existingPrompt?, type?, optimizeType? })` -> 流式优化。

注意：optimize 返回流式响应。请先与后端确认协议（SSE 或分块文本）再敲定解析逻辑。

## Step 1: 资源标签页接入

- 在 `features/space/resource/index.tsx` 中，当 `type=prompt` 时渲染 `<Prompt />`。
- 与插件/数据库页的行为保持一致。

## Step 2: 提示词列表页（卡片）

- 文件：`features/space/resource/prompt/index.tsx`。
- 使用 `useAuth` + `SelectSpacePlaceholder`，与其他资源列表页一致。
- 通过 `useTable` + `promptTemplatePageGet` 获取数据：
  - 将 `current`、`size` 映射到接口参数。
  - 查询条件只保留“模板名称”。
- 创建按钮：跳转到 `/space/resource/prompt`，并带上 `actionType=create`。
- 卡片网格：新建 `prompt-card.tsx`，布局参考 `plugin/card.tsx`。
  - 展示名称、类型标签、更新时间（若有）。
  - 悬浮操作：编辑、复制 Prompt、复制模板、删除。
- 行为说明：
  - 编辑：跳转 `/space/resource/prompt`，带 `actionType=edit` 和 `id`；可选缓存详情以加快打开。
  - 复制 Prompt：获取内容（必要时先拉取详情）后 `copyText` + toast。
  - 复制模板：弹窗输入新名称，调用 `promptTemplateCopyPost`，随后刷新列表。
  - 删除：确认后调用 `promptTemplateDeletePost({ ids: [id] })`，随后刷新列表。
- 使用 `Loading`、`EmptyComp`、`AutoPagination` 保持一致的交互体验。

## Step 3: 提示词卡片组件

- 文件：`features/space/resource/prompt/prompt-card.tsx`（或 `card.tsx`）。
- 样式参考 `features/space/resource/plugin/card.tsx`。
- 暴露编辑/复制/删除等回调。

## Step 4: 创建/编辑页

- 文件：`features/space/resource/prompt/view-page.tsx`。
- 从路由 search 中读取 `actionType` + `id`，判断 `isEditMode`。
- 使用 `react-hook-form` + `zod`（或现有表单模式）。
- 表单字段：
  - 模板名称（必填）。
  - 提示词类型（单选：1 文本、2 图片）。
  - 模板内容（必填，最大 5000 字）。
- 编辑模式：通过 `promptTemplateDetailGet` 拉取详情并回填；缺少 id 时提示并返回列表。
- 提交逻辑：
  - 创建：`promptTemplateCreatePost`。
  - 更新：`promptTemplateUpdatePost`。
  - 成功后：toast + 返回 `/space/resource?type=prompt`。
- 取消：不保存直接返回列表。

## Step 5: 模板内容操作区

- 在内容标题处新增两个按钮：
  - `复制完整 Prompt` -> `copyText(content)`。
  - `优化 Prompt` -> 打开优化弹窗。
- 当内容为空或处于加载状态时禁用。

## Step 6: 优化弹窗（流式对话）

- 使用 `DialogComp`，包含：
  - `自动优化` 按钮。
  - 对话历史区域（用户/助手）。
  - 输入区（textarea + 发送）。
- 请求参数：
  - `demand` 来自输入内容（自动优化时可用默认文案）。
  - `existingPrompt` 使用当前模板内容。
  - `type` 取自表单。
  - `optimizeType` 默认 1（除非后端要求其它值）。
- 流式实现：
  - 使用 `fetch`（避免 axios）调用 `${getApiBaseURL()}/atai-agent-platform/api/v1/promptTemplate/optimize`。
  - 请求头包含 `Content-Type`、`app-id`、token（`appConfig.localStorage.tokenKey`）。
  - 解析流并持续追加到助手消息。
  - 使用 `AbortController` 关闭弹窗或新请求时终止旧请求。
- 保留最终回复以便复制；是否回填到表单需确认产品预期。

## 校验与交互建议

- 模板内容限制最大 5000 字（必要时显示字数统计）。
- 提交/流式进行中禁用相关按钮。
- 复制/创建/更新/删除提供 toast 反馈。

## 快速验证清单

- 提示词 Tab 可打开列表，按名称搜索正常。
- 卡片悬浮操作可用：编辑/复制/复制模板/删除。
- 创建/编辑表单校验并保存成功。
- 优化弹窗可进行流式对话并支持取消。
