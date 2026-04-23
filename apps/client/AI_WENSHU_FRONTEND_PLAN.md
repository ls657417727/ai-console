# AI问数前端 UI 扩展说明

## 目标

- 接入位置：`apps/client` 下 `agent_type=2` 的 workflow 聊天页
- 改动边界：仅扩展 UI / 渲染层，不改 websocket、store、消息流转、发送链路
- 技术路线：继续使用现有 `ReactMarkdown + fenced code`，不引入 `gpt-vis`

## 当前实现

### 1. 场景分支

- 通过 `flowInfo.data` 读取 AI问数场景字段
- 当前支持：
  - `dashboard`
  - `excel`
  - `database`
- 其中：
  - `dashboard` 使用左侧仪表盘、右侧聊天的双栏布局
  - `excel`、`database` 保持现有聊天布局，仅增强消息渲染能力

### 2. Markdown 可视化协议

在现有 `MarkdownRender` 基础上新增了以下 fenced code block：

- `vis-dashboard`
- `vis-db-chart`
- `vis-data-table`

并保留原有能力：

- `echarts`
- `mermaid`
- 普通 markdown / code block

### 3. UI 组件

新增的纯展示组件职责如下：

- `AiVisDashboard`
  - 渲染多图仪表盘
  - 支持多行网格布局
- `AiVisChartCard`
  - 渲染单图卡片
  - 支持 `Chart / SQL / Data` 切换
  - 支持本地图表类型切换
- `AiVisTableCard`
  - 渲染表格结果卡片
- `AiDataDashboardPanel`
  - 左侧大屏容器
  - 支持全屏展示

### 4. 图表切换

图表切换仅在前端本地完成，不触发新请求。

支持的默认映射：

- `response_line_chart` -> `line / bar / area`
- `response_bar_chart` -> `bar / line`
- `response_pie_chart` -> `pie / bar`
- `response_scatter_chart` -> `scatter`
- `response_area_chart` -> `area / line`
- `response_heatmap_chart` -> `heatmap`
- `response_table` -> `table`

### 5. 仪表盘左屏

左侧大屏只做展示聚合，不介入聊天逻辑：

- 从现有 workflow 消息中提取最近一条有效的 `vis-dashboard`
- 若没有 `vis-dashboard`，则回退到最近一条 `vis-db-chart`
- 支持全屏展开和退出全屏

## 关键文件

- `src/components/markdown/markdown-render.tsx`
- `src/components/markdown/ai-data-types.ts`
- `src/components/markdown/ai-data-utils.ts`
- `src/components/markdown/ai-data-renderers.tsx`
- `src/components/markdown/gpt-vis-reserved.tsx`
- `src/features/agent-chat/chat/components/AiDataDashboardPanel.tsx`
- `src/features/agent-chat/chat/ChatContainer.tsx`

## 后续联调建议

- 后端在 workflow 详情字段中稳定返回场景标识，例如：`aiDataScene`
- 后端优先通过 fenced code block 返回可视化内容：
  - `vis-dashboard`
  - `vis-db-chart`
  - `vis-data-table`
- 若后端已有 `echarts` fenced code，也可直接复用现有渲染能力

## 说明

- 本次实现没有修改现有 `useFlowChat`、message store、ws parser、发送逻辑
- 原有 markdown、`echarts`、`mermaid` 渲染能力保持不变
- 若后续需要更强协议能力，再考虑是否引入更完整的 AI 可视化消息协议层
- 当前已预留 `gpt-vis` 桥接点，但默认不生效，不影响现有渲染逻辑
