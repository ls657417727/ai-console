/**
 * MESSAGE_CATEGORY_ENUM: 消息分类常量。
 */
export const MESSAGE_CATEGORY_ENUM = {
  separator: 'separator',
  thinking: 'thinking',
  outputWithChooseMsg: 'output_with_choose_msg',
  outputWithInputMsg: 'output_with_input_msg',
} as const

/**
 * MESSAGE_BUBBLE_CLASS_ENUM: 消息气泡样式常量。
 */
export const MESSAGE_BUBBLE_CLASS_ENUM = {
  user: 'dark:bg-muted relative rounded-lg bg-[#165DFF] p-3 py-2 text-white',
  assistant: 'rounded-lg',
  system: 'inline-flex',
} as const

/**
 * MESSAGE_CHOOSE_CLASS_ENUM: 交互消息样式常量。
 */
export const MESSAGE_CHOOSE_CLASS_ENUM = {
  section: 'mt-3 space-y-2',
  optionButton:
    'flex w-full min-w-56 items-center justify-between rounded-md border border-border bg-background/70 px-3 py-2 text-left text-sm text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-70',
  inputWrapper:
    'rounded-md border border-border bg-background/70 p-2 dark:border-border',
  inputAction: 'mt-2 flex justify-end',
} as const
