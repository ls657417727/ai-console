import { useState } from 'react'
import { Check, Clipboard, Download } from 'lucide-react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism'
import { copyText } from '@/lib/utils'
import { programmingLanguages } from './programming-languages'

type CodeBlockProps = {
  language?: string
  value: string
  wrapLongLines?: boolean
}

// Ported from BISHENG to keep Markdown code blocks consistent across the app.
export function CodeBlock({
  language,
  value,
  wrapLongLines = true,
}: CodeBlockProps) {
  const [isCopied, setIsCopied] = useState(false)

  const copyToClipboard = () => {
    setIsCopied(true)
    copyText(value).finally(() => {
      setTimeout(() => setIsCopied(false), 2000)
    })
  }

  const downloadAsFile = () => {
    const lang = (language ?? '').toLowerCase()
    const fileExtension = programmingLanguages[lang] || '.file'
    const suggestedFileName = `generated-code${fileExtension}`
    const fileName = window.prompt('enter file name', suggestedFileName)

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
    <div className='codeblock max-w-full min-w-0 font-sans text-[16px]'>
      <div className='code-block-modal bg-gray-50'>
        <span className='code-block-modal-span'>{language}</span>

        <div className='flex items-center'>
          <button
            className='code-block-modal-button'
            onClick={copyToClipboard}
            type='button'
          >
            {isCopied ? <Check size={18} /> : <Clipboard size={18} />}
            {isCopied ? 'Copied!' : 'Copy code'}
          </button>
          <button
            className='code-block-modal-button'
            onClick={downloadAsFile}
            type='button'
          >
            <Download size={18} />
          </button>
        </div>
      </div>

      <SyntaxHighlighter
        className={wrapLongLines ? 'max-w-full overflow-x-hidden' : 'max-w-full overflow-x-auto'}
        language={language}
        style={oneDark}
        wrapLongLines={wrapLongLines}
        customStyle={{
          margin: 0,
          maxWidth: '100%',
          overflowX: wrapLongLines ? 'hidden' : 'auto',
          whiteSpace: wrapLongLines ? 'pre-wrap' : 'pre',
          wordBreak: wrapLongLines ? 'break-word' : 'normal',
        }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  )
}

CodeBlock.displayName = 'CodeBlock'
