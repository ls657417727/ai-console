import { copyText } from '@/lib/utils';
import { Skeleton, Alert, AlertDescription, Card, CardContent, CardHeader, CardTitle } from '@gce/ui';
import { Check, CircleX, Clipboard, Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from '@tanstack/react-router';
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { API_TYPE } from "./types";
import { useTheme } from '@/context/theme-provider';

type BrowserSkeletonProps = {
  size?: string
}

const BorwserSkeleton = ({ size = '' }: BrowserSkeletonProps) => {
  return <div className="p-4 rounded-sm max-w-lg mx-auto">
    {/* 浏览器窗口的骨架 */}
    <div className="border border-border rounded-sm overflow-hidden">
      {/* 浏览器顶部导航栏骨架 */}
      <div className="p-2 bg-accent flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Skeleton className="h-4 w-4 rounded-full" /> {/* 浏览器左上角圆形图标 */}
          <Skeleton className="h-4 w-4 rounded-full" />
          <Skeleton className="h-4 w-4 rounded-full" />
        </div>
        <Skeleton className="h-4 w-1/2 rounded" /> {/* 浏览器地址栏骨架 */}
        <Skeleton className="h-4 w-4 rounded" /> {/* 浏览器右上角按钮 */}
      </div>

      {/* 聊天窗口的骨架 */}
      {
        size ? <div className="flex items-end justify-end bg-background-main-content p-4">
          <div className="w-[200px] rounded-sm border border-border bg-background-main-content p-4 space-y-4">
            <Skeleton className="h-4 w-3/4 rounded" /> {/* 聊天标题 */}
            <Skeleton className="h-44 w-full rounded" /> {/* 聊天内容区域 */}
            <div className="flex items-center">
              <Skeleton className="h-6 w-full rounded" /> {/* 输入框骨架 */}
              <Skeleton className="h-6 w-16 ml-2 rounded" /> {/* 发送按钮骨架 */}
            </div>
          </div>
          <CircleX className='h-6 w-6 text-foreground' />
        </div>
          : <div className="bg-background-main-content p-4">
            <div className="rounded-sm border border-border bg-background-main-content p-4 space-y-4">
              <Skeleton className="h-6 w-3/4 rounded" /> {/* 聊天标题 */}
              <Skeleton className="h-40 w-full rounded" /> {/* 聊天内容区域 */}
              <div className="flex items-center">
                <Skeleton className="h-8 w-full rounded" /> {/* 输入框骨架 */}
                <Skeleton className="h-8 w-16 ml-2 rounded" /> {/* 发送按钮骨架 */}
              </div>
            </div>
          </div>
      }
    </div>
  </div>
}

type RouteParams = {
  id?: string
}

type NoLoginLinkProps = {
  type: API_TYPE
  noLogin?: boolean
}

const LOGIN_LINK_FLOW_TYPE_MAP: Partial<Record<API_TYPE, number>> = {
  [API_TYPE.FLOW]: 2,
  [API_TYPE.ASSISTANT]: 3,
}

const NO_LOGIN_LINK_FLOW_TYPE_MAP: Record<API_TYPE, number> = {
  [API_TYPE.SKILL]: 1,
  [API_TYPE.FLOW]: 2,
  [API_TYPE.ASSISTANT]: 3,
}

const NoLoginLink = ({ type, noLogin = false }: NoLoginLinkProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { id } = useParams({ strict: false }) as RouteParams
  const chatId = id ?? ''
  const codeTheme = resolvedTheme === 'dark' ? oneDark : oneLight

  const copyToClipboard = (code: string) => {
    setIsCopied(true);
    copyText(code).then(() => {
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    })
  }

  const [embed, setEmbed] = useState(false)
  const url = useMemo(() => {
    const flowType = LOGIN_LINK_FLOW_TYPE_MAP[type]
    const noLoginFlowType = NO_LOGIN_LINK_FLOW_TYPE_MAP[type]
    const loginUrl = flowType
      ? `${location.origin}/recommend/agent/view/${flowType}/${chatId}`
      : `${location.origin}/chat/${type}/auth/${chatId}`
    const noLoginUrl = `${location.origin}/chat/${noLoginFlowType}/${chatId}`
    return noLogin ? noLoginUrl : loginUrl;
  }, [type, noLogin, chatId])

  const embedCode = useMemo(() => {
    if (embed) return `<script
  src="${location.origin}/iframe.js"
  id="chatbot-iframe-script"
  data-bot-src="${url}"
  data-drag="true"
  data-open-icon="${location.origin}/assets/user.png"
  data-close-icon="${location.origin}/logo-small-dark.png"
  defer
></script>
<script>console.log("chat ready")</script>
`

    return `<iframe
  src="${url}"
  style="width: 100%; height: 100%; min-height: 700px"
  frameborder="0"
  allow="fullscreen;clipboard-write">
</iframe>`
  }, [embed, url])

  return (
    <section className='pb-20 max-w-[1600px]'>
      <Alert className='mb-4'>
        <AlertDescription>
          <div className='flex items-center gap-2'>
            <Info className="h-4 w-4" />
            <p>
              {noLogin
                ? t('api.noLoginLinkDescription')
                : t('api.loginLinkDescription')}
            </p>
          </div>
        </AlertDescription>
      </Alert>

      <h3 className="text-lg font-bold mt-8 mb-2">{t('api.publishAsStandalonePage')}</h3>
      <Card className='mb-4'>
        <CardHeader className='pt-2 pb-0'>
          <CardTitle className='flex justify-between items-center'>
            <p>{t('api.copyLinkToBrowser')}</p>
            <div>
              <button
                className="flex items-center gap-1.5 rounded bg-none p-1 text-xs text-text-hint"
                onClick={() => copyToClipboard(url)}
              >
                {isCopied ? <Check size={18} /> : <Clipboard size={15} />}
              </button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'javascript'}
            style={codeTheme}
          >
            {url}
          </SyntaxHighlighter>
        </CardContent>
      </Card>

      <h3 className="text-lg font-bold mt-8 mb-2">{t('api.embedIntoWebsite')}</h3>
      <div className='flex gap-2 mb-4'>
        <Card className={`w-1/2 cursor-pointer border-2 bg-background-main-content ${embed ? 'border-border' : 'border-primary hover:border-primary'}`} onClick={() => setEmbed(false)}>
          <CardHeader className='pt-2 pb-0'>
            <CardTitle>{t('api.styleOne')}</CardTitle>
          </CardHeader>
          <CardContent>
            <BorwserSkeleton />
          </CardContent>
        </Card>
        <Card className={`w-1/2 cursor-pointer border-2 bg-background-main-content ${embed ? 'border-primary hover:border-primary' : 'border-border'}`} onClick={() => setEmbed(true)}>
          <CardHeader className='pt-2 pb-0'>
            <CardTitle>{t('api.styleTwo')}</CardTitle>
          </CardHeader>
          <CardContent>
            <BorwserSkeleton size='small' />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className='pt-2 pb-0'>
          <CardTitle className='flex justify-between items-center'>
            <p>{t('api.embedCodeDescription')}</p>
            <div>
              <button
                className="flex items-center gap-1.5 rounded bg-none p-1 text-xs text-text-hint"
                onClick={() => copyToClipboard(embedCode)}
              >
                {isCopied ? <Check size={18} /> : <Clipboard size={15} />}
              </button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'javascript'}
            style={codeTheme}
          >
            {embedCode}
          </SyntaxHighlighter>
        </CardContent>
      </Card>
    </section>
  );
};

export default NoLoginLink;
