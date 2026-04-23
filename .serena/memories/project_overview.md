# 项目概览
- 名称：@gce/frontend（pnpm+turbo 单体仓库），主要前端应用位于 `apps/gce-console`（React 控制台）与 `apps/client-h5`（移动端）。
- 目的：为智能体平台提供管理/控制台与移动端界面，配套内部 UI 组件库 `packages/ui`（@gce/ui）和文档站 `docs`。
- 技术栈：React 19 + TypeScript、Vite、TanStack Router、Tailwind CSS v4、React Query、axios、react-hook-form、zod、i18next、sonner、lucide-react、@dnd-kit、@xyflow/react 等；构建与任务由 pnpm + turbo 驱动。
- 代码结构：
  - `apps/`：`gce-console`（主控制台）、`client-h5`（H5 客户端）。
  - `packages/`：`ui` 组件库等。
  - `docs/`：VitePress 文档；`infra/`：基础设施脚本；`scripts/`：自动化脚本。
- 配置文件：`package.json`（根脚本）、`turbo.json`、`eslint.config.ts`、`tsconfig.json`、`vitest.config.ts`、`pnpm-workspace.yaml`。
