# atai-frontend 开发指南

快速上手文档，涵盖仓库结构、技术栈、目录说明与常用命令。

## 总览

- 这是个多包项目
- 业务依赖 (react, react-window, axios, zod)：必须装在子项目里。
- 类型声明 (@types/react-window)：建议跟随业务依赖，也装在子项目里。
- 公共工具 (eslint, turbo)：装在根目录。

- 仓库类型：pnpm workspaces monorepo，主要目录 `apps/`（前端应用）、`packages/`（复用包）、`docs/`（VitePress 文档）、`infra/`（页面）、`scripts/`（自动化脚本）。
- 核心技术：React 19、TypeScript、Vite 7、shadcnUI、Tailwind CSS v4、tailwindcss-animate、TanStack Router/Query、ESLint+Prettier、Vitest。
- 包管理：推荐 `pnpm`（根目录有 `pnpm-lock.yaml`）；Bun 也存在但默认流程用 pnpm。

## 子项目 apps

- client-h5 AI门户移动端（shadcn不适用公共包，单独享有）
- gce-console 地心引擎智能体平台

## 脚本命令（package.json）

全局安装bun 和 pnpm

`npm install -g pnpm`
`pnpm install -g bun`

以下命令都在根目录执行

- `bun dev`: 启动所有项目。
- `bun run build`：打包所有项目。
- `bun dev:client-h5`: 单独启动client-h5。
- `bun dev:gce-console`: 单独启动gce-console。
- `bun run build:client-h5`: 单独打包client-h5。
- `bun run build:gce-console`: 单独打包gce-console。

bun命令可用pnpm替代，如`bun dev`可用`pnpm dev`替代
其他项目运行和打包同上

如果运行报错，在根目录执行 `corepack enable` 后再重试

## Monorepo 结构

- `apps/gce-console`：地心引擎智能体平台
- `apps/client-h5`：AI门户移动端
- `packages/ui`：共享 UI 组件（shadcn，入口 `packages/ui/index.ts`，别名 `@gce/ui`）。
- `packages/ws-protocol`：WebSocket 协议模板（Zod + bun-ws-router）。
- `packages/typescript-config`：统一 TS 配置（`base.jsonc`、`react.jsonc`、`node.jsonc`、`cloudflare.jsonc`）。
- 其他：`docs`（VitePress）、`infra`（IaC）、`scripts`（自动化）、`.husky`（Git hooks）、`.vscode`（IDE 推荐）。

## apps/gce-console 关键点

- 路由：TanStack Router 文件式路由，`routeTree.gen.ts` 由插件生成；受保护路由在 `src/routes/_authenticated`。
- UI：Tailwind v4、shadcn 组件（含 RTL 定制）、`sonner` 通知、`recharts` 图表、`lucide-react`/`tabler` 图标。
- 表单/校验：react-hook-form + zod。
- i18n：`react-i18next` + `i18next-browser-languagedetector`，语言包在 `locales/{en,zh}`，配置 `src/i18n/index.ts`。
- API：Axios 封装在 `src/servers/request`；OpenAPI 客户端由 Orval 生成到 `src/servers/api/*`（`orval.config.ts` 指向 swagger 源）。

### 目录速览（apps/gce-console/src）

- `main.tsx`：入口，注册 QueryClient + 主题/字体/方向/Auth Providers，挂载 Router。
- `routeTree.gen.ts`：自动生成的路由树（勿手改）。
- `routes/`：页面路由。`__root.tsx` 提供全局 Toaster 和 devtools；`_authenticated/route.tsx` 做登录守卫和权限预留；`(auth)` 登录/注册；`(errors)` 错误页；`clerk/` 回调。
- `components/`：通用组件（布局、命令面板、导航进度、确认弹窗、数据表格基座、主题/语言切换等）。
- `features/`：页面组件（auth、dashboard、tasks、users、apps、chats、settings、errors 等）。
- `context/`：主题、字体、RTL、搜索、布局、认证 Provider。
- `hooks/`：通用 hooks。
- `i18n/`：多语言初始化。
- `lib/`：工具方法（cookies、错误处理、加密等）。
- `servers/`：请求封装与 Orval 生成的 API 客户端。
- `stores/`：Zustand store（主要是 auth）。
- `styles/`：全局样式与 Tailwind 主题变量。
- `typings/`：类型声明。
- `assets/`：静态资源、`svgs`（`vite-plugin-svg-icons` 会聚合）。

## 从零启动

1. 安装依赖（根目录）：`pnpm install`
2. 启动控制台：`pnpm --filter @gce/console dev`（默认 http://localhost:3001）。
3. 常用检查：`pnpm --filter @gce/console lint`、`pnpm --filter @gce/console format:check`、`pnpm test`（root）。
4. API 生成：更新 swagger 地址后执行 `pnpm --filter @gce/console orval`，生成到 `src/servers/api/*` 并自动 prettier。
5. 路由生成：新增/改动 `src/routes` 后，启动 dev 即会由 TanStack 插件生成 `routeTree.gen.ts`。
6. 组件共享：`pnpm ui:add <component>` 或 `pnpm ui:update` 更新 `packages/ui`，通过 workspace 依赖直接使用。

## packages/ui

- shadcn 组件；入口 `packages/ui/index.ts`；别名 `@gce/ui`。
- 提供脚本：`pnpm ui:add|list|update|essentials`（在根执行）。

## ws-protocol

- TypeScript + Zod + bun-ws-router 模板；定义消息 schema、路由与示例服务器（`packages/ws-protocol`）。
- 可作为自定义 WebSocket 协议的基线。

## 开发建议

- 路由/权限：受保护页面放入 `src/routes/_authenticated`，beforeLoad 中处理登录/权限跳转。
- 状态管理：跨页面共享用 TanStack Query + Zustand，局部 UI 状态用组件内部 state。
- i18n：新增 namespace 后同步 `src/i18n/index.ts` 的 `ns` 列表，并在 `locales/{en,zh}` 下添加对应文件。
- 接口：优先通过 Orval 生成类型安全接口，避免手写请求；公共请求配置放 `src/servers/request`。
- 代码规范：遵循根目录 ESLint/Prettier 规则。
