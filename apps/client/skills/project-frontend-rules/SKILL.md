---
name: project-frontend-rules
description: 前端页面开发/重构/修复规范。凡是涉及接口调用、国际化、加载态、表单提交、确认弹窗、消息反馈、页面弹窗拆分与模块化目录约束时必须使用此 skill。
---

# Project Frontend Rules

按以下规则实现前端代码，所有规则均为 MUST。

## MUST Rules

1. 接口调用必须统一写法。

```ts
const { error, data } = await Fn()
```

2. 国际化必须优先复用已有 key。
- 先查重已有翻译 key。
- 没有可复用 key 时，新增到 `page.[pageNameCamelCase]`。
- `pageNameCamelCase` 必须使用页面名称驼峰命名。

3. 数据加载必须使用 `Loading` 组件。

```tsx
{loading ? <Loading loading /> : <Content />}
```

4. 表单提交必须使用 `useForm`。

```ts
const form = useForm<FormValues>({
  defaultValues,
  mode: 'onChange',
})
```

5. 确认弹窗和消息反馈必须使用 `useConfirm`、`useToast`。

```ts
const { confirm } = useConfirm()
const { message } = useToast()

confirm({
  desc: t('common.tip'),
  async onOk() {
    const { error } = await submitFn()
    if (!error) {
      message({ variant: 'success', description: t('common.updateSuccess') })
    }
  },
})
```

6. 页面有弹窗时，弹窗必须拆分为单独模块文件，禁止内联在页面文件中实现弹窗业务。

7. 页面弹窗场景中，父组件只允许控制 `open` 状态和“提交成功后的回调函数”。
- 父组件不得承载弹窗内的校验、接口请求、消息提示、确认逻辑。
- 弹窗内部必须自包含表单与业务流程。

8. 页面拆分模块必须放在当前页面目录下的 `components/` 目录。

## 执行顺序

1. 先查重 i18n key，优先复用。
2. 再实现接口、加载态、表单、确认与消息逻辑。
3. 页面弹窗一律拆分到当前页面目录的 `components/`。
4. 实现完成后执行自检，禁止提交不符合规范的代码。

## 提交前检查清单

- 是否所有接口都使用 `const { error, data } = await Fn()`。
- 是否优先复用翻译 key；新增 key 是否放在 `page.[pageNameCamelCase]`。
- 是否所有数据加载都使用了 `Loading`。
- 是否所有表单提交都使用了 `useForm`。
- 是否确认弹窗使用 `useConfirm`。
- 是否消息反馈使用 `useToast`。
- 是否页面弹窗已拆为独立文件。
- 页面弹窗中，父组件是否只控制 `open` 与提交成功回调。
- 弹窗业务（校验、请求、提示）是否完全在弹窗模块内部。
- 是否所有拆分模块位于当前页面目录 `components/`。

## 最小示例

### 接口请求示例

```ts
const getList = async () => {
  const { error, data } = await listGet(params)
  if (!error) setList(data?.content || [])
}
```

### useForm 提交示例

```ts
const form = useForm<FormValues>({ resolver: zodResolver(schema) })
const onSubmit = form.handleSubmit(async (values) => {
  const { error } = await savePost(values)
  if (!error) message({ variant: 'success', description: t('common.saveSuccess') })
})
```

### useConfirm + useToast 示例

```ts
confirm({
  desc: t('common.tip'),
  async onOk() {
    const { error } = await removePost(id)
    if (!error) message({ variant: 'success', description: t('common.deleteSuccess') })
  },
})
```

### 弹窗拆分示例

- 页面文件：`src/features/example/index.tsx`
- 弹窗文件：`src/features/example/components/example-dialog.tsx`

```tsx
// 父组件（只控制 open 和提交成功回调）
<ExampleDialog
  open={dialogOpen}
  setOpen={setDialogOpen}
  onSubmitted={() => reloadList()}
/>
```

```tsx
// 弹窗组件内部（承载 useForm + 接口 + useToast/useConfirm）
const form = useForm<FormValues>()
const { message } = useToast()
```
