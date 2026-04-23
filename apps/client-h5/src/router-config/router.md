# client-h5 Router Layout 说明

## 目的

`client-h5` 的页面头部、底部菜单栏、特殊 header 和页面壳布局，统一由 router 静态配置驱动，不再由页面自己直接拼装。

当前实现的目标有 4 个：

1. 统一处理移动端 header。
2. 统一处理底部 tabbar 的显示和隐藏。
3. 支持少量特殊页面使用 custom header。
4. 支持顶部背景穿透 header，并在页面下滑约 `40px` 时逐渐过渡成纯白 header。

---

## 核心规则

### 1. 所有页面的 layout 都通过 router `handle.layout` 配置

不要在页面里直接再写一套 `Page`、`MobileNavbar`、独立 tabbar 逻辑。

统一写法：

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "nav.chat",
    left: MobileHeaderActionKey.NONE,
    right: MobileHeaderActionKey.NONE,
  },
  tabBar: {
    mode: MobileTabBarMode.AUTO,
    primaryKey: AppPrimaryRouteKey.CHAT,
  },
})
```

### 2. 一级入口页和次级页的 tabbar 规则

- 一级入口页：`chat`、`agent`、`knowledge`、`my`
- 一级入口页一般使用 `MobileTabBarMode.AUTO + primaryKey`
- 次级页默认使用 `MobileTabBarMode.HIDE`
- 如果未来有次级页也要显示底部菜单，可显式改成 `MobileTabBarMode.SHOW`

### 3. 标准 header 与特殊 header 的规则

- 大部分页面使用 `MobileHeaderMode.DEFAULT`
- 完全不需要 header 的页面使用 `MobileHeaderMode.HIDDEN`
- 需要整块自定义 header 的页面使用 `MobileHeaderMode.CUSTOM`
- `CUSTOM` 页面必须通过 `customKey` 走注册表，不要在 router 里直接塞 JSX

### 4. 透明背景 header 的规则

当页面顶部本身有背景色、渐变、装饰图、图标，希望这些内容能显示在 header 后面时，使用：

```tsx
style: MobileHeaderStyle.OVERLAY
```

`OVERLAY` 的效果：

- header 初始透明
- 页面顶部背景会穿透到 header 后面
- 没有白边
- 页面滚动时 header 会逐渐变白
- 在距离顶部约 `40px` 时，header 基本变成纯白

如果页面不需要背景穿透，使用默认：

```tsx
style: MobileHeaderStyle.SOLID
```

### 5. 使用 `OVERLAY` 的页面必须自己处理顶部内容偏移

因为 overlay header 是叠在页面内容上的，所以页面自己的顶部内容需要给 header 预留空间。

统一使用 layout 提供的 CSS 变量：

```css
var(--mobile-header-offset)
```

例如 agent 页面：

```tsx
pt-[calc(var(--mobile-header-offset,0px)+1rem)]
```

这样可以保证：

- 背景延伸到 header 后面
- 顶部 tabs、标题区、装饰图不会被 header 挡住

---

## 枚举说明

枚举定义在 `src/router-config/layout-config.ts`。

### `MobileHeaderMode`

- `DEFAULT`: 标准三段式 header
- `HIDDEN`: 不显示 header
- `CUSTOM`: 使用自定义 header shell

### `MobileHeaderStyle`

- `SOLID`: 普通 header，背景为实体色
- `OVERLAY`: header 透明叠加在页面顶部背景之上，并在滚动时逐渐变白

### `MobileTabBarMode`

- `AUTO`: 按一级入口页规则自动显示
- `SHOW`: 强制显示
- `HIDE`: 强制隐藏

### `MobileHeaderActionKey`

- `NONE`: 不显示按钮
- `BACK`: 返回按钮
- `HISTORY`: 历史抽屉
- `SEARCH`: 搜索入口
- `SETTINGS`: 设置入口
- `DASHBOARD`: 进入 `/app`

### `MobileHeaderCustomKey`

- `AGENT_SEARCH`: agent 搜索页自定义 header

### `AppPrimaryRouteKey`

- `CHAT`
- `AGENT`
- `KNOWLEDGE`
- `MY`

---

## header 配置说明

`header` 配置结构：

```ts
type MobileHeaderConfig = {
  backFallbackTo?: string
  customKey?: MobileHeaderCustomKey
  left?: MobileHeaderActionKey
  mode: MobileHeaderMode
  right?: MobileHeaderActionKey | MobileHeaderActionKey[]
  style?: MobileHeaderStyle
  title?: string
}
```

字段说明：

- `mode`: header 模式
- `title`: 标题，建议传 i18n key，例如 `agent.title`
- `left`: 左侧按钮
- `right`: 右侧按钮，可单个，也可数组
- `style`: header 风格，默认建议 `SOLID`
- `backFallbackTo`: `BACK` 按钮在无历史记录时的兜底跳转地址
- `customKey`: 当 `mode = CUSTOM` 时指定自定义 header 类型

### 当前标准按钮行为

- `BACK`
  - 优先 `navigate(-1)`
  - 无历史时跳 `backFallbackTo`
- `SEARCH`
  - 跳转 `/app/agent/search`
- `DASHBOARD`
  - 跳转 `/app`
- `HISTORY`
  - 打开历史抽屉
- `SETTINGS`
  - 当前跳转 `/app/my`

---

## tabbar 配置说明

`tabBar` 配置结构：

```ts
type MobileTabBarConfig = {
  mode: MobileTabBarMode
  primaryKey?: AppPrimaryRouteKey
}
```

字段说明：

- `mode`: tabbar 显示规则
- `primaryKey`: 当页面属于一级入口页时配置

### `AUTO` 判定规则

当前 `AUTO` 的判定非常明确：

- 只有配置了 `primaryKey` 的页面，才会在 `AUTO` 下显示 tabbar
- 没有 `primaryKey` 的页面，在 `AUTO` 下不会显示 tabbar

也就是说：

- 一级页用 `AUTO + primaryKey`
- 次级页直接用 `HIDE`
- 特殊次级页如果需要显示 tabbar，改成 `SHOW`

---

## custom header 规则

当前特殊页 `agent/search` 使用：

```tsx
header: {
  mode: MobileHeaderMode.CUSTOM,
  customKey: MobileHeaderCustomKey.AGENT_SEARCH,
}
```

说明：

- 自定义 header 不直接写在 router 配置中
- router 只保存 `customKey`
- layout 层根据 `customKey` 命中注册表，挂载对应 shell

当前注册表中已经有：

- `AGENT_SEARCH` -> agent 搜索页 header shell

---

## 当前页面配置

### `/`

首页配置：

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "home.title",
    left: MobileHeaderActionKey.HISTORY,
    right: MobileHeaderActionKey.DASHBOARD,
  },
  tabBar: {
    mode: MobileTabBarMode.HIDE,
  },
})
```

特点：

- 显示标准 header
- 不显示底部菜单

### `/app/chat`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "nav.chat",
    left: MobileHeaderActionKey.NONE,
    right: MobileHeaderActionKey.NONE,
  },
  tabBar: {
    mode: MobileTabBarMode.AUTO,
    primaryKey: AppPrimaryRouteKey.CHAT,
  },
})
```

特点：

- 标准 header
- 一级页，显示 tabbar

### `/app/agent`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "agent.title",
    left: MobileHeaderActionKey.BACK,
    right: MobileHeaderActionKey.SEARCH,
    backFallbackTo: "/app/chat",
    style: MobileHeaderStyle.OVERLAY,
  },
  tabBar: {
    mode: MobileTabBarMode.AUTO,
    primaryKey: AppPrimaryRouteKey.AGENT,
  },
})
```

特点：

- 透明叠加 header
- 顶部背景和装饰图会穿透到 header 后面
- 下滑约 `40px` 后逐渐变成纯白 header
- 一级页，显示 tabbar

### `/app/agent/all/:scope`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "agent.title",
    left: MobileHeaderActionKey.BACK,
    right: MobileHeaderActionKey.NONE,
    backFallbackTo: "/app/agent",
    style: MobileHeaderStyle.OVERLAY,
  },
  tabBar: {
    mode: MobileTabBarMode.HIDE,
  },
})
```

特点：

- 透明叠加 header
- 次级页，隐藏 tabbar

### `/app/agent/search`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.CUSTOM,
    customKey: MobileHeaderCustomKey.AGENT_SEARCH,
  },
  tabBar: {
    mode: MobileTabBarMode.HIDE,
  },
})
```

特点：

- 使用 custom header
- 次级页，隐藏 tabbar

### `/app/knowledge`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "nav.knowledge",
    left: MobileHeaderActionKey.NONE,
    right: MobileHeaderActionKey.NONE,
  },
  tabBar: {
    mode: MobileTabBarMode.AUTO,
    primaryKey: AppPrimaryRouteKey.KNOWLEDGE,
  },
})
```

### `/app/my`

```tsx
handle: createMobileRouteHandle({
  header: {
    mode: MobileHeaderMode.DEFAULT,
    title: "nav.my",
    left: MobileHeaderActionKey.NONE,
    right: MobileHeaderActionKey.NONE,
  },
  tabBar: {
    mode: MobileTabBarMode.AUTO,
    primaryKey: AppPrimaryRouteKey.MY,
  },
})
```

---

## 新页面接入规则

新增页面时按下面流程处理：

### 场景 1：普通一级页面

规则：

- `header.mode = DEFAULT`
- `tabBar.mode = AUTO`
- 配 `primaryKey`

### 场景 2：普通次级页面

规则：

- `header.mode = DEFAULT`
- `tabBar.mode = HIDE`

### 场景 3：顶部背景需要穿透 header

规则：

- `header.mode = DEFAULT`
- `header.style = OVERLAY`
- 页面顶部内容使用 `var(--mobile-header-offset)` 做偏移

### 场景 4：完全特殊的 header

规则：

- `header.mode = CUSTOM`
- 在 custom shell 注册表中增加 `customKey`
- router 只配置 `customKey`，不直接写 JSX

### 场景 5：不要 header

规则：

- `header.mode = HIDDEN`

---

## 不要这样做

- 不要在页面里再直接写一套 `MobileNavbar`
- 不要在页面里自己渲染 tabbar
- 不要在 router 配置里直接写 ReactNode
- 不要用路径字符串判断是否显示 header/tabbar
- 不要在 overlay 页面里忘记处理顶部偏移

---

## 当前实现对应文件

- router 配置：`src/router.tsx`
- 枚举和 layout 类型：`src/router-config/layout-config.ts`
- 统一页面壳：`src/layout/mobile-page-layout.tsx`
- 标准 header：`src/layout/mobile-header.tsx`
- 底部 tabbar：`src/layout/mobile-tab-bar.tsx`
- route layout 解析：`src/layout/route-page-layout.tsx`
- agent 搜索 custom shell：`src/pages/agent/components/agent-search-shell.tsx`

以上规则如有新增场景，优先扩展 router 配置和 layout 能力，不要回退到页面内各自实现。
