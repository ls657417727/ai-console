# FlowNode 迁移兼容方案（分析版）

## 模块作用

- FlowNode 是工作流画布的节点渲染器，负责节点卡片 UI、参数表单渲染、节点连接句柄，以及节点运行/日志展示。
- 主要能力：
  - 节点头部信息（名称/描述/图标/折叠）。
  - 参数组与表单项动态渲染（input/form/var/knowledge/model/tool/report 等）。
  - 单节点运行（RunTest）与运行日志查看（RunLog）。
  - 参数校验与变量有效性校验（useEventMaster + isVarInFlow）。
  - 与 Sidebar/工具模板联动（tool 节点与工具参数）。

## 缺失依赖与替代建议（含必要性）

### 核心必需（不替换无法编译/运行）

- `@/components/bs-comp/cardComponent` → `TitleIconBg`
  - 作用：工具列表项图标背景。
  - 替代：改用现有 `features/space/build/flow/cardComponent` 的 `TitleIconBg`。

- `@/components/bs-comp/sheets/ToolsSheet`
  - 作用：工具选择弹层（add_tool 参数）。
  - 必要性：ToolItem 无法选择工具。
  - 替代：
    - 新建简版 ToolsSheet（@gce/ui 的 Sheet/Dialog + 列表）；
    - 数据源复用 `assistantModelToolsPageGet` + `getToolTree`；
    - 选择回调保持 `{ id, name, tool_key }` 结构。
    - 也可复用 `Sidebar` 的 `dropdown` 模式作为内容。

- `@/controllers/API` → `readFileLibDatabase` / `getKnowledgeDetailApi`
  - 作用：知识库列表 + 详情校验（文件库/QA 库）。
  - 替代：
    - 列表：`knowledgeKnowledgeGetKnowledgeGet({ page_num, page_size, name, type, space_id })`；
    - 文件库详情：`knowledgeKnowledgeGetKnowledgeInfoGet({ knowledge_id: ids, space_id })`；
    - QA 库详情：`knowledgeKnowledgeQaDetailGet({ qa_knowledge_id, space_id })`；
    - `space_id` 来源：`useAuth().activeSpace.id`（参考 `selectComponent/knowledge.tsx`）。

- `@/controllers/API/finetune` → `getLlmDefaultModel`
  - 作用：LLM 节点默认模型。
  - 替代：
    - 工作流模型：`configGetWorkflowLlmGet()`（返回 `WorkflowLLMConfig.modelId`）。
    - Assistant 模型：`configGetAssistantLlmGet()` 或 `useModel('assistant')` 取 `default` 标记。

- `@/controllers/API/workflow` → `runWorkflowNodeApi` / `getWorkflowReportTemplate`
  - 作用：单节点运行 / 报告模板读取。
  - 替代：
    - 单节点运行：`workflowRunOncePost({ node_input, node_data })`；
    - 报告模板：`workflowReportFileGet({ version_key })`（返回 `data.url`、`data.versionKey`）。

- `@/controllers/request` → `captureAndAlertRequestErrorHoc`
  - 作用：接口错误统一处理。
  - 替代：`@/servers/request/request` 内已提供同名方法。

- `@/modals/UploadModal/upload` → `uploadFileWithProgress`
  - 作用：VarTextareaUploadItem / ReportWordEdit 上传文件并带进度。
  - 替代：`fileUploadPost` + `onUploadProgress`（参考 `FlowChat/InputFileComponent`）。
  - 注意：统一返回结构（`data.result` → `file_path`/`relative_path`）。

- `@/pages/ModelPage/manage/tabs/WorkbenchModel` → `ModelSelect`
  - 作用：检索重排模型选择。
  - 替代：使用 `components/select/select` 或 `Cascader` 自建 `ModelSelect`，数据来自 `useModel().rerank`。

- `@/pages/Report/components/Word`
  - 作用：报告模板在线编辑（OnlyOffice/Word）。
  - 替代：
    - 完整方案：迁移 Word 组件与配套 iframe 通信逻辑；
    - 兜底方案：改为下载/预览，暂不提供在线编辑。

### 资源/资产缺口

- NodeTabs 使用 `/assets/tabImages/input-demo.jpeg`、`/assets/tabImages/form-demo.jpeg`；当前 public 中不存在。
  - 方案：补齐资源到 `public/assets/tabImages` 或改为 import 静态资源（当前暂不处理）。
- ReportWordEdit 新建模板依赖 `public/empty.docx`；当前缺失。
  - 方案：补齐文件或改为后端返回默认模板（当前暂不处理）。

## 接口兼容性与替代映射

- 单节点运行：`runWorkflowNodeApi` → `workflowRunOncePost`
  - 期望返回：`RunOnceResponse[][]`，字段 `{ key, value, type }`。
  - `node_data` 传 `node.data`。

- 报告模板读取：`getWorkflowReportTemplate(versionKey)` → `workflowReportFileGet({ version_key })`
  - 需映射：`res.data.versionKey` → `version_key`，`res.data.url` → `url`（拼接 `BASE_URL`）。

- 知识库列表与校验：`readFileLibDatabase` / `getKnowledgeDetailApi`
  - 列表接口：`knowledgeKnowledgeGetKnowledgeGet`（含 `type` + `space_id`）。
  - 详情接口：`knowledgeKnowledgeGetKnowledgeInfoGet` / `knowledgeKnowledgeQaDetailGet`。

- 默认模型：`getLlmDefaultModel` → `configGetWorkflowLlmGet` / `configGetAssistantLlmGet`。

- 上传：`uploadFileWithProgress` → `fileUploadPost`（FormData + progress）。
  - `fileUploadPost` 返回 id，需调用 `fileContentGet` 获取链接（无需拼接 `BASE_URL`）。

- 工具列表：`ToolsSheet` → `assistantModelToolsPageGet` + `getToolTree`。

## 建议落地顺序

1. 修正内部组件路径（TitleIconBg）并补齐 ToolsSheet。
2. 建立 API 适配层（单节点运行/知识库/模型默认值/报告模板）。
3. 统一上传实现（fileUploadPost + progress），同步调整返回字段使用点。
4. 补齐 ModelSelect/Word 编辑组件（或提供降级实现）。
5. 补齐资源文件（tabImages / empty.docx），完成联调。

## 已确认（迁移规则）

1. 图片相关资源缺失暂不处理。
2. `workflowRunOncePost` 的 `node_data` 传 `node.data`。
3. `workflowReportFileGet` 返回的 `url` 需要拼接 `BASE_URL`。
4. `fileUploadPost` 返回图片 id；需调用 `fileContentGet` 获取图片链接，链接无需拼接 `BASE_URL`。
5. QA 知识库详情不支持批量接口。
6. 工具列表数据结构按当前接口返回的格式处理。
7. 资源文件 `empty.docx` 暂不处理。

## 待确认问题

- 暂无。
