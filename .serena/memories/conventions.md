# 代码风格与约定

- 语言与框架：React + TypeScript，函数式组件 + Hooks，倾向无 class 组件。
- 样式：Tailwind CSS v4 为主，组件库 @gce/ui 辅助；使用 `cn` 辅助类名组合；保持语义化。
- 状态/数据：TanStack Router 做路由，React Query 负责数据请求缓存；表单使用 react-hook-form + zod 校验。
- 文案/多语言：使用 i18next/react-i18next 管理；注意保持 key 与文案一致。
- 代码质量：ESLint + Prettier（参见 `eslint.config.ts` 和 `.prettierignore`）；TypeScript 类型齐全，避免 `any`。
- 组件：常用 lucide-react 图标、sonner 提示；表单/弹窗遵循无障碍（aria 属性）与键盘可达性；文件处理 util 在 `@/lib`，hooks 位于 `apps/gce-console/src/hooks`。
