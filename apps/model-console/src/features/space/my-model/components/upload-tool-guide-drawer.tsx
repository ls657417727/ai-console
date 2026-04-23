import { useState } from 'react'
import {
  Button,
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@gce/ui'
import { Check, Clipboard, FileText } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { copyText, cn } from '@/lib/utils'
import { useToast } from '@/hooks/use-toast'

type UploadToolGuideDrawerProps = {
  open: boolean
  setOpen: (open: boolean) => void
}

type GuideInfoItem = {
  label: string
  value: string
  fullRow?: boolean
}

type GuideStep = {
  title: string
  extraText?: string
  code?: string
}

const linuxInfoList: GuideInfoItem[] = [
  { label: '用户名', value: '540253' },
  { label: 's3 access_key', value: '******' },
  { label: 's3 secret_key', value: '******' },
  { label: 's3 host', value: '******' },
  { label: 's3 模型名称', value: 'qwen3-0.6B-testV1.0' },
  { label: '用户根路径', value: '******' },
]

const linuxStepList: GuideStep[] = [
  {
    title: 'Step 1: pip安装s3cmd（推荐2.4.0版本）',
    code: `apt update && apt install -y python3-pip && pip3 install s3cmd && ln -sf /usr/local/bin/s3cmd /usr/bin/s3cmd && s3cmd --version`,
  },
  {
    title: 'Step 2: s3cmd配置兼容S3的存储服务',
    code: `s3cmd --configure --access_key=****** \\
    --secret_key=****** \\
    --host=****** \\
    --host-bucket="******/%(bucket)" \\
    --no-ssl \\
    --no-check-certificate \\
    --dump-config >/root/.s3cfg`,
  },
  {
    title: 'Step 3: 推送模型文件到用户：540253，模型：qwen3-0.6B-testV1.0下',
    code: `s3cmd put userfile.md s3://maas-self-model-hub/*******/******/userfile.md`,
  },
]

const windowsInfoList: GuideInfoItem[] = [
  { label: '操作系统', value: 'Windows' },
  { label: '用户名', value: '540253' },
  { label: 's3 access_key', value: '******' },
  { label: 's3 secret_key', value: '******' },
  { label: 's3 host', value: '******' },
  { label: 's3 模型名称', value: 'qwen3-0.6B-testV1.0' },
  { label: '用户根路径', value: '******' },
  {
    label: '安装 Python（建议3.7+）',
    value:
      '可从 https://www.python.org/downloads/ 下载并安装。安装时勾选“Add Python to PATH”。',
    fullRow: true,
  },
]

const windowsStepList: GuideStep[] = [
  {
    title: 'Step 1: 安装S3cmd',
    extraText: '查看示例文件',
  },
  {
    title: 'Step 2: 创建s3cmd “兼容S3的存储服务” 配置文件',
    code: `$configContent = @"
access_key = ******
secret_key = ******
host_base = ******
host_bucket = ******/%(bucket)
use_https = False
check_ssl_certificate = False
"@; $configContent | Out-File -FilePath ".\\s3.cfg" -Encoding ASCII`,
  },
  {
    title: 'Step 3: 创建函数别名，方便执行s3cmd命令',
    code: `function s3cmd {
  & python "C:\\Users\\******\\AppData\\Local\\Programs\\Python\\Python314\\Scripts\\s3cmd" @args
}`,
  },
  {
    title:
      'Step 4: 使用s3cmd推s3.cfg文件到用户：540253，模型：qwen3-0.6B-testV1.0下',
    code: `s3cmd -c .\\s3.cfg put s3.cfg s3://maas-self-model-hub/*******/******/s3.cfg`,
  },
]

/**
 * 工具上传说明抽屉。
 */
export default function UploadToolGuideDrawer({
  open,
  setOpen,
}: UploadToolGuideDrawerProps) {
  const { t } = useTranslation()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className='flex w-[1100px] max-w-[calc(100vw-48px)] flex-col gap-0 p-0 sm:max-w-[1100px]'>
        <SheetHeader className='border-b px-6 py-5 text-left'>
          <SheetTitle className='text-[18px] font-[600]'>
            {t('page.myModel.uploadTrusteeship.toolDrawer.title')}
          </SheetTitle>
        </SheetHeader>

        <div className='flex-1 overflow-auto px-6 py-5'>
          <Tabs defaultValue='linux'>
            <TabsList className='h-auto gap-8 bg-transparent p-0'>
              <TabsTrigger
                value='linux'
                className='rounded-none bg-transparent! px-0 text-[16px] text-[#5f6873] data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
              >
                {t('page.myModel.uploadTrusteeship.toolDrawer.linuxTab')}
              </TabsTrigger>
              <TabsTrigger
                value='windows'
                className='rounded-none bg-transparent! px-0 text-[16px] text-[#5f6873] data-[state=active]:text-[#165dff] data-[state=active]:shadow-none'
              >
                {t('page.myModel.uploadTrusteeship.toolDrawer.windowsTab')}
              </TabsTrigger>
            </TabsList>

            <TabsContent value='linux' className='mt-6'>
              <GuideContent
                infoList={linuxInfoList}
                stepList={linuxStepList}
              ></GuideContent>
            </TabsContent>

            <TabsContent value='windows' className='mt-6'>
              <GuideContent
                infoList={windowsInfoList}
                stepList={windowsStepList}
              ></GuideContent>
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  )
}

/**
 * 上传说明内容区。
 */
function GuideContent({
  infoList,
  stepList,
}: {
  infoList: GuideInfoItem[]
  stepList: GuideStep[]
}) {
  return (
    <div className='space-y-8'>
      <div className='rounded-[12px] border border-[#dfe7f7] bg-[#f7faff] px-5 py-4'>
        <div className='mb-4 text-[16px] font-[600] text-[#303133]'>
          前置信息
        </div>

        <div className='grid grid-cols-1 gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3'>
          {infoList.map((item) => {
            return (
              <div
                key={`${item.label}-${item.value}`}
                className={cn(
                  'flex min-w-0 items-start gap-2 text-[15px] text-[#303133]',
                  item.fullRow && 'md:col-span-2 xl:col-span-3'
                )}
              >
                <span className='mt-[10px] inline-block h-[6px] w-[6px] shrink-0 rounded-full bg-[#303133]' />
                <div className='min-w-0'>
                  <span className='text-[#303133]'>{item.label}：</span>
                  <span className='break-all text-[#5f6873]'>{item.value}</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div>
        <div className='mb-5 flex items-center gap-2 text-[16px] font-[600] text-[#303133]'>
          <span>托管步骤</span>
          <button
            type='button'
            className='text-primary flex items-center gap-1 text-sm font-[500]'
          >
            <FileText size={14}></FileText>
            <span>查看示例文件</span>
          </button>
        </div>

        <div className='space-y-6'>
          {stepList.map((item, index) => {
            return (
              <div key={`${item.title}-${index}`} className='relative pl-8'>
                {index !== stepList.length - 1 && (
                  <div className='absolute top-6 left-[7px] h-[calc(100%+24px)] w-px bg-[#dbe7ff]' />
                )}

                <div className='absolute top-[8px] left-0 h-[14px] w-[14px] rounded-full bg-[#dbe7ff]' />

                <div className='space-y-4'>
                  <div className='text-[16px] text-[#303133]'>
                    <span className='text-[#165dff]'>{item.title}</span>
                    {item.extraText && (
                      <span className='text-primary ml-2 text-sm font-[500]'>
                        {item.extraText}
                      </span>
                    )}
                  </div>

                  {item.code && (
                    <GuideCodeBlock code={item.code}></GuideCodeBlock>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * 代码展示与复制区块。
 */
function GuideCodeBlock({ code }: { code: string }) {
  const { t } = useTranslation()
  const { message } = useToast()
  const [copied, setCopied] = useState(false)
  const codeLineList = code.split('\n')

  /**
   * 复制代码内容。
   */
  const handleCopy = async () => {
    const success = await copyText(code)

    if (!success) return

    setCopied(true)
    message({
      variant: 'success',
      description: t('api.copySuccess'),
    })

    window.setTimeout(() => {
      setCopied(false)
    }, 1500)
  }

  return (
    <div className='overflow-hidden rounded-[16px] border border-[#edf1f7] bg-white'>
      <div className='flex items-center justify-between border-b border-[#edf1f7] bg-[#fafbfd] px-6 py-4'>
        <div className='text-[15px] font-[500] text-[#7a818a]'>Plain Text</div>

        <Button
          variant='ghost'
          type='button'
          className='text-text-regular hover:text-primary h-auto gap-2 px-0 py-0'
          onClick={handleCopy}
        >
          {copied ? (
            <Check size={16}></Check>
          ) : (
            <Clipboard size={16}></Clipboard>
          )}
          <span>{copied ? '已复制' : '复制代码'}</span>
        </Button>
      </div>

      <div className='overflow-x-auto px-0 py-4'>
        <div className='min-w-max space-y-4 px-6 font-mono text-[15px] leading-8 text-[#303133]'>
          {codeLineList.map((line, index) => {
            return (
              <div key={`${line}-${index}`} className='flex items-start gap-4'>
                <span className='w-5 shrink-0 text-right text-[#a1a7b3]'>
                  {index + 1}
                </span>
                <span className='whitespace-pre'>{line || ' '}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
