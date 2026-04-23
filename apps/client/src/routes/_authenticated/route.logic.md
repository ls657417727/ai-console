# `_authenticated/route.tsx` 逻辑说明

## 文件职责

该文件定义了 `/_authenticated` 路由段的统一前置守卫（`beforeLoad`）和布局组件（`AuthenticatedLayout`）：

- 在进入受保护路由前执行登录态校验。
- 对已登录用户执行路径权限校验。
- 根据结果放行或重定向。

## 关键依赖

- `createFileRoute`, `redirect`（`@tanstack/react-router`）
  - 创建文件路由，并通过 `throw redirect(...)` 中断导航并跳转。
- `AuthenticatedLayout`
  - 通过校验后渲染的布局组件。
- `getSafeRedirectTarget`
  - 生成安全的登录回跳地址。
- `isAllowedPath`, `normalizePath`
  - 路径标准化与权限匹配。

## `beforeLoad` 执行流程

### 1. 读取鉴权上下文

```ts
const { auth } = context
```

- `auth.isLoading`：鉴权状态是否仍在初始化。
- `auth.isAuthenticated()`：是否已登录。
- `auth.allowedPaths`：当前用户允许访问的路径集合。
- `auth.menuPath`：菜单可访问路径列表。

### 2. 鉴权加载中：直接返回

```ts
if (auth.isLoading) return
```

- 避免在鉴权未完成时提前重定向。

### 3. 未登录：跳转登录页并携带回跳参数

```ts
if (!auth.isAuthenticated()) {
  const redirectUrl = getSafeRedirectTarget(location.href, {
    fallback: '/',
  })
  throw redirect({
    to: '/sign-in',
    search: { redirect: redirectUrl },
  })
}
```

- 未登录用户统一跳转 `/sign-in`。
- 登录后可根据 `redirect` 参数回跳。

### 4. 登录后初始化辅助变量

- `normalizedPath`：当前路径标准化结果。
- `allowedPaths`：允许访问路径（兜底为空数组）。
- `menuPath`：菜单路径。
- `lastSignInRedirect`：从 `sessionStorage` 读取登录过程记录的回跳路径。
- `clearSignInRedirect`：清理 `lastSignInRedirect`，避免旧数据影响后续跳转。

### 5. 访问根路径 `/` 的处理

```ts
if (normalizedPath === '/') {
  const fallback = menuPath[0]
  if (fallback) {
    clearSignInRedirect()
    throw redirect({ to: fallback })
  } else {
    clearSignInRedirect()
    throw redirect({
      to: '/401',
    })
  }
}
```

- 若存在 `menuPath[0]`，跳转到首个可用菜单路径。
- 否则跳转 `/401`。

### 6. 当前路径有权限：放行

```ts
if (isAllowedPath(normalizedPath, allowedPaths)) {
  clearSignInRedirect()
  return
}
```

- 有权限则继续渲染目标页面。

### 7. 登录回跳到无权限页面时的兜底

```ts
const isFromSignInRedirect =
  normalizedSignInRedirect && normalizedSignInRedirect === normalizedPath

if (isFromSignInRedirect && menuPath.length) {
  clearSignInRedirect()
  throw redirect({ to: menuPath[0] })
}
```

- 如果当前页面是登录回跳目标但无权限，改跳到 `menuPath[0]`。

### 8. 其余无权限场景

```ts
clearSignInRedirect()
throw redirect({
  to: '/401',
})
```

- 统一跳转到无权限页。

## 组件渲染

```ts
component: AuthenticatedLayout
```

- 仅在 `beforeLoad` 未触发重定向时渲染布局及子路由。

## 行为摘要

- 鉴权加载中：等待。
- 未登录：跳 `/sign-in?redirect=...`。
- 已登录访问 `/`：跳 `menuPath[0]`，没有则 `/401`。
- 已登录访问有权限路径：放行。
- 已登录访问无权限路径：
  - 若是登录回跳且有菜单路径：跳 `menuPath[0]`。
  - 否则：跳 `/401`。
