# GCE Console 项目完整文档

> **文档版本**: 1.0.0
> **最后更新**: 2026-02-27
> **项目名称**: @gce/gce-console

---

## 目录

- [项目概述](#项目概述)
- [技术栈详解](#技术栈详解)
- [目录结构详解](#目录结构详解)
- [配置文件详解](#配置文件详解)
- [代码规范](#代码规范)
- [开发指南](#开发指南)
- [常用命令](#常用命令)
- [最佳实践](#最佳实践)

---

## 项目概述

GCE Console 是一个基于 React 19 的现代化管理控制台应用，采用最新的前端技术栈构建。

### 基本信息

| 属性 | 值 |
|------|-----|
| 项目名称 | @gce/gce-console |
| 包管理器 | pnpm |
| Node 版本 | 推荐 18+ |
| 构建工具 | Vite 7.1.9 |
| 框架版本 | React 19.2.0 |
| TypeScript | 5.9.3 |

---

## 技术栈详解

### 核心框架

| 技术 | 版本 | 用途 |
|------|------|------|
| React | ^19.2.0 | UI 框架 |
| React DOM | ^19.2.0 | DOM 渲染 |
| TypeScript | ~5.9.3 | 类型系统 |
| Vite | ^7.1.9 | 构建工具 |

### 路由与状态管理

| 技术 | 版本 | 用途 |
|------|------|------|
| @tanstack/react-router | ^1.132.47 | 路由管理 |
| @tanstack/react-query | ^5.90.2 | 数据获取与缓存 |
| zustand | ^5.0.8 | 全局状态管理 |

### UI 组件库

| 技术 | 版本 | 用途 |
|------|------|------|
| @radix-ui/react-* | 各版本 | 无样式组件基础 |
| @gce/ui | workspace:* | 项目内 UI 组件库 |
| lucide-react | ^0.542.0 | 图标库 |
| tailwindcss | ^4.1.14 | CSS 框架 |
| class-variance-authority | ^0.7.1 | 组件变体管理 |
| clsx | ^2.1.1 | 条件类名 |
| tailwind-merge | ^3.3.1 | Tailwind 类名合并 |

### 表单与验证

| 技术 | 版本 | 用途 |
|------|------|------|
| react-hook-form | ^7.65.0 | 表单状态管理 |
| zod | ^4.1.12 | 数据验证 |
| @hookform/resolvers | ^5.2.2 | Zod 集成 |

### 国际化

| 技术 | 版本 | 用途 |
|------|------|------|
| i18next | ^25.6.0 | 国际化核心 |
| react-i18next | ^16.0.0 | React 集成 |
| i18next-browser-languagedetector | ^8.2.0 | 语言检测 |

### 网络请求

| 技术 | 版本 | 用途 |
|------|------|------|
| axios | ^1.12.2 | HTTP 客户端 |
| @tanstack/eslint-plugin-query | ^5.91.0 | React Query 集成 |
| orval | ^7.17.0 | API 类型生成 |

### 其他重要库

| 技术 | 版本 | 用途 |
|------|------|------|
| @tanstack/react-table | ^8.21.3 | 表格组件 |
| recharts | ^3.2.1 | 图表库 |
| react-markdown | ^10.1.0 | Markdown 渲染 |
| vditor | 3.11.1 | 富文本编辑器 |
| date-fns | ^4.1.0 | 日期处理 |
| dayjs | ^1.11.19 | 日期处理 |
| sonner | ^2.0.7 | Toast 通知 |
| @dnd-kit/* | 各版本 | 拖拽功能 |
| @xyflow/react | 12.8.4 | 流程图 |

---

## 目录结构详解

```
gce-console/
│
├── 📁 public/                      # 静态资源目录
│   └── vditor/                    # Vditor 编辑器资源
│
├── 📁 scripts/                     # 构建和脚本文件
│   └── clean-servers.cjs          # 服务器清理脚本
│
├── 📁 locales/                     # 国际化翻译文件
│   ├── 📁 en/                     # 英文翻译
│   │   ├── base.json              # 基础翻译
│   │   ├── flow.json              # 流程翻译
│   │   ├── knowledge.json          # 知识库翻译
│   │   ├── menu.json              # 菜单翻译
│   │   └── space.json            # 空间翻译
│   └── 📁 zh/                     # 中文翻译
│       ├── base.json
│       ├── flow.json
│       ├── knowledge.json
│       ├── menu.json
│       └── space.json
│
├── 📁 src/                        # 源代码目录
│   │
│   ├── 📁 assets/                   # 资源文件
│   │   ├── 📁 api/                # API 相关资源
│   │   ├── 📁 brand-icons/         # 品牌图标
│   │   ├── 📁 custom/             # 自定义资源
│   │   ├── 📁 imgs/               # 图片资源
│   │   ├── 📁 knowledge/          # 知识库资源
│   │   ├── 📁 logo/               # Logo 文件
│   │   ├── 📁 recommend/          # 推荐资源
│   │   └── 📁 svgs/               # SVG 图标
│   │
│   ├── 📁 components/               # 公共组件库
│   │   ├── 📁 apiComponent/         # API 组件
│   │   ├── 📁 breadcrumb/          # 面包屑导航组件
│   │   │   ├── index.tsx
│   │   │   └── index.scss
│   │   ├── 📁 bs-icons/            # Bootstrap 图标
│   │   ├── 📁 common/              # 通用组件
│   │   │   └── navigation-progress.tsx
│   │   ├── 📁 data-table/          # 数据表格组件
│   │   │   ├── bulk-actions.tsx
│   │   │   ├── column-header.tsx
│   │   │   ├── faceted-filter.tsx
│   │   │   ├── pagination.tsx
│   │   │   ├── required-label.tsx
│   │   │   ├── toolbar.tsx
│   │   │   ├── view-options.tsx
│   │   │   └── index.ts
│   │   ├── 📁 date-picker/         # 日期选择器组件
│   │   ├── 📁 drag-tree/           # 拖拽树组件
│   │   ├── 📁 drilling-tree/       # 钻取树组件
│   │   ├── 📁 form/                # 表单组件
│   │   │   ├── Example.tsx
│   │   │   ├── index.scss
│   │   │   ├── index.tsx
│   │   │   └── type.ts
│   │   ├── 📁 layout/              # 布局组件
│   │   ├── 📁 markdown/            # Markdown 组件
│   │   ├── 📁 message/             # 消息组件
│   │   ├── 📁 pagination/          # 分页组件
│   │   ├── 📁 select/              # 选择器组件
│   │   ├── 📁 table/               # 表格组件
│   │   ├── 📁 toast/               # Toast 提示组件
│   │   ├── 📁 tree/                # 树组件
│   │   │   ├── Example.tsx
│   │   │   ├── TreeNode.tsx
│   │   │   ├── index.tsx
│   │   │   ├── types.ts
│   │   │   ├── utils.ts
│   │   │   └── example/
│   │   │       ├── multiExample.tsx
│   │   │       ├── radipExample.tsx
│   │   │       └── loadDataExample.tsx
│   │   └── 📁 upload/              # 上传组件
│   │
│   ├── 📁 config/                    # 配置文件
│   │
│   ├── 📁 context/                   # React Context
│   │   └── auth-provider.tsx        # 认证提供者
│   │
│   ├── 📁 contexts/                  # React Context (备用)
│   │
│   ├── 📁 features/                  # 功能模块 (按业务划分)
│   │   ├── 📁 auth/                  # 认证功能
│   │   │   ├── auth-layout.tsx       # 认证布局
│   │   │   └── 📁 sign-in/         # 登录
│   │   ├── 📁 errors/                # 错误处理
│   │   │   ├── general-error.tsx     # 通用错误
│   │   │   └── not-found-error.tsx  # 404 错误
│   │   ├── 📁 op-manage-center/      # 运营管理中心
│   │   ├── 📁 recommend/             # 推荐功能
│   │   ├── 📁 space/                # 空间管理
│   │   └── 📁 system/               # 系统功能
│   │
│   ├── 📁 hooks/                     # 自定义 Hooks
│   │   ├── index.ts                 # 导出入口
│   │   │   ├── useDebounce()        # 防抖
│   │   ├── use-chat-websocket.ts     # WebSocket 聊天
│   │   ├── use-confirm.tsx          # 确认对话框
│   │   ├── use-dialog-state.tsx      # 对话框状态
│   │   ├── use-dict.ts             # 字典数据
│   │   ├── use-file-preview.ts      # 文件预览
│   │   ├── use-form.tsx            # 表单 Hook
│   │   ├── use-mobile.tsx          # 移动端检测
│   │   ├── use-model.tsx           # 模型 Hook
│   │   ├── use-table-url-state.ts   # 表格 URL 状态
│   │   ├── use-table.ts            # 表格 Hook
│   │   ├── use-toast.tsx           # Toast Hook
│   │   └── use-undoredo.tsx       # 撤销重做
│   │
│   ├── 📁 i18n/                      # 国际化配置
│   │
│   ├── 📁 lib/                       # 工具库
│   │   ├── base-ur.ts              # 基础 URL
│   │   ├── cookies.ts              # Cookie 操作
│   │   ├── file-preview.ts         # 文件预览
│   │   ├── flowCompatible.ts       # 流程兼容
│   │   ├── flowUtils.ts           # 流程工具
│   │   ├── handle-server-error.ts   # 服务器错误处理
│   │   ├── lazy-route-component.tsx # 懒加载路由组件
│   │   ├── loginPwdEncrypt.tsx     # 登录密码加密
│   │   ├── path-match.ts          # 路径匹配
│   │   ├── redirect.ts            # 重定向
│   │   ├── regex.ts              # 正则表达式
│   │   ├── resetUserCache.ts       # 重置用户缓存
│   │   ├── show-submitted-data.tsx # 显示提交数据
│   │   └── utils.ts              # 通用工具函数
│   │       ├── cn()               # 合并类名
│   │       ├── sleep()             # 延迟执行
│   │       ├── getPageNumbers()     # 分页页码
│   │       ├── arrayToTree()       # 数组转树
│   │       ├── isNotEmpty()        # 非空检查
│   │       ├── downloadFile()      # 下载文件
│   │       ├── downloadJson()()    # 下载 JSON
│   │       ├── isValidJSON()       # JSON 验证
│   │       ├── getFileExtension()   # 获取文件扩展名
│   │       ├── truncateString()    # 字符串截断
│   │       ├── getImageUrlById()   # 通过 ID 获取图片 URL
│   │       ├── formatDate()        # 日期格式化
│   │       ├── copyText()         # 复制文本
│   │       └── formatStrTime()    # 格式化相对时间
│   │
│   ├── 📁 routes/                    # 路由配置 (TanStack Router)
│   │   ├── __root.tsx              # 根路由
│   │   ├── 📁 (auth)/              # 认证路由组
│   │   │   └── auth-layout.tsx      # 认证布局
│   │   ├── 📁 (errors)/            # 错误路由组
│   │   ├── 📁 _authenticated/       # 需要认证的路由
│   │   │   ├── route.tsx            # 路由配置
│   │   │   ├── index.tsx            # 首页
│   │   │   ├── 📁 agent-vendor/      # 代理商
│   │   │   ├── 📁 model-vendor/      # 模型供应商
│   │   │   ├── 📁 org-tree/         # 组织树
│   │   │   ├── 📁 recommend/         # 推荐
│   │   │   │   ├── 📁 agent/      # 智能体推荐
│   │   │   │   └── 📁 plugin/     # 插件推荐
│   │   │   ├── 📁 menu/             # 菜单管理
│   │   │   ├── 📁 log/              # 日志
│   │   │   ├── 📁 space/            # 空间
│   │   │   ├── 📁 sys-user/         # 系统用户
│   │   │   ├── 📁 sys-role/         # 系统角色
│   │   │   ├── 📁 sys-inner-user/   # 内部用户
│   │   │   ├── 📁 sys-inner-role/   # 内部角色
│   │   │   ├── 📁 inner-space-role/ # 内部空间角色
│   │   │   ├── 📁 team-space/       # 团队空间
│   │   │   ├── 📁 sys-dict/         # 字典管理
│   │   │   ├── 📁 sys-config/       # 系统配置
│   │   │   ├── 📁 user-tag/         # 用户标签
│   │   │   ├── 📁 tag-type/         # 标签类型
│   │   │   └── 📁 visible-range/     # 可见范围
│   │   └── 📁 test/                # 测试路由
│   │
│   ├── 📁 servers/                   # API 服务器
│   │   ├── 📁 api/                  # API 定义 (Orval 生成)
│   │   │   ├── 📁 atai-agent/      # 智能体 API
│   │   │   │   └── system/         # 系统服务
│   │   │   └── 📁 atai-agent-platform/ # 平台 API
│   │   └── 📁 request/              # 请求封装
│   │       └── request.ts           # Axios 实例配置
│   │
│   ├── 📁 stores/                    # 状态管理 (Zustand)
│   │   └── auth-store.ts            # 认证状态
│   │       ├── useAuthStore()       # 认证 Store
│   │       ├── user                # 用户信息
│   │       ├── accessToken          # 访问令牌
│   │       └── 相关方法
│   │
│   ├── 📁 styles/                    # 样式文件
│   │   ├── index.css                # 全局样式
│   │   ├── theme.css                # 主题样式
│   │   ├── markdown.css             # Markdown 样式
│   │   └── vditor.css              # Vditor 样式
│   │
│   └── 📁 typings/                   # 类型定义
│       ├── global.d.ts              # 全局类型声明
│       ├── common.d.ts              # 通用类型声明
│       └── react-window.d.ts        # React Window 类型
│
├── 📄 .env                          # 环境变量
├── 📄 .env.development              # 开发环境变量
├── 📄 .env.example                 # 环境变量示例
├── 📄 .prettierrc                  # Prettier 配置
├── 📄 .prettierignore               # Prettier 忽略文件
├── 📄 eslint.config.js              # ESLint 配置
├── 📄 tsconfig.json                 # TypeScript 配置
├── 📄 tailwind.config.css           # Tailwind 配置
├── 📄 vite.config.ts               # Vite 配置
├── 📄 orval.config.ts              # Orval 配置 (API 生成)
├── 📄 cz.yaml                      # Commitizen 配置
├── 📄 knip.config.ts               # Knip 配置 (未使用文件检测)
├── 📄 components.json               # Shadcn UI 配置
└── 📄 package.json                 # 项目依赖配置
```

---

## 配置文件详解

### vite.config.ts

Vite 构建配置，包含以下关键配置：

```typescript
{
  // 插件配置
  plugins: [
    tanstackRouter(),        // TanStack Router 插件
    react(),               // React 插件 (SWC)
    tailwindcss(),         // Tailwind CSS v4
    copyVditorAssets(),    // 复制 Vditor 资源
    createSvgIconsPlugin(), // SVG 图标插件
    tsconfigPaths()        // TypeScript 路径映射
  ],

  // 开发服务器配置
  server: {
    host: '0.0.0.0',
    port: 3001,
    proxy: {
      '/atai-agent/system': {
        target: '${VITE_PROXY_TARGET}',
        changeOrigin: true,
        withCredentials: true,
        secure: false,
        ws: true
      },
      '/atai-agent-platform': { /* 同上 */ },
      '/atai': { target: '${VITE_FILE_PROXY_TARGET}' }
    }
  }
}
```

### tailwind.config.css

Tailwind CSS v4 配置，包含：

```css
/* 扫描路径 */
@source "./lib/**/*.{js,ts,jsx,tsx}";
@source "./routes/**/*.{js,ts,jsx,tsx}";
@source "./components/**/*.{js,ts,jsx,tsx}";
@source "../../packages/ui/**/*.{ts,tsx}";

/* 自定义变体 */
@custom-variant dark (&:is(.dark *));

/* 主题变量 */
@theme inline {
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);

  /* 颜色映射 */
  --color-primary: var(--primary);
  --color-success: var(--success);
  --color-warning: var(--warning);
  --color-error: var(--error);
  --color-info: var(--info);

  /* 字体颜色 */
  --color-text-primary: var(--text-primary);
  --color-text-regular: var(--text-regular);
  --color-text-hint: var(--text-hint);
  --color-text-other: var(--text-other);

  /* 背景颜色 */
  --color-layout: var(--layout);
  --color-background-login: var(--background-login);
  --color-background-main: var(--background-main);
  --color-background-main-content: var(--background-main-content);

  /* 边框颜色 */
  --color-b1: var(--b1);
  --color-b2: var(--b2);
  --color-b3: var(--b3);
  --color-b4: var(--b4);
}
```

### orval.config.ts

Orval 配置，用于从 OpenAPI 规范生成 TypeScript 类型和 API 客户端：

```typescript
// 配置的服务列表
serversList = [
  { name: '/atai-agent/system', url: '/atai-agent/system/v3/api-docs' },
  { name: '/atai-agent-platform', url: '/atai-agent-platform/v3/api-docs' }
]

// 生成的输出目录
output: {
  mode: 'tags-split',         // 按标签拆分
  workspace: 'src/servers',  // 工作空间
  target: 'api/service-name',  // 目标目录
  override: {
    mutator: {
      path: 'request/request.ts',
      name: 'requestInstance'
    }
  }
}

// Transformer 函数用于修复后端不规范的 Schema
```

### .prettierrc

Prettier 代码格式化配置：

```json
{
  "arrowParens": "always",        // 箭头函数总是使用括号
  "semi": false,                 // 不使用分号
  "tabWidth": 2,                // 缩进 2 空格
  "printWidth": 80,              // 每行最大 80 字符
  "singleQuote": true,            // 使用单引号
  "jsxSingleQuote": true,         // JSX 使用单引号
  "trailingComma": "es5",       // ES5 风格尾随逗号
  "bracketSpacing": true,         // 对象括号内添加空格
  "endOfLine": "lf",            // LF 换行符

  // 插件
  "plugins": [
    "@trivago/prettier-plugin-sort-imports",
    "prettier-plugin-tailwindcss"
  ],

  // 导入顺序
  "importOrder": [
    "^path$", "^vite$", "^@vitejs/(.*)$",
    "^react$", "^react-dom/client$", "^react/(.*)$",
    "^globals$", "^zod$", "^axios$", "^date-fns$",
    "^react-hook-form$", "^use-intl$",
    "^@radix-ui/(.*)$", "^@hookform/resolvers/zod$",
    "^@tanstack/react-query$",
    "^@tanstack/react-router$",
    "^@tanstack/react-table$",
    "<THIRD_PARTY_MODULES>",
    "^@/assets/(.*)", "^@/api/(.*)$",
    "^@/stores/(.*)$", "^@/lib/(.*)$",
    "^@/utils/(.*)$", "^@/constants/(.*)$",
    "^@/context/(.*)$", "^@/hooks/(.*)$",
    "^@/components/layouts/(.*)$",
    "^@/components/ui/(.*)$",
    "^@/components/errors/(.*)$",
    "^@/components/(.*)$",
    "^@/features/(.*)$", "^[./]"
  ]
}
```

### eslint.config.js

ESLint 代码检查配置：

```javascript
{
  ignores: ['dist', 'src/components/ui'],  // 忽略目录

  extends: [
    js.configs.recommended,
    tseslint.configs.recommended,
    pluginQuery.configs['flat/recommended']
  ],

  rules: {
    // React Hooks 规则
    ...reactHooks.configs.recommended.rules,
    'react-refresh/only-export-components': ['warn', {
      allowConstantExport: true
    }],

    // 允许 console
    'no-console': 'off',

    // 未使用变量规则 (使用下划线前缀忽略)
    '@typescript-eslint/no-unused-vars': [
      'error',
      {
        args: 'all',
        argsIgnorePattern: '^_',
        caughtErrors: 'all',
        caughtErrorsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        varsIgnorePattern: '^_',
        ignoreRestSiblings: true
      }
    ],

    // 类型导入
    '@typescript-eslint/consistent-type-imports': [
      'error',
      {
        prefer: 'type-imports',
        fixStyle: 'inline-type-imports',
        disallowTypeAnnotations: false
      }
    ],

    // 禁止重复导入
    'no-duplicate-imports': 'error',

    // 允许 any 类型
    '@typescript-eslint/no-explicit-any': 'off',

    // 允许注释
    '@typescript-eslint/ban-ts-comment': 'off'
  }
}
```

### tsconfig.json

TypeScript 配置：

```json
{
  "extends": "../../packages/typescript-config/react.jsonc",
  "compilerOptions": {
    "composite": true,
    "noEmit": true,
    "tsBuildInfoFile": "../../.cache/tsconfig/web.tsbuildinfo",
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@gce/ui": ["../../packages/ui"],
      "@gce/ui/*": ["../../packages/ui/*"]
    },
    "verbatimModuleSyntax": true  // 导入类型添加 type 关键字
  },
  "include": [
    "**/*.ts", "**/*.tsx",
    "./global.d.ts",
    "orval.config.ts",
    "src/components/Grid/typests"
  ],
  "references": [
    { "path": "../../packages/ui" }
  ]
}
```

---

## 代码规范

### 文件命名规范

| 类型 | 命名规则 | 示例 |
|------|----------|------|
| 组件文件 | PascalCase.tsx | `TreeNode.tsx` |
| 工具文件 | camelCase.ts | `formatDate.ts` |
| 常量文件 | UPPER_SNAKE_CASE.ts | `API_CONSTANTS.ts` |
| 类型文件 | camelCase.types.ts | `user.types.ts` |
| 样式文件 | camelCase.scss/.css | `index.scss` |
| 测试文件 | *.test.ts/*.spec.ts | `TreeNode.test.ts` |

### 组件命名规范

```tsx
// ✅ 正确
export default function UserProfile() {}
export const UserCard = () => {}

// ❌ 错误
export default function userProfile() {}
export const userCard = () => {}
```

### 导入顺序规范

```typescript
// 1. Node.js 核心模块
import path from 'node:path'

// 2. 第三方库
import { useState } from 'react'
import axios from 'axios'

// 3. 项目内模块 (按字母顺序)
import type { UserProps } from '@/components/user/types'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/stores/auth-store'
```

### 变量命名规范

```typescript
// 常量 - UPPER_SNAKE_CASE
const MAX_RETRY_COUNT = 3
const API_BASE_URL = 'https://api.example.com'

// 变量和函数 - camelCase
const userName = 'John'
const getUserData = () => {}

// 类型和接口 - PascalCase
interface UserProfile {}
type UserStatus = 'active' | 'inactive'

// 私有属性 - 下划线前缀
class User {
  private _internalId: string
}
```

### 组件结构规范

```tsx
// 1. 导入语句
import { useState, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { ComponentProps } from './types'
import { someUtil } from '@/lib/utils'

// 2. 类型定义 (如有)
interface Props {
  title: string
  count?: number
  onChange?: (value: number) => void
}

// 3. 组件定义
export default function Component(props: Props) {
  // 3.1 Hooks
  const { t } = useTranslation()
  const [state, setState] = useState(initial)
  const memoizedValue = useMemo(() => computeValue(state), [state])

  // 3.2 事件处理函数 (使用 useCallback)
  const handleClick = useCallback(() => {
    // 处理逻辑
  }, [dependency])

  const handleChange = useCallback((value: number) => {
    setState(value)
    props.onChange?.(value)
  }, [props.onChange])

  // 3.3 渲染逻辑
  const renderHeader = () => (
    <header>{props.title}</header>
  )

  // 3.4 返回 JSX
  return (
    <div className="container">
      {renderHeader()}
      <button onClick={handleClick}>
        {t('common.button')}
      </button>
    </div>
  )
}
```

### TypeScript 规范

#### 类型导入

```typescript
// ✅ 正确 - 使用 type 关键字
import type { TreeNodeProps, FieldNames } from './types'
import type { User } from '@/types'

// ❌ 错误 - 值导入
import { TreeNodeProps, FieldNames } from './types'
```

#### 避免使用 any

```typescript
// ✅ 正确 - 使用具体类型
interface User {
  id: number
  name: string
}
const user: User = { id: 1, name: 'John' }

// ⚠️ 仅在必要时使用 any，并添加注释
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const responseData: any = await api.getData()
```

#### 未使用变量

```typescript
// ✅ 使用下划线前缀标记未使用的变量
const fetchData = async () => {
  const _unused = await fetchSomething()
  return processData()
}

// ✅ 解构时忽略
const { data, _error } = await fetchApi()
```

### Props 定义规范

```typescript
// 必需属性在前，可选属性在后
interface ComponentProps {
  // 必需属性
  id: string
  name: string
  onSubmit: (value: string) => void

  // 可选属性
  description?: string
  disabled?: boolean
  className?: string
}
```

### 注释规范

```typescript
/**
 * 函数/组件的简短描述
 *
 * 详细描述（可选）
 *
 * @param paramName 参数描述
 * @param {Type} paramName 带类型的参数描述
 * @returns 返回值描述
 * @throws {Error} 可能抛出的错误
 *
 * @example
 * const result = functionName('input')
 */
function exampleFunction(paramName: string): string {
  // 单行注释
  return paramName
}

/*
 * 多行注释
 * 用于复杂的逻辑说明
 */
```

---

## 开发指南

### 添加新路由

1. 在 `src/routes/_authenticated/` 或 `src/routes/(auth)/` 下创建路由文件
2. 创建文件夹和 `index.tsx` 文件

```typescript
// src/routes/_authenticated/new-feature/index.tsx
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/new-feature/')({
  component: NewFeature
})

function NewFeature() {
  return <div>New Feature</div>
}
```

### 添加新组件

1. 在 `src/components/` 下创建组件文件夹
2. 创建 `index.tsx` 和类型文件

```
src/components/
└── my-component/
    ├── index.tsx       # 组件实现
    ├── types.ts        # 类型定义
    └── index.scss      # 样式
```

### 添加新状态 (Zustand)

```typescript
// src/stores/my-store.ts
import { create } from 'zustand'

interface MyState {
  data: string[]
  setData: (data: string[]) => void
  reset: () => void
}

export const useMyStore = create<MyState>((set) => ({
  data: [],
  setData: (data) => set({ data }),
  reset: () => set({ data: [] })
}))
```

### 添加新 Hook

```typescript
// src/hooks/use-my-hook.ts
import { useState, useCallback } from 'react'

export function useMyHook(initialValue: string) {
  const [value, setValue] = useState(initialValue)

  const updateValue = useCallback((newValue: string) => {
    setValue(newValue)
  }, [])

  return { value, updateValue }
}
```

### 使用 API

```typescript
// Orval 生成的 API 直接使用
import { userGetList } from '@/servers/api/atai-agent/system/user/user'

const handleFetchUsers = async () => {
  const { data, error } = await userGetList({
    page: 1,
    pageSize: 10
  })

  if (error) {
    console.error('Failed to fetch users:', error)
    return
  }

  // users.forEach(data) { 处理数据 }
}
```

### 国际化使用

```typescript
import { useTranslation } from 'react-i18next'

function MyComponent() {
  const { t } = useTranslation()

  return (
    <div>
      <h1>{t('common.welcome')}</h1>
      <p>{t('common.description', { name: 'User' })}</p>
    </div>
  )
}

// 使用命名空间
const { t } = useTranslation('menu')
<p>{t('userManagement')}</p>
```

---

## 常用命令

### 开发

```bash
# 启动开发服务器
pnpm dev

# 预览构建结果
pnpm preview
```

### 构建

```bash
# 构建生产版本
pnpm build

# 类型检查
pnpm typecheck
```

### 代码质量

```bash
# 运行 ESLint
pnpm lint

# 代码格式化检查
pnpm format:check

# 代码格式化
pnpm format

# 检测未使用的文件和导出
pnpm knip
```

### API 生成

```bash
# 从 OpenAPI 生成 TypeScript 类型和 API 客户端
pnpm orval
```

---

## 最佳实践

### 性能优化

1. **使用 React.memo** 避免不必要的重新渲染
```tsx
export default memo(function MyComponent(props: Props) {
  // 组件逻辑
})
```

2. **使用 useCallback** 缓存回调函数
```tsx
const handleClick = useCallback(() => {
  // 逻辑
}, [dependency])
```

3. **使用 useMemo** 缓存计算结果
```tsx
const expensiveValue = useMemo(() => {
  return heavyComputation(data)
}, [data])
```

4. **使用代码分割** 懒加载路由组件
```tsx
import { lazyRouteComponent } from '@/lib/lazy-route-component'

export const Route = createFileRoute('/lazy-page')({
  component: lazyRouteComponent(() =>
    import('./lazy-page').then((m) => m.default)
  )
})
```

5. **路由缓存** 路由缓存避免重复刷新
```tsx
import { lazyRouteComponent } from '@/lib/lazy-route-component'

export const Route = createFileRoute('/lazy-page')({
  component: lazyRouteComponent(() =>
    import('./lazy-page').then((m) => m.default)
  ),
  staticData: {
    keepAlive: true // 缓存路由组件
  }
})

// 被缓存的路由有isFocus属性来控制focus页面时的业务逻辑
const AgentSquare:FC<AliveRouteProps> = ({ isFocus }) => {
  useEffect(() => {
    if (isFocus) {
      // 处理focus时的业务逻辑
    }
  }, [isFocus])
}
```

### 错误处理

```typescript
try {
  const result = await someAsyncOperation()
} catch (error) {
  console.error('Operation failed:', error)
  // 显示用户友好的错误消息
  toast.error('操作失败，请重试')
}
```

### 安全性

1. **不暴露敏感信息**
```typescript
// ✅ 错误
console.log('User data:', user)

// ✅ 正确
console.log('User ID:', user.id)
```

2. **输入验证**
```typescript
import { z } from 'zod'

const schema = z.object({
  email: z.string().email(),
  age: z.number().min(0).max(120)
})

const result = schema.safeParse(input)
if (!result.success) {
  // 处理验证错误
}
```

### 可访问性

1. **使用语义化 HTML**
```tsx
// ✅ 正确
<button onClick={handleClick}>点击</button>
<nav aria-label="Main navigation">...</nav>

// ❌ 错误
<div onClick={handleClick}>点击</div>
```

2. **添加 ARIA 属性**
```tsx
<input
  type="text"
  aria-label="用户名"
  aria-required="true"
/>
```

---

## 注意事项

1. **不使用分号** - Prettier 配置为不使用分号
2. **类型安全** - 尽量避免使用 `any`，使用具体类型
3. **代码风格** - 提交前运行 `pnpm` 确保代码格式一致
4. **类型检查** - 提交前运行 `pnpm typecheck` 确保类型正确
5. **国际支持** - 所有用户可见文本需要支持多语言
6. **环境变量** - 敏感信息使用环境变量，不要硬编码

---

## 联系与维护

- **项目维护者**: GCE 团队
- **文档维护**: 2026-02-27
- **技术支持**: 通过项目 Issues 进行反馈
