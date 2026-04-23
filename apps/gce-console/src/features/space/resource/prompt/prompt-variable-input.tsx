import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@gce/ui'
import { Braces } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSystemKeyData, type SystemKey } from '@/hooks/use-dict'

type VariableConfigItem = SystemKey & {
  value?: string
  label?: string
}

type VariableOption = {
  key: string
  label: string
  display: string
}

type PromptVariableInputProps = {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  editorClassName?: string
  onBlur?: () => void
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

const parseToValue = (input: string) => {
  const tempDiv = document.createElement('div')
  tempDiv.innerHTML = input

  const traverseNodes = (node: Node) => {
    let result = tempDiv !== node && node.nodeName === 'DIV' ? '\n' : ''
    node.childNodes.forEach((child) => {
      if (child.nodeName === 'BR') {
        result += '\n'
      } else if (child.nodeType === Node.TEXT_NODE) {
        result += child.textContent ?? ''
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const element = child as HTMLElement
        if (element.tagName === 'SPAN' && element.dataset.varKey) {
          result += `{{${element.dataset.varKey}}}`
        } else {
          result += traverseNodes(child)
        }
      }
    })
    return result
  }

  return traverseNodes(tempDiv)
}

const parseToHTML = (input: string, displayMap: Record<string, string>) => {
  const encoded = encodeHTMLEntities(input)
  return encoded
    .replace(/{{\s*([^{}]+?)\s*}}/g, (_match: string, part: string) => {
      const key = part.trim()
      const display = displayMap[key] ?? key
      return `<span class="textarea-badge" data-var-key="${key}" contentEditable="false">${encodeHTMLEntities(
        display
      )}</span>`
    })
    .replace(/\n/g, '<br>')
}

export default function PromptVariableInput({
  value,
  onChange,
  placeholder,
  disabled = false,
  className,
  editorClassName,
  onBlur,
}: PromptVariableInputProps) {
  const { data, loading } = useSystemKeyData<VariableConfigItem>(VARIABLE_CONFIG_KEY)
  const { t } = useTranslation('space')
  const editorRef = useRef<HTMLDivElement | null>(null)
  const valueRef = useRef(value)
  const selectionRef = useRef<Range | null>(null)
  const composingRef = useRef(false)
  const [isFocused, setIsFocused] = useState(false)
  const placeholderText = useMemo(
    () => (placeholder ?? '').replace(/\\n/g, '\n'),
    [placeholder]
  )
  const showPlaceholder = !value?.trim() && !!placeholderText
  const placeholderInteractive = !isFocused

  const variables = useMemo(() => {
    const map = new Map<string, VariableOption>()
    data.forEach((item) => {
      const candidates = [item.name, item.value, item.id, item.label]
        .map((value) => String(value ?? '').trim())
        .filter(Boolean)
      if (!candidates.length) return

      const keyCandidate = candidates.find((value) => isKeyLike(value)) ?? candidates[0]
      if (!keyCandidate) return

      const key = normalizeKey(keyCandidate)
      if (!key) return

      const labelCandidate =
        candidates.find((value) => value !== keyCandidate && !isKeyLike(value)) ??
        candidates.find((value) => value !== keyCandidate)
      const label = labelCandidate ? labelCandidate.trim() : key
      const display = labelCandidate && label !== key ? buildDisplay(key, label) : key

      if (!map.has(key)) {
        map.set(key, { key, label, display })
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

  const displayKey = useMemo(() => {
    return variables.map((item) => `${item.key}:${item.display}`).join('|')
  }, [variables])

  const displayKeyRef = useRef(displayKey)

  const updateEditorHTML = (nextValue: string) => {
    if (!editorRef.current) return
    editorRef.current.innerHTML = parseToHTML(nextValue, displayMap)
  }

  useEffect(() => {
    if (!editorRef.current) return
    if (composingRef.current) return
    const displayChanged = displayKeyRef.current !== displayKey
    const valueChanged = value !== valueRef.current
    if (!displayChanged && !valueChanged) return
    updateEditorHTML(value || '')
    valueRef.current = value || ''
    displayKeyRef.current = displayKey
  }, [value, displayKey])

  const saveSelection = () => {
    const selection = window.getSelection()
    if (!selection || !selection.rangeCount || !editorRef.current) return
    const range = selection.getRangeAt(0)
    if (!editorRef.current.contains(range.commonAncestorContainer)) return
    selectionRef.current = range
  }

  const setCaret = (node: Node, offset: number) => {
    const selection = window.getSelection()
    if (!selection) return
    const range = document.createRange()
    if (node.nodeType === Node.TEXT_NODE) {
      const textLength = node.textContent?.length ?? 0
      range.setStart(node, Math.min(Math.max(offset, 0), textLength))
    } else {
      const childCount = node.childNodes.length
      range.setStart(node, Math.min(Math.max(offset, 0), childCount))
    }
    range.collapse(true)
    selection.removeAllRanges()
    selection.addRange(range)
    selectionRef.current = range
  }

  const handleFocus = () => {
    setIsFocused(true)
    saveSelection()
  }

  const handleBlur = () => {
    setIsFocused(false)
    onBlur?.()
  }

  const handleInput = () => {
    if (composingRef.current) return
    if (!editorRef.current) return
    const nextValue = parseToValue(editorRef.current.innerHTML)
    const normalized = nextValue.replace(/\u00A0/g, ' ').trim()
    if (!normalized) {
      valueRef.current = ''
      editorRef.current.innerHTML = ''
      setCaret(editorRef.current, 0)
      onChange('')
      return
    }
    valueRef.current = nextValue
    onChange(nextValue)
  }

  const handlePaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
    event.preventDefault()
    const text = event.clipboardData.getData('text')
    document.execCommand('insertText', false, text)
  }

  const handleInsertVariable = (variable: VariableOption) => {
    if (!editorRef.current) return
    editorRef.current.focus()

    const selection = window.getSelection()
    if (!selection) return

    let range = selectionRef.current
    if (!range || !editorRef.current.contains(range.commonAncestorContainer)) {
      range = document.createRange()
      range.selectNodeContents(editorRef.current)
      range.collapse(false)
    }

    selection.removeAllRanges()
    selection.addRange(range)

    const span = document.createElement('span')
    span.className = 'textarea-badge'
    span.dataset.varKey = variable.key
    span.contentEditable = 'false'
    span.textContent = variable.display

    range.deleteContents()
    range.insertNode(span)
    range.setStartAfter(span)
    range.setEndAfter(span)
    selection.removeAllRanges()
    selection.addRange(range)
    selectionRef.current = range

    handleInput()
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Backspace' && event.key !== 'Delete') return
    if (!editorRef.current) return
    const selection = window.getSelection()
    if (!selection || !selection.rangeCount) return
    const range = selection.getRangeAt(0)

    if (!range.collapsed) {
      const fragment = range.cloneContents()
      if (fragment.querySelector?.('span[data-var-key]')) {
        range.deleteContents()
        const selection = window.getSelection()
        if (selection) {
          selection.removeAllRanges()
          selection.addRange(range)
        }
        selectionRef.current = range
        handleInput()
        event.preventDefault()
      }
      return
    }

    let target: ChildNode | null = null
    if (range.startContainer.nodeType === Node.TEXT_NODE) {
      const text = range.startContainer.textContent ?? ''
      if (event.key === 'Backspace' && range.startOffset === 0) {
        target = range.startContainer.previousSibling
      } else if (event.key === 'Delete' && range.startOffset === text.length) {
        target = range.startContainer.nextSibling
      }
    } else if (range.startContainer === editorRef.current) {
      if (event.key === 'Backspace' && range.startOffset > 0) {
        target = editorRef.current.childNodes[range.startOffset - 1]
      } else if (
        event.key === 'Delete' &&
        range.startOffset < editorRef.current.childNodes.length
      ) {
        target = editorRef.current.childNodes[range.startOffset]
      }
    } else if (range.startContainer.nodeType === Node.ELEMENT_NODE) {
      const element = range.startContainer as HTMLElement
      if (event.key === 'Backspace' && range.startOffset > 0) {
        target = element.childNodes[range.startOffset - 1]
      } else if (event.key === 'Delete' && range.startOffset < element.childNodes.length) {
        target = element.childNodes[range.startOffset]
      }
    }

    if (target && target.nodeType === Node.ELEMENT_NODE) {
      const element = target as HTMLElement
      if (element.dataset?.varKey) {
        const parent = element.parentNode
        const index =
          parent && parent.nodeType === Node.ELEMENT_NODE
            ? Array.prototype.indexOf.call(parent.childNodes, element)
            : 0
        element.remove()
        if (parent) {
          setCaret(parent, index)
        }
        handleInput()
        editorRef.current?.focus()
        event.preventDefault()
      }
    }
  }

  return (
    <div
      className={cn(
        'relative w-full rounded-sm border border-[#E8EDF2] bg-background/80 focus-within:outline-none focus-within:ring-1 focus-within:ring-ring dark:border-border',
        disabled && 'opacity-60',
        className
      )}
    >
      <div className="absolute right-2 top-[11px] z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" className='size-4' variant="link" disabled={disabled}>
              <Braces size={4}></Braces>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {loading ? (
              <DropdownMenuItem disabled>{t('prompt.variable.loading')}</DropdownMenuItem>
            ) : variables.length ? (
              variables.map((item) => (
                <DropdownMenuItem
                  key={item.key}
                  onClick={() => handleInsertVariable(item)}
                >
                  {item.display}
                </DropdownMenuItem>
              ))
            ) : (
              <DropdownMenuItem disabled>{t('prompt.variable.empty')}</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {showPlaceholder && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 max-h-full px-4 py-2 text-base md:text-sm leading-6 text-muted-foreground whitespace-pre-wrap break-words ${placeholderInteractive
            ? 'pointer-events-auto overflow-y-auto'
            : 'pointer-events-none overflow-hidden'
            }`}
          onMouseDown={
            placeholderInteractive
              ? (event) => {
                event.preventDefault()
                editorRef.current?.focus()
                if (editorRef.current) {
                  setCaret(editorRef.current, editorRef.current.childNodes.length)
                }
              }
              : undefined
          }
        >
          {placeholderText}
        </div>
      )}
      <div
        ref={editorRef}
        contentEditable={!disabled}
        role="textbox"
        aria-multiline="true"
        style={{ caretColor: '#333' }}
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyDown={handleKeyDown}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onCompositionStart={() => {
          composingRef.current = true
        }}
        onCompositionEnd={() => {
          composingRef.current = false
          handleInput()
        }}
        className={cn(
          'prompt-variable-editor',
          'min-h-[200px] w-full px-4 py-2 text-base md:text-sm whitespace-pre-wrap break-words leading-6',
          'outline-none bg-transparent overflow-y-auto',
          disabled ? 'cursor-not-allowed' : 'cursor-text',
          editorClassName
        )}
      />
    </div>
  )
}
