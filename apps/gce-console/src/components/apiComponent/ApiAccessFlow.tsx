import { Badge, Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Button, Popover, PopoverContent, PopoverTrigger } from '@gce/ui';
import { Check, Clipboard } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { JsonItem } from './ApiAccess';
import { useParams } from '@tanstack/react-router';
import { useToast } from '@/hooks/use-toast';
import { copyText } from '@/lib/utils';
import { useTheme } from '@/context/theme-provider';
import flowImage from '@/assets/api/flow.png';
import chatImage1 from '@/assets/api/chat1.png';
import chatImage2 from '@/assets/api/chat2.png';
import outputImage from '@/assets/api/output.png';
import chatImage4 from '@/assets/api/chat4.png';
import chatImage5 from '@/assets/api/chat5.png';
import chatImage6 from '@/assets/api/chat6.png';
import chatImage7 from '@/assets/api/chat7.png';


const ApiAccessFlow = () => {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const { id } = useParams({ strict: false }) as { id?: string }
  const flowId = id ?? ''
  const codeTheme = resolvedTheme === 'dark' ? oneDark : oneLight
  // const { flow, getTweak, tabsState } = useContext(TabsContext);
  // const curl_code = getCurlCode(flow, getTweak, tabsState);
  // const pythonCode = getPythonApiCode(flow, getTweak, tabsState);

  const { message } = useToast()
  const handleCopyLink = (e: MouseEvent<HTMLSpanElement>) => {
    copyText(e.currentTarget).then(() => {
      message({ variant: 'success', description: t('api.copySuccess') })
    })
  }

  const [isCopied, setIsCopied] = useState(false);
  const copyToClipboard = (code: string) => {
    setIsCopied(true);
    copyText(code).then(() => {
      setTimeout(() => {
        setIsCopied(false);
      }, 2000);
    })
  }

  const firstCode = `import requests
import json

url = "${location.origin}/api/v2/workflow/invoke"

payload = json.dumps({
   "workflow_id": "${flowId}",
   "stream": False, # 为空或者不传，都会请求流式返回工作流事件。本示例为了直观展示返回结果，所以改
为非流式请求，真实场景下为了用户体验建议请求流式。
})

headers = {
   'Content-Type': 'application/json'
}

response = requests.request("POST", url, headers=headers, data=payload)

print(response.text)# 输出工作流的响应`


  return (
    <section className="flex w-full max-w-[1200px] flex-col gap-6">
      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle id="guide-t1">{t('api.flow.basicInfoTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <h3 className="py-2 text-sm font-medium" id="guide-word">{t('api.flow.invokeEndpointTitle')}</h3>
          <h3 className="mb-4 inline-flex items-center gap-1 rounded-sm bg-secondary/15 px-4 py-2">
            <Badge>POST</Badge> <span className='hover:underline cursor-pointer font-medium ml-2' onClick={handleCopyLink}>{location.origin}/api/v2/workflow/invoke</span>
          </h3>
          <h3 className="py-2 text-sm font-medium" id="guide-word">{t('api.flow.stopEndpointTitle')}</h3>
          <h3 className="mb-2 inline-flex items-center gap-1 rounded-sm bg-secondary/15 px-4 py-2">
            <Badge>POST</Badge> <span className='hover:underline cursor-pointer font-medium ml-2' onClick={handleCopyLink}>{location.origin}/api/v2/workflow/stop</span>
          </h3>
        </CardContent>
      </Card>

      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle id="guide-t2">{t('api.flow.overallFlowTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mx-auto w-full max-w-3xl pb-6">
            <img src={flowImage} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
          </div>
          <p className="atai-label pb-2">{t('api.flow.timelineIntro')}</p>
          <p className="atai-label pb-2">
            <span className="font-semibold">{t('api.flow.step1Label')}</span>
            {t('api.flow.step1Desc')}
            <code className="ml-1 rounded bg-gray-200 px-1 py-0.5">/invoke</code>
          </p>
          <div className="relative max-w-[80vw]">
            <button
              className="absolute right-0 flex items-center gap-1.5 rounded bg-none p-1 text-xs text-text-hint"
              onClick={() => copyToClipboard(firstCode)}
            >
              {isCopied ? <Check size={18} /> : <Clipboard size={15} />}
            </button>
            <SyntaxHighlighter
              className="w-full overflow-auto custom-scroll text-sm"
              language={'json'}
              style={codeTheme}
            >
              {firstCode}
            </SyntaxHighlighter>
          </div>
          <p className="atai-label py-2">
            <span className="font-semibold">{t('api.flow.step2Label')}</span>
            {t('api.flow.step2Desc')}
          </p>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll text-sm"
            language={'json'}
            style={codeTheme}
          >
            {`{
    "status_code": 200,
    "status_message": "SUCCESS",
    "data": {
        "session_id": "d4347ab8e8cd48c48ac9920dbb5a9b35_async_task_id",
        "events": [
            {
                "event": "guide_word",
                "message_id": null,
                "status": "end",
                "node_id": "start_553b9",
                "node_execution_id": "ce9a73b376c647159b1b2de1806129cf",
                "output_schema": {
                    "message": "您好，请问想聊些什么呢？",
                    "reasoning_content": null,
                    "output_key": null,
                    "files": null,
                    "source_url": null,
                    "extra": null
                },
                "input_schema": null
            },
            {
                "event": "input",
                "message_id": "387216",
                "status": "end",
                "node_id": "input_2775b",
                "node_execution_id": null,
                "output_schema": null,
                "input_schema": {
                    "input_type": "dialog_input",
                    "value": [
                        {
                            "key": "user_input",
                            "type": "text",
                            "value": null,
                            "label": null,
                            "multiple": false,
                            "required": true,
                            "options": null
                        }
                    ]
                }
            }
        ]
    }
}`}
          </SyntaxHighlighter>
          <div className="mb-6">
            <p className="atai-label py-2">
              <span className="font-semibold">{t('api.flow.step3Label')}</span>
              {t('api.flow.step3Desc')}
            </p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className="mt-2 leading-6">{t('api.flow.step3OutputDesc')}</li>
              <li className="mt-2 leading-6">{t('api.flow.step3InputDesc')}</li>
            </ul>
          </div>
          <p className="atai-label py-2">
            <span className="font-semibold">{t('api.flow.step4Label')}</span>
            {t('api.flow.step4Desc')}
            <code className="ml-1 rounded bg-muted px-1 py-0.5 dark:bg-slate-800 dark:text-slate-100">/invoke</code>
          </p>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll text-sm"
            language={'json'}
            style={codeTheme}
          >
            {`payload = json.dumps({
    "workflow_id": "7481368b-dd1c-43ef-a254-dce219ee53e8",
    "stream": False,  # 启用流式传输
    "input": {"input_2775b": {  # 事件里的节点ID
        "user_input": "贵州茅台股价情况"  # 使用从文件中读取的文本
    }},
    "message_id": "387216",
    "session_id": "1fc60fe0edb44219bbef5f8870dd4639_async_task_id"
})
`}
          </SyntaxHighlighter>
          <p className="atai-label py-2">
            <span className="font-semibold">{t('api.flow.step5Label')}</span>
            {t('api.flow.step5Desc')}
            <code className="ml-1 rounded bg-muted px-1 py-0.5 dark:bg-slate-800 dark:text-slate-100">close</code>
            {t('api.flow.step5DescSuffix')}
            <code className="ml-1 rounded bg-muted px-1 py-0.5 dark:bg-slate-800 dark:text-slate-100">POST /workflow/stop</code>
            {t('api.flow.step5DescTail')}
          </p>
        </CardContent>
      </Card>

      {/* <Card className="mb-8">
                <CardHeader>
                    <CardTitle>请求参数</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className='w-[60%]'>{t('api.dataStructure')}</TableHead>
                                <TableHead className='w-[40%]'>{t('api.example')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            <TableRow>
                                <TableCell className='align-top'>
                                    <JsonItem name="workflow_id" required type="string" desc={'工作流唯一ID'}></JsonItem>
                                    <JsonItem name="stream" type="boolean" desc={'是否流式'}>
                                        <p className='text-gray-500'>默认值: false</p>
                                    </JsonItem>
                                    <JsonItem name="input" type="object" desc={'用户输入'}>
                                        <p className='text-gray-500'>用户输入，在workflow是待输入状态时传入用户输入的内容</p>
                                    </JsonItem>
                                    <JsonItem name="message_id" type="string" desc={'消息唯一ID'}>
                                        <p className='text-gray-500'>用户输入时需要传消息ID</p>
                                    </JsonItem>
                                    <JsonItem name="session_id" type="string" desc={'一次调用的唯一ID'}>
                                        <p className='text-gray-500'>workflow运行期间唯一的标识，首次不用传后续传此参数。不传此参数默认是更新运行workflow</p>
                                    </JsonItem>
                                </TableCell>
                                <TableCell className='align-top'>
                                    <SyntaxHighlighter
                                        className="w-full max-w-[40vw] overflow-auto custom-scroll"
                                        language={'json'}
                                        style={oneDark}
                                    >
                                        {`{
  "workflow_id": "string",
  "stream": true,
  "input": {},
  "message_id": "string",
  "session_id": "string"
}`}
                                    </SyntaxHighlighter>
                                </TableCell>
                            </TableRow>
                        </TableBody>
                    </Table>
                </CardContent>
            </Card> */}


      <Card className="border-border/60 shadow-sm">
        <CardHeader>
          <CardTitle id="guide-t3">{t('api.flow.responseEventTitle')}</CardTitle>
        </CardHeader>
        <CardContent className='relative'>
          <p className="atai-label py-2">{t('api.flow.responseEventIntro')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='min-w-[600px]'>{t('api.dataStructure')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <JsonItem name="event" required type="str" desc={t('api.flow.schema.eventName')}></JsonItem>
                  <JsonItem name="node_id" required type="str" desc={t('api.flow.schema.nodeId')}></JsonItem>
                  <JsonItem name="message_id" required type="str" desc={t('api.flow.schema.messageId')}></JsonItem>
                  <JsonItem name="node_execution_id" required type="str" desc={t('api.flow.schema.nodeExecutionId')}></JsonItem>
                  <JsonItem name="input_schema" required type="Json" desc={t('api.flow.schema.inputSchema')}>
                    <JsonItem line name="input_type" type="str" desc={t('api.flow.schema.inputType')} example="form_input" remark={t('api.flow.schema.inputTypeRemark')}></JsonItem>
                    <JsonItem line name="value" type="JsonArray" desc={t('api.flow.schema.inputValue')}>
                      <JsonItem line name="key" type="str" desc={t('api.flow.schema.inputValueKey')} example="category"></JsonItem>
                      <JsonItem line name="type" type="str" desc={t('api.flow.schema.inputValueType')} example="select"></JsonItem>
                      <JsonItem line name="value" type="str" desc={t('api.flow.schema.inputValueDefault')} example=""></JsonItem>
                      <JsonItem line name="multiple" type="boolean" desc={t('api.flow.schema.inputValueMultiple')} example="True"></JsonItem>
                      <JsonItem line name="label" type="str" desc={t('api.flow.schema.inputValueLabel')} example={t('api.flow.schema.inputValueLabelExample')}></JsonItem>
                      <JsonItem line name="options" type="JsonArray" desc={t('api.flow.schema.inputValueOptions')}>
                        <JsonItem line name="id" type="str" desc={t('api.flow.schema.inputValueOptionId')} example="0b8a2fe9"></JsonItem>
                        <JsonItem line name="text" type="str" desc={t('api.flow.schema.inputValueOptionText')} example={t('api.flow.schema.inputValueOptionTextExample')}></JsonItem>
                        <JsonItem line name="type" type="str" desc={t('api.flow.schema.inputValueOptionType')} example=""></JsonItem>
                      </JsonItem>
                      <JsonItem line name="required" type="boolean" desc={t('api.flow.schema.inputValueRequired')} example="True"></JsonItem>
                    </JsonItem>
                  </JsonItem>
                  <JsonItem name="output_schema" required type="Json" desc={t('api.flow.schema.outputSchema')}>
                    <JsonItem line name="message" type="str" desc={t('api.flow.schema.outputMessage')}></JsonItem>
                    <JsonItem line name="reasoning_content" type="str" desc={t('api.flow.schema.outputReasoning')}></JsonItem>
                    <JsonItem line name="output_key" type="str" desc={t('api.flow.schema.outputKey')} example="output"></JsonItem>
                    <JsonItem line name="files" type="JsonArray" desc={t('api.flow.schema.outputFiles')}>
                      <JsonItem line name="path" type="str" desc={t('api.flow.schema.outputFilePath')} example="http://minio:9000/xxx.png?aa=xxx"></JsonItem>
                      <JsonItem line name="name" type="str" desc={t('api.flow.schema.outputFileName')} example={t('api.flow.schema.outputFileNameExample')}></JsonItem>
                    </JsonItem>
                    <JsonItem line name="source_url" type="str" desc={t('api.flow.schema.outputSourceUrl')} example=""></JsonItem>
                    <JsonItem line name="extra" type="str" desc={t('api.flow.schema.outputExtra')} example='{"qa": "本答案来源于已有问答库: QA 知识库", "url": null}'></JsonItem>
                  </JsonItem>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={codeTheme}
                  >
                    {`{
  "event": "guide_word",
  # 表示当前事件类型，例如 guide_word（开场白事件）、guide_question（引导问题事件）、input（等待输入事件）、output_msg（输出事件）、close（结束事件）……

  "node_id": "input_xxxx",
  # 当前事件是由哪个工作流节点触发的。对于需要输入的事件（如 event="input"），必须在后续请求中携带此 node_id ，以告诉后端对哪个节点进行输入。

  "message_id": "xxxxxxx",
  # 消息在数据库中的唯一ID

  "node_execution_id": "xxxxx",
  # 此节点时的唯一执行ID。由于同一个节点可能在运行过程中执行多次，该字段用于唯一标识某次节点执行，在流式输出事件中，需要用它来区分多条流式消息。

  "input_schema": {   # input_schema ：需要用户输入的schema，此字段不为空 则需要给用户渲染对应的输入UI
    "input_type": "form_input",
    # input_type：输入类型。取值范围包括：1) form_input：表单形式的输入；2) dialogue_input：对话框形式的用户输入；3)message_inline_input：需要用户输入的消息;4)需要用户选择的消息。

    "value": [  # 需要用户输入哪些字段信息，随着 input_type 类型不同，需要填写不同的字段
      {
        "key": "category",  # 字段的唯一key，拼接用户输入时，使用此key
        "type": "select",  # 字段类型，1）text：文本输入框；2）file：文件上传；3）select：下拉框
        "value": "",  # 字段的默认值
        "multiple": True,  # type=select时，通过此字段指定下拉框是否可多选
        "label": "请选择接下来要进行的操作",  # 字段的前端展示名称
        "options": [  # 如果 type=select，则在这里列出可选值的 id、text 等信息
          {
            "id": "0b8a2fe9",
            "text": "操作1",
            "type": ""
          },
          {
            "id": "eb5f4ade",
            "text": "操作2",
            "type": ""
          }
        ],
        "required": True  # 是否必填
      }
    ]
  },
  "output_schema": {# 需要在用户会话界面展示的数据
    "message": "输出内容",  # 直接展示给用户的文本输出内容。
    "reasoning_content"："思考过程内容" # R1 等推理模型的思考过程内容
    "output_key": "output",  # 输出内容对应的变量标识
    "files": [  # 文件文件列表，每个文件包含 path 和 name 信息。前端可据此展示文件列表，允许用户下载或者预览。
      {
        "path": "http://minio:9000/xxx.png?aa=xxx",
        "name": "测试图片.png"
      }
    ],
    "source_url": "",  # 知识库问答溯源页面地址，需要自己拼接毕昇的前端地址。具体是否支持溯源请参考产品文档
    "extra": "{\"qa\": \"本答案来源于已有问答库: QA 知识库\", \"url\": null}"  # QA知识库溯源内容
  },
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>


          <Popover>
            <PopoverTrigger asChild>
              <Button className="fixed top-20 right-10 z-10 size-11 rounded-full bg-slate-900 text-white shadow-lg hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200">
                {t('api.flow.navigator')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-72 rounded-xl border border-slate-200 bg-white/95 p-3 shadow-xl dark:border-slate-800 dark:bg-slate-950/95">
              <div className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {t('api.flow.navigator')}
              </div>
              <div className="flex flex-col gap-2">
                <Badge variant='secondary' className='group flex items-center gap-2 rounded-sm bg-slate-100 px-3 py-2 text-sm text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'>
                  <span className='size-2 rounded-full bg-slate-700 dark:bg-slate-300'></span>
                  <a className="text-slate-900 dark:text-slate-100" href="#guide-t1">{t('api.flow.basicInfoTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='group flex items-center gap-2 rounded-sm bg-slate-100 px-3 py-2 text-sm text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'>
                  <span className='size-2 rounded-full bg-slate-700 dark:bg-slate-300'></span>
                  <a className="text-slate-900 dark:text-slate-100" href="#guide-t2">{t('api.flow.overallFlowTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='group flex items-center gap-2 rounded-sm bg-slate-100 px-3 py-2 text-sm text-slate-900 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'>
                  <span className='size-2 rounded-full bg-slate-700 dark:bg-slate-300'></span>
                  <a className="text-slate-900 dark:text-slate-100" href="#guide-t3">{t('api.flow.responseEventTitle')}</a>
                </Badge>
              </div>
              <div className='mt-2 flex flex-col gap-2 border-t border-slate-200 pt-2 dark:border-slate-800'>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-amber-100 px-3 py-2 text-sm text-slate-900 hover:bg-amber-200/70 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/60'>
                  <span className='size-2 rounded-full bg-amber-600'></span>
                  <a className="text-slate-900 dark:text-amber-100" href="#guide-2">{t('api.flow.guideQuestionTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-sky-100 px-3 py-2 text-sm text-slate-900 hover:bg-sky-200/70 dark:bg-sky-950/50 dark:text-sky-100 dark:hover:bg-sky-900/60'>
                  <span className='size-2 rounded-full bg-sky-600'></span>
                  <a className="text-slate-900 dark:text-sky-100" href="#guide-3">{t('api.flow.dialogInputTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-sky-100 px-3 py-2 text-sm text-slate-900 hover:bg-sky-200/70 dark:bg-sky-950/50 dark:text-sky-100 dark:hover:bg-sky-900/60'>
                  <span className='size-2 rounded-full bg-sky-600'></span>
                  <a className="text-slate-900 dark:text-sky-100" href="#guide-5">{t('api.flow.formInputTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-indigo-100 px-3 py-2 text-sm text-slate-900 hover:bg-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-100 dark:hover:bg-indigo-900/60'>
                  <span className='size-2 rounded-full bg-indigo-600'></span>
                  <a className="text-slate-900 dark:text-indigo-100" href="#guide-6">{t('api.flow.outputTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-indigo-100 px-3 py-2 text-sm text-slate-900 hover:bg-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-100 dark:hover:bg-indigo-900/60'>
                  <span className='size-2 rounded-full bg-indigo-600'></span>
                  <a className="text-slate-900 dark:text-indigo-100" href="#guide-7">{t('api.flow.outputWithInputTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-indigo-100 px-3 py-2 text-sm text-slate-900 hover:bg-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-100 dark:hover:bg-indigo-900/60'>
                  <span className='size-2 rounded-full bg-indigo-600'></span>
                  <a className="text-slate-900 dark:text-indigo-100" href="#guide-8">{t('api.flow.outputWithChooseTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-amber-100 px-3 py-2 text-sm text-slate-900 hover:bg-amber-200/70 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/60'>
                  <span className='size-2 rounded-full bg-amber-600'></span>
                  <a className="text-slate-900 dark:text-amber-100" href="#guide-9">{t('api.flow.streamRunningTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-amber-100 px-3 py-2 text-sm text-slate-900 hover:bg-amber-200/70 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/60'>
                  <span className='size-2 rounded-full bg-amber-600'></span>
                  <a className="text-slate-900 dark:text-amber-100" href="#guide-10">{t('api.flow.streamEndTitle')}</a>
                </Badge>
                <Badge variant='secondary' className='flex items-center gap-2 rounded-sm bg-rose-100 px-3 py-2 text-sm text-slate-900 hover:bg-rose-200/70 dark:bg-rose-950/50 dark:text-rose-100 dark:hover:bg-rose-900/60'>
                  <span className='size-2 rounded-full bg-rose-600'></span>
                  <a className="text-slate-900 dark:text-rose-100" href="#guide-11">{t('api.flow.closeTitle')}</a>
                </Badge>
              </div>
            </PopoverContent>
          </Popover>
          <h3 className='mt-8 text-base font-semibold' id="guide-1">{t('api.flow.guideWordTitle')}</h3>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className="max-w-[300px]">
                    <img src={chatImage1} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={codeTheme}
                  >
                    {`{
  "event": "guide_word",  # 开场白事件
  "node_id": "start_xxx",  # 节点ID，
  "node_execution_id": "xxxxxxxx",  # 执行此节点的唯一标识
  "output_schema": {  # output
    "message": "本工作流可以解决xxxx等问题"
  }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p className='atai-label mt-2'>{t('api.flow.guideWordHandle')}</p>

          <h3 className='mt-8 text-base font-semibold' id="guide-2">{t('api.flow.guideQuestionTitle')}</h3>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className="max-w-[300px]">
                    <img src={chatImage2} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={codeTheme}
                  >
                    {`{
  "event": "guide_question",
  "node_id": "start_xxx",
  "node_execution_id": "xxxxxxxx",
  "output_schema": {
    "message": [
      "引导问题1",
      "引导问题2"
    ]
  }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p className='atai-label mt-2'>{t('api.flow.guideQuestionHandle')}</p>


          <h3 className='mt-8 text-base font-semibold' id="guide-3">{t('api.flow.dialogInputTitle')}</h3>
          <div className='border border-orange-200 rounded-sm bg-orange-50/60 p-4 text-sm'>
            <p className='atai-label'>{t('api.flow.dialogInputTip')}</p>
            <p className='atai-label mt-2'>{t('api.flow.dialogInputTip2')}</p>
          </div>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className="max-w-[300px]">
                    <img src={outputImage} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`{
    "event": "input",# 等待输入事件
    "node_id": "input_xxxx",
    "node_execution_id": "xxxxx",
    "input_schema": {
        "input_type": "dialog_input",# 对话框形式
        "value": [
            {
                "key": "user_input",
                "type": "text"
            },
            {
                "key": "dialog_files_content", # 需要用户上传文件
                "type": "dialog_file"
            },
            {
                "key": "dialog_file_accept",  # 上传文件的格式限制
                "type": "dialog_file_accept",
                "value": "all"  # 允许的文件类型
            }
        ]
    }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.dialogInputStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.dialogInputStep2')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.dialogInputStep3')}</li>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`payload = json.dumps({
    "workflow_id": "c90bb7f2-b7d1-49bf-9fb6-3ab60ff8e414",
    "session_id": "d4347ab8e8cd48c48ac9920dbb5a9b35_async_task_id",  # 上次返回的 session_id
    "message_id": "385140",
    "input": {
        "input_2775b": {  # 这里对应返回事件里的 node_id
            # input_schema.value中元素的 key 以及对应要传入的值
            "user_input": "你好"
        }
    }
})`}
          </SyntaxHighlighter>

          <div className="mb-6">
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.dialogInputUpload')}</li>
              <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
                <li className='mt-2 leading-6'>{t('api.flow.dialogInputUploadHint')}</li>
              </ul>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`import requests
def upload_file(local_path: str):
    server = "http://ip:port"
    url = server + '/api/v1/knowledge/upload'
    headers = {}
    files = {'file': open(local_path, 'rb')}
    res = requests.post(url, headers=headers, files=files)
    file_path = res.json()['data'].get('file_path', '')
    return file_path

 financeA = upload_file("caibao.pdf")
 financeB = upload_file("caibao2.pdf")`}
          </SyntaxHighlighter>

          <div className="mb-6">
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
                <li className='mt-2 leading-6'>{t('api.flow.dialogInputComposePayload')}</li>
              </ul>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`payload = json.dumps({
    "workflow_id": "c90bb7f2-b7d1-49bf-9fb6-3ab60ff8e414",
    "session_id": "d4347ab8e8cd48c48ac9920dbb5a9b35_async_task_id",  # 上次返回的 session_id
    "message_id": "385140",
    "input": {
        "input_2775b": {  # 这里对应返回事件里的 node_id
            # input_schema.value中元素的 key 以及对应要传入的值
            "user_input": "你好",
            # 上传文件后获取到的文件url列表
            "dialog_files_content": ["minio://127.0.0.1:9000/xxxx"]
        }
    }
})
`}
          </SyntaxHighlighter>


          <h3 className='mt-8 text-base font-semibold' id="guide-5">{t('api.flow.formInputTitle')}</h3>
          <div className='border border-orange-200 rounded-sm bg-orange-50/60 p-4 text-sm'>
            <p className='atai-label'>{t('api.flow.formInputTip')}</p>
            <p className='atai-label mt-2'>{t('api.flow.formInputTip2')}</p>
          </div>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className="max-w-[300px]">
                    <img src={chatImage4} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`{
    "event": "input",
    "node_id": "input_xxxx",
    "node_execution_id": "xxxxx",
    "input_schema": {
        "input_type": "form_input",
        "value": [
            {
                "key": "text_input",
                "type": "text",
                "value": "文本输入类型",
                "label": "文本输入类型",
                "options": [],
                "required": true
            },
            {
                "key": "file",
                "type": "file",
                "value": "",
                "label": "文件类型的输入",
                "options": [],
                "required": true
            },
            {
                "key": "category",
                "type": "select",
                "value": "",
                "label": "下拉框类型",
                "required": true,
                "multiple": false,
                "options": [
                    {
                        "id": "0b8a2fe9",
                        "text": "选项1",
                        "type": ""
                    },
                    {
                        "id": "eb5f4ade",
                        "text": "选项2",
                        "type": ""
                    }
                ]
            }
        ]
    }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.formInputStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.formInputStep2')}</li>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`import requests
def upload_file(local_path: str):
    server = "http://ip:port"
    url = server + '/api/v1/knowledge/upload'
    headers = {}
    files = {'file': open(local_path, 'rb')}
    res = requests.post(url, headers=headers, files=files)
    file_path = res.json()['data'].get('file_path', '')
    return file_path

 financeA = upload_file("caibao.pdf")
 financeB = upload_file("caibao2.pdf")`}
          </SyntaxHighlighter>
          <p className='mt-4 atai-label'>{t('api.flow.formInputSubmitTip')}</p>
          <SyntaxHighlighter
            className="w-full max-w-[80vw] overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
    "workflow_id": "xxxxx",
    "session_id": "使用接口返回的session_id",
    "message_id": "xxxxx",
    "input": {
        "input_xxx": {  # 事件里的 node_id
            # key是input_schema.value中元素的 key 以及对应要传入的值
            "text_input": "用户输入的内容",
            "file": ["minio://127.0.0.1:9000/xxxx"] # 用户上传文件获取到的文件url, 允许多选就是多个url
            "category": "选项2" # 将选项内容赋值给变量。当允许多选时，多个选项内容通过逗号分隔。
        }
    }
}`}
          </SyntaxHighlighter>



          <h3 className='mt-8 text-base font-semibold' id="guide-6">{t('api.flow.outputTitle')}</h3>
          <p className="atai-label py-2">{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className='max-w-[300px]'>
                    <img src={chatImage5} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                    <img src={chatImage6} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`{
  "event": "output_msg",
  "node_id": "output_xxx",
  "node_execution_id": "xxxxxxxxx",
  "output_schema": {
    "message": "输出内容",
    "output_key": "output",
    "files": [
      {
        "path": "http://minio:9000/xxx.png?aa=xxx",
        "name": "测试图片.png"
      }
    ],
    "source_url": ""
  }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.outputStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputStep2')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputStep3')}</li>
            </ul>
          </div>


          <h3 className='mt-8 text-base font-semibold' id="guide-7">{t('api.flow.outputWithInputTitle')}</h3>
          <div className='border border-orange-200 rounded-sm bg-orange-50/60 p-4 text-sm'>
            <p className='atai-label'>{t('api.flow.pendingInputTip')}</p>
          </div>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className='max-w-[300px]'>
                    <img src={chatImage6} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`{
    "event": "output_with_input_msg",
    "node_id": "output_ 123",
    "node_execution_id": "xxxxxxxxx",
    "message_id": "xxxxx",
    "output_schema": {
        "message": "输出内容",
        "output_key": "output",
        "files": [
            {
                "path": "http://minio:9000/xxx.png?aa=xxx",
                "name": "测试图片.png"
            }
        ],
        "source_url": ""
    },
    "input_schema": {
        "input_type": "message_inline_input",
        "value": [
            {
                "key": "output_result",
                "type": "text",
                "value": "以下是AI生成的的草稿：XXXX"
            }
        ]
    }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.outputWithInputStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputWithInputStep2Alt')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputWithInputStep3')}</li>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
    "workflow_id": "xxxxx",
    "session_id": "使用接口返回的session_id",
    "message_id": "消息的唯一ID",
    "input": {
        "output_123": {  # 事件里的节点ID
            # key是input_schema.value中元素的key
            "output_result": "用户输入的内容"
        }
    }
}`}
          </SyntaxHighlighter>




          <h3 className='mt-8 text-base font-semibold' id="guide-8">{t('api.flow.outputWithChooseTitle')}</h3>
          <div className='border border-orange-200 rounded-sm bg-orange-50/60 p-4 text-sm'>
            <p className='atai-label'>{t('api.flow.pendingInputTip')}</p>
          </div>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[300px]'>{t('api.flow.stylePreview')}</TableHead>
                <TableHead className=''>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <div className='max-w-[300px]'>
                    <img src={chatImage7} className="size-full rounded-sm border border-border/60 bg-background/60 shadow-sm" alt="" />
                  </div>
                </TableCell>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`{
    "event": "output_with_choose_msg",
    "node_id": "output_xxx",
    "node_execution_id": "xxxxxxxxx",
    "message_id": "xxxxx",
    "output_schema": {
        "message": "输出内容",
        "output_key": "output",
        "files": [
            {
                "path": "http://minio:9000/xxx.png?aa=xxx",
                "name": "测试图片.png"
            }
        ],
        "source_url": ""
    },
    "input_schema": {
        "input_type": "message_inline_option",
        "value": [
            {
                "key": "output_result",
                "type": "select",
                "value": "",
                "options": [
                    {
                        "id": "e2107f75",
                        "label": "选项1",
                        "value": ""
                    },
                    {
                        "id": "790c36f9",
                        "label": "选项2",
                        "value": ""
                    }
                ]
            }
        ]
    }
}`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.outputWithChooseStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputWithChooseStep2')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.outputWithChooseStep3')}</li>
            </ul>
          </div>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
    "workflow_id": "xxxxx",
    "session_id": "使用接口返回的session_id",
    "message_id": "xxxxxx",
    "input": {
        "output_xxx": {  # 事件里的节点ID
            # key是input_schema.value中元素的key
            "output_result": "e2107f75"  # 用户选择选项对应的id
        }
    }
}`}
          </SyntaxHighlighter>




          <h3 className='mt-8 text-base font-semibold' id='guide-9'>{t('api.flow.streamRunningTitle')}</h3>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
  "event": "stream_msg",
  "node_id": "llm_xxx",
  "node_execution_id": "xxxxxx",
  "status": "stream",
  "output_schema": {
    "message": "你",
    "reasoning_content": "",  # 深度思考的内容，message内容不为空代表深度思考结束
    "output_key": "output_1" # output_1 是节点中的输出变量名
  }
}`}
          </SyntaxHighlighter>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.streamHandleExample')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.streamRunningStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.streamRunningStep2')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.streamRunningStep3')}</li>
            </ul>
          </div>


          <h3 className='mt-8 text-base font-semibold' id="guide-10">{t('api.flow.streamEndTitle')}</h3>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
  "event": "stream_msg",
  "node_id": "llm_xxx",
  "node_execution_id": "xxxxxx",
  "status": "end",  # end表示流式事件结束了
  "output_schema": {
    "message": "你好，这是流式完成后最终的答案",
    "reasoning_content": "",  # 深度思考的内容，message内容不为空代表深度思考结束
    "output_key": "output_1",
    "source_url": "" # 是否支持溯源请参考产品文档
  }
}`}
          </SyntaxHighlighter>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.streamEndStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.streamEndStep2')}</li>
            </ul>
          </div>



          <h3 className='mt-8 text-base font-semibold' id="guide-11">{t('api.flow.closeTitle')}</h3>
          <div className='border border-orange-200 rounded-sm bg-orange-50/60 p-4 text-sm'>
            <p className='atai-label'>{t('api.flow.closeTip')}</p>
          </div>
          <p className='atai-label mt-2'>{t('api.flow.eventSample')}</p>
          <SyntaxHighlighter
            className="w-full overflow-auto custom-scroll"
            language={'json'}
            style={oneDark}
          >
            {`{
  "event": "close",
  "unique_id": "xxxxxx",
  "status": "end",
  "output_schema": {
    "message": {
        "code": "500",
        "message": "报错内容"
    }# 如果为空表示工作流正常结束；如果不为空则表示执行出错，内容就是错误信息
  }
}`}
          </SyntaxHighlighter>
          <div className="mb-6">
            <p className="atai-label py-2">{t('api.flow.handleLogic')}</p>
            <ul className="list-disc list-inside pl-4 mt-2 atai-label pb-2">
              <li className='mt-2 leading-6'>{t('api.flow.closeStep1')}</li>
              <li className='mt-2 leading-6'>{t('api.flow.closeStep2')}</li>
            </ul>
          </div>



          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='w-[100%]'>{t('api.example')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className='align-top'>
                  <SyntaxHighlighter
                    className="w-full overflow-auto custom-scroll"
                    language={'json'}
                    style={oneDark}
                  >
                    {`500: 服务端异常，查看后端日志解决
10527: 工作流等待用户输入超时
10528: 节点执行超过最大次数
10531: <节点名称>功能已升级，需删除后重新拖入。
10532: 工作流版本已升级，请联系创建者重新编排
10540: 服务器线程数已满，请稍候再试`}
                  </SyntaxHighlighter>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card >


    </section >

  );
};

export default ApiAccessFlow;
