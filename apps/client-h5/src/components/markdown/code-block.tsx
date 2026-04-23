import { Check, Clipboard, Download } from 'lucide-react'
import { useState } from 'react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism'

import { copyText } from '@/lib/utils'
import { programmingLanguages } from './programming-languages'
import SvgIcon from '../common/svg-icon'
import { useTranslation } from 'react-i18next'

type CodeBlockProps = {
  language?: string
  value: string
}

// Ported from BISHENG to keep Markdown code blocks consistent across the app.
export function CodeBlock({ language, value }: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false)
  const { t } = useTranslation()
  const copyToClipboard = () => {
    setIsCopied(true)
    copyText(value).finally(() => {
      setTimeout(() => setIsCopied(false), 2000)
    })
  }

  const downloadAsFile = () => {
    const lang = (language ?? '').toLowerCase()
    const fileExtension = programmingLanguages[lang] || '.file'
    const suggestedFileName = `Code${fileExtension}`
    const fileName = window.prompt(t('common.inputFileName'), suggestedFileName)

    if (!fileName) return

    const blob = new Blob([value], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.download = fileName
    link.href = url
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="codeblock font-sans text-[16px]">
      <div className="code-block-modal bg-muted">
        <span className="code-block-modal-span">{language}</span>

        <div className="flex items-center">
          <button className="code-block-modal-button" onClick={copyToClipboard} type="button">
            {isCopied ? <Check size={18} /> : <SvgIcon name='copy' size={20}></SvgIcon>}
            {isCopied ? "已复制" : '复制'}
          </button>
          <button className="code-block-modal-button" onClick={downloadAsFile} type="button">
            <Download size={16} />
          </button>
        </div>
      </div>

      <SyntaxHighlighter
        className="overflow-auto w-full max-h-[500px]"
        language={language}
        style={oneDark}
        customStyle={{ margin: 0 }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  )
}

CodeBlock.displayName = 'CodeBlock'

