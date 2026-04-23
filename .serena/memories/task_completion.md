# 任务完成前检查
- 代码自查：确保 TypeScript 无警告，重要逻辑覆盖基本异常处理与空值判断。
- 质量验证：优先运行 `pnpm lint`、`pnpm typecheck`；如涉及逻辑/组件改动，补充或运行 `pnpm test`（如有相关测试）。
- 构建验证：前端改动建议跑 `pnpm build:gce-console` 确认无编译错误。
- UI 变更：手动自测关键交互（键盘可达、空态、加载态），留意 i18n 与无障碍属性。
- 提交前：确认未误改他人文件/配置，遵循项目格式化规则（Prettier/Tailwind class 顺序保持）。
