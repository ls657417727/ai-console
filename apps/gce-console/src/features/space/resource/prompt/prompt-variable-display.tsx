import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { useSystemKeyData, type SystemKey } from '@/hooks/use-dict'

type VariableConfigItem = SystemKey & {
  value?: string
  label?: string
}

type PromptVariableDisplayProps = {
  value: string
  className?: string
  emptyText?: string
}

const VARIABLE_CONFIG_KEY = 'prompt_template_variable_config_key'

const normalizeKey = (rawKey: string) => {
  const trimmed = rawKey.trim()
  const match = trimmed.match(/^\s*{{\s*(.*?)\s*}}\s*$/)
  return match ? match[1].trim() : trimmed
}

const isKeyLike = (rawKey: string) => {
  const trimmed = rawKey.trim()
  return /{{.*}}/.test(trimmed) || /^[\w.-]+$/.test(trimmed)
}

const encodeHTMLEntities = (text: string) => {
  const textarea = document.createElement('textarea')
  textarea.textContent = text
  return textarea.innerHTML
}

const buildDisplay = (key: string, label: string) => `${key}(${label})`

const parseToHTML = (input: string, displayMap: Record<string, string>) => {
  const encoded = encodeHTMLEntities(input)
  return encoded
    .replace(/{{\s*([^{}]+?)\s*}}/g, (_match: string, part: string) => {
      const key = part.trim()
      const display = displayMap[key] ?? key
      return `<span class="textarea-badge" data-var-key="${key}">${encodeHTMLEntities(display)}</span>`
    })
    .replace(/\n/g, '<br>')
}

export default function PromptVariableDisplay({
  value,
  className,
  emptyText = '-',
}: PromptVariableDisplayProps) {
  const { data } = useSystemKeyData<VariableConfigItem>(VARIABLE_CONFIG_KEY)

  const variables = useMemo(() => {
    const map = new Map<string, { key: string; display: string }>()
    data.forEach((item) => {
      const candidates = [item.name, item.value, item.id, item.label]
        .map((val) => String(val ?? '').trim())
        .filter(Boolean)
      if (!candidates.length) return

      const keyCandidate = candidates.find((val) => isKeyLike(val)) ?? candidates[0]
      if (!keyCandidate) return

      const key = normalizeKey(keyCandidate)
      if (!key) return

      const labelCandidate =
        candidates.find((val) => val !== keyCandidate && !isKeyLike(val)) ??
        candidates.find((val) => val !== keyCandidate)
      const label = labelCandidate ? labelCandidate.trim() : key
      const display = labelCandidate && label !== key ? buildDisplay(key, label) : key

      if (!map.has(key)) {
        map.set(key, { key, display })
      }
    })
    return Array.from(map.values())
  }, [data])

  const displayMap = useMemo(() => {
    return variables.reduce<Record<string, string>>((acc, item) => {
      acc[item.key] = item.display
      return acc
    }, {})
  }, [variables])

  const normalizedValue = value ?? ''
  if (!normalizedValue.trim()) {
    return <span className={cn(className)}>{emptyText}</span>
  }

  const html = parseToHTML(normalizedValue, displayMap)

  return (
    <div
      className={cn('whitespace-pre-wrap break-words leading-6', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}
