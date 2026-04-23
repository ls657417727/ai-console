# 风格与约定
- 前端以 TypeScript + React 函数组件为主。
- 表单校验常用 react-hook-form + zodResolver。
- 弹窗常复用 `src/components/common/dialog.tsx` 的 `DialogComp`。
- 通知统一通过 `useToast().message(...)`。
- 组件样式以 Tailwind className 为主，优先复用现有 UI 组件和项目内模式。