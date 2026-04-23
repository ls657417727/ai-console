import { FormIcon } from "@/components/bs-icons/form";
import { Button, Textarea } from "@gce/ui";
import { locationContext } from "@/contexts/locationContext";
import { useContext, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { RefreshCw } from "lucide-react";
import sendingSvg from '@/assets/svgs/sending.svg';
import { cn } from '@/lib/utils';
import useFlowStore from "../flowStore";
import ChatFiles, { type UploadedFileRef } from "./ChatFiles";
import { useMessageStore } from "./messageStore";
import { useToast } from "@/hooks/use-toast";
import Tip from "@/components/common/tip";
import {
  type ChatMessageFile,
  type ChatMessagePayload,
  type ChatMessageReceiver,
  type ChatMessageType,
  type InputFormSchema,
} from "./chat-type";

export const FileTypes = {
  ALL: ['.PNG', '.JPEG', '.JPG', '.BMP', '.PDF', '.TXT', '.MD', '.HTML', '.XLS', '.XLSX', '.CSV', '.DOC', '.DOCX', '.PPT', '.PPTX'],
  IMAGE: ['.PNG', '.JPEG', '.JPG', '.BMP'],
  FILE: ['.PDF', '.TXT', '.MD', '.HTML', '.XLS', '.XLSX', '.CSV', '.DOC', '.DOCX', '.PPT', '.PPTX'],
}

type ChatInputPayload = {
  nodeId?: string
  msg?: string
  category?: string
  extra?: string
  files?: string[]
  source?: number
  message_id?: string
}

type ChatBeforeSend = (action: string, payload: ChatInputPayload) => Record<string, unknown>

type ChatInputProps = {
  autoRun?: boolean
  version?: string
  clear?: boolean
  form?: boolean
  wsUrl?: string
  inputForm?: InputFormSchema | null
  onBeforSend: ChatBeforeSend
  onLoad?: () => void
}

type InputLockState = {
  locked: boolean
  reason: string
}

type WsResponse = {
  category: string
  type?: string
  chat_id?: string | null
  message?: string | ChatMessagePayload
  message_id?: string | number | null
  source?: number
  extra?: string | Record<string, unknown>
  files?: ChatMessageFile[] | string
  receiver?: ChatMessageReceiver
  flow_id?: string
  user_id?: number
  liked?: boolean | number
}

type UserResendEventDetail = {
  send: boolean
  message: string
}

type OutputMsgEventDetail = {
  nodeId: string
  data: Record<string, unknown>
  message: ChatMessageType
}

type InputFormEventDetail = {
  data: Record<string, unknown>
  msg: string
}

export default function ChatInput({
  autoRun = false,
  version,
  clear = false,
  form = false,
  wsUrl = '',
  onBeforSend,
  onLoad = () => { },
}: ChatInputProps) {
  const { message } = useToast()
  const { t } = useTranslation('flow')
  const { appConfig } = useContext(locationContext)

  const [inputLock, setInputLock] = useState<InputLockState>({ locked: true, reason: '' })
  const inputNodeIdRef = useRef<string>('') // 当前输入框节点id
  const messageIdRef = useRef<string>('') // 当前输入框节点messageId
  const [accepts, setAccepts] = useState<string>('*') // 接受文件类型
  const audioOpening = false;

  const [showWhenLocked, setShowWhenLocked] = useState(false) // 强制开启表单按钮，不限制于input锁定

  const {
    messages,
    hisMessages,
    chatId,
    createSendMsg,
    createWsMsg,
    overWsMsg,
    finishPendingMessagesOnClose,
    inputForm,
    setInputForm,
    streamWsMsg,
    insetSeparator,
    destory,
    insetNodeRun,
    setShowGuideQuestion,
    setGuideQuestions,
    guideQuestions,
  } = useMessageStore()

  const currentChatIdRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const continueRef = useRef<boolean>(false)
  // 停止状态
  const [stop, setStop] = useState<{ show: boolean; disable: boolean }>({
    show: false,
    disable: false
  })
  /**
   * 记录会话切换状态，等待消息加载完成时，控制表单在新会话自动展开
   */
  const changeChatedRef = useRef<boolean>(false)
  useEffect(() => {
    // console.log('message msg', messages, form);

    if (changeChatedRef.current) {
      changeChatedRef.current = false
      // 新建的 form 技能,弹出窗口并锁定 input
      // if (form && messages.length === 0 && hisMessages.length === 0) {
      //     setInputLock({ locked: true, reason: '' })
      //     setFormShow(true)
      //     setShowWhenLocked(true)
      // }
    }

  }, [messages, hisMessages])
  useEffect(() => {
    if (!chatId) return
    if (!autoRun) return
    // continueRef.current = false
    // setInputLock({ locked: false, reason: '' })
    // console.log('message chatid', messages, form, chatId);
    // setShowWhenLocked(false)

    currentChatIdRef.current = chatId
    // changeChatedRef.current = true
    // setFormShow(false)
    createWebSocket().then(() => {
      // 切换会话默认发送一条空消息(action, input)
      const wsMsg = onBeforSend((messages.length === 0 && hisMessages.length === 0) || chatId.startsWith('test') ? 'init_data' : 'check_status', {})
      sendWsMsg(wsMsg)
    })
  }, [chatId])

  // 销毁
  useEffect(() => {
    return () => {
      destory()
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [])

  const handleSendClick = async () => {
    if (fileUploading) return
    // 解除锁定状态下 form 按钮开放的状态
    // setShowWhenLocked(false)
    // 关闭引导词
    setShowGuideQuestion(false)
    // 收起表单
    // formShow && setFormShow(false)
    // setFormShow(false)
    const [filePath, fileNames] = getFileIds().reduce<[string[], string[]]>(
      (acc, cur) => {
        acc[0].push(cur.path)
        acc[1].push(cur.name)
        return acc
      },
      [[], []]
    )
    // 文件拼接入消息
    if (!inputRef.current) return
    const rawValue = inputRef.current.value ?? ''
    if (rawValue.trim() === '' && filePath.length === 0) return
    const value = fileNames.length > 0 ? fileNames.join('\n') + '\n' + rawValue : rawValue;

    const event = new Event('input', { bubbles: true, cancelable: true });
    inputRef.current.value = ''
    inputRef.current.dispatchEvent(event); // 触发调节input高度
    // const contunue = continueRef.current ? 'continue' : ''
    // continueRef.current = false
    const wsMsg = onBeforSend('input', {
      nodeId: inputNodeIdRef.current,
      msg: value,
      files: filePath,
      category: "question",
      extra: '',
      message_id: messageIdRef.current,
      source: 0
    })
    // msg to store
    createSendMsg(value)
    // 锁定 input
    setInputLock({ locked: true, reason: '' })
    await createWebSocket()
    sendWsMsg(wsMsg)

    // 滚动聊天到底
    const messageDom = document.getElementById('message-panne')
    if (messageDom) {
      messageDom.scrollTop = messageDom.scrollHeight;
    }
  }

  const sendWsMsg = async (msg: Record<string, unknown>) => {
    try {
      if (!wsRef.current) return
      wsRef.current.send(JSON.stringify(msg))
    } catch (error) {
      message({
        title: 'There was an error sending the message',
        variant: 'error',
        description: error instanceof Error ? error.message : String(error)
      });
    }
  }

  const wsRef = useRef<WebSocket | null>(null)
  const reRunStateRef = useRef<boolean>(false)
  const createWebSocket = (): Promise<'ok'> => {
    // 单例：仅在已连接时复用；关闭态需要重建
    if (wsRef.current?.readyState === WebSocket.OPEN) return Promise.resolve('ok')
    if (wsRef.current?.readyState === WebSocket.CONNECTING) {
      return new Promise<'ok'>((resolve, reject) => {
        const currentWs = wsRef.current
        if (!currentWs) return reject(new Error('WebSocket 实例丢失'))

        const cleanup = () => {
          currentWs.removeEventListener('open', handleOpen)
          currentWs.removeEventListener('error', handleError)
          currentWs.removeEventListener('close', handleClose)
        }
        const handleOpen = () => {
          cleanup()
          resolve('ok')
        }
        const handleError = (err: Event) => {
          cleanup()
          reject(err)
        }
        const handleClose = (err: CloseEvent) => {
          cleanup()
          reject(err)
        }

        currentWs.addEventListener('open', handleOpen)
        currentWs.addEventListener('error', handleError)
        currentWs.addEventListener('close', handleClose)
      })
    }
    wsRef.current = null
    const isSecureProtocol = window.location.protocol === "https:";
    const webSocketProtocol = isSecureProtocol ? "wss" : "ws";

    return new Promise<'ok'>((res, rej) => {
      try {
        const ws = new WebSocket(`${webSocketProtocol}://${wsUrl}`)
        wsRef.current = ws
        // websocket linsen
        ws.onopen = () => {
          console.log("WebSocket connection established!");
          res('ok')
        };
        ws.onmessage = (event: MessageEvent<string>) => {
          const data = JSON.parse(event.data) as WsResponse;
          // 过滤一些不需要的数据
          if ((data.category === 'end_cover' && data.type !== 'end_cover')) {
            return
          }

          if (data.type === 'begin') {
            setStop({ show: true, disable: false })
          } else if (data.type === 'close' && data.category === 'processing') {
            if (!reRunStateRef.current) {
              // 重试时阻止关闭stop
              setStop({ show: false, disable: false })
            }
            reRunStateRef.current = false
          }

          // const errorMsg = data.category === 'error' ? data.intermediate_steps : ''
          // // 异常类型处理，提示
          // if (errorMsg) return setInputLock({ locked: true, reason: errorMsg })
          // // 拦截会话串台
          if (data.chat_id && currentChatIdRef.current && currentChatIdRef.current !== data.chat_id) return
          handleWsMessage(data);
          ['begin', 'close'].includes(data.type ?? '') && onLoad()
          // if ('close' === data.type) {
          //     setAutogenStop(false)
          // }
        }
        ws.onclose = (event) => {
          console.log('error event :>> ', event);
          wsRef.current = null
          // console.error('链接手动断开 event :>> ', event);
          // setStop({ show: false, disable: false })

          // if ([1005, 1008, 1009].includes(event.code)) {
          //     setInputLock({ locked: true, reason: event.reason })
          // } else {
          //     if (event.reason) {
          //         toast({
          //             title: t('prompt'),
          //             variant: 'error',
          //             description: event.reason
          //         });
          //     }
          //     setInputLock({ locked: true, reason: '' })
          // }
          // event.reason && addNotification({
          //     type: 'error',
          //     title: '运行异常',
          //     description: event.reason
          // })
        };
        ws.onerror = (ev) => {
          wsRef.current = null
          // setStop({ show: false, disable: false })
          console.error('链接异常error', ev);
          // toast({
          //     title: `${t('chat.networkError')}:`,
          //     variant: 'error',
          //     description: [
          //         t('chat.networkErrorList1'),
          //         t('chat.networkErrorList2'),
          //         t('chat.networkErrorList3')
          //     ]
          // });
          setInputLock({ locked: true, reason: '' })
        };
      } catch (err) {
        console.error('创建链接异常', err);
        rej(err)
      }
    })
  }

  const setRunCache = useFlowStore(state => state.setRunCache)
  const addNotification = useFlowStore((state) => state.addNotification);
  // 接受 ws 消息
  const handleWsMessage = (data: WsResponse) => {
    const payload =
      typeof data.message === 'string' || !data.message ? undefined : data.message

    if (data.category === 'error') {
      const errorPayload =
        payload && typeof payload === 'object'
          ? (payload as {
            status_code?: string | number
            status_message?: string
            data?: Record<string, unknown>
          })
          : undefined
      const statusCode = errorPayload?.status_code ?? 'unknown'
      const statusMessage = errorPayload?.status_message ?? ''
      const params = (errorPayload?.data ?? {}) as Record<string, string>

      setInputLock({
        locked: true,
        reason: t(`errors.${String(statusCode)}`, params),
      })

      // 记录
      const errorMsg =
        Number(statusCode) === 500
          ? statusMessage
          : t(`errors.${String(statusCode)}`, params)
      addNotification({
        type: 'error',
        title: t('runError'),
        description: errorMsg,
      })

      return message({
        variant: 'error',
        description: errorMsg,
      })
    } else if (data.category === 'node_run') {
      if (!payload) return
      if (typeof payload.node_id === 'string') {
        inputNodeIdRef.current = payload.node_id
      }
      // 缓存运行结果,用于[单节点运行]自动填写参数
      if (data.type === 'end' && payload.input_data && payload.node_id) {
        setRunCache(payload.node_id, payload.input_data as Record<string, string>)
      }
      insetNodeRun(data as Parameters<typeof insetNodeRun>[0])
      return sendNodeLogEvent(data)
    } else if (data.category === "guide_word") {
      if (payload && typeof payload.guide_word === 'string') {
        payload.msg = payload.guide_word
      }
      if (guideQuestions.length > 0) {
        setShowGuideQuestion(true)
      }
    } else if (data.category === 'input') {
      if (!payload) return
      const nodeId = typeof payload.node_id === 'string' ? payload.node_id : ''
      const inputSchema = payload.input_schema
      inputNodeIdRef.current = nodeId
      messageIdRef.current = data.message_id ? String(data.message_id) : ''
      // 限制文件类型
      if (inputSchema?.tab === 'dialog_input') {
        const schemaItem = inputSchema.value?.find((item) => item.key === 'dialog_file_accept')
        const fileAccept = typeof schemaItem?.value === 'string' ? schemaItem.value : ''
        if (fileAccept === 'image') {
          setAccepts(FileTypes.IMAGE.join(','))
        } else if (fileAccept === 'file') {
          setAccepts(FileTypes.FILE.join(','))
        } else {
          setAccepts(FileTypes.IMAGE.join(',') + ',' + FileTypes.FILE.join(','))
        }
      }
      // 待用户输入
      inputSchema?.tab === 'form_input'
        ? setInputForm(inputSchema)
        : setInputLock({ locked: false, reason: '' })
      setTimeout(() => {
        inputRef.current?.focus()
      }, 60)
      return
    } else if (data.category === 'guide_question') {
      const questions = Array.isArray(payload?.guide_question)
        ? payload?.guide_question.filter((q): q is string => !!q)
        : []
      setGuideQuestions(questions)
      return
    } else if (data.category === 'stream_msg') {
      streamWsMsg(data as Parameters<typeof streamWsMsg>[0])
    } else if (data.category === 'end_cover' && data.type === 'end_cover') {
      setInputLock({ locked: true, reason: '' })
      sendWsMsg({ action: "stop" })
      return overWsMsg(data as Parameters<typeof overWsMsg>[0])
      // return handleRestartClick()
    }

    if (data.type === 'close' && data.category === 'processing') {
      finishPendingMessagesOnClose()
      insetSeparator(t('chat.chatEndMessage'))
      setInputLock({ locked: true, reason: '' })
      // 重启会话按钮,接收close确认后端处理结束后重启会话
      const restartChatId = data.chat_id ?? ''
      const callback =
        restartCallBackRef.current[restartChatId] ??
        restartCallBackRef.current['']
      if (callback) {
        clearRestartFallbackTimer()
        callback()
        restartCallBackRef.current[restartChatId] = null
        restartCallBackRef.current[''] = null
      }
    } else if (data.type === 'over') {
      createWsMsg(data as Parameters<typeof createWsMsg>[0])
    }
  }

  // 日志广播->nodes
  const sendNodeLogEvent = (data: WsResponse) => {
    const payload =
      typeof data.message === 'string' || !data.message ? undefined : data.message
    if (!payload || typeof payload.node_id !== 'string') return
    const isError = !!payload.reason
    const event = new CustomEvent('nodeLogEvent', {
      detail: {
        nodeId: payload.node_id,
        action: isError ? '' : data.type === 'start' ? 'loading' : 'success',
        data: isError ? { error: payload.reason } : payload.log_data // 缓存TODO
      }
    })
    window.dispatchEvent(event)
  }

  // 触发发送消息事件（重试、表单）
  useEffect(() => {
    const handleCustomEvent = (event: Event) => {
      if (!showWhenLocked && inputLock.locked) return console.error('弹窗已锁定，消息无法发送')
      const detail = (event as CustomEvent<UserResendEventDetail>).detail
      if (!inputRef.current) return
      inputRef.current.value = detail.message
      if (detail.send) handleSendClick()
    }
    const handleOutPutEvent = async (event: Event) => {
      const detail = (event as CustomEvent<OutputMsgEventDetail>).detail
      const { nodeId, data, message: outputMessage } = detail
      const outputPayload =
        typeof outputMessage.message === 'string' ? null : outputMessage.message
      if (!outputPayload) return
      const { flow_id, chat_id } = onBeforSend('flowInfo', {}) as {
        flow_id?: string
        chat_id?: string
      }
      await createWebSocket()
      sendWsMsg({
        action: 'input',
        flow_id,
        chat_id,
        data: {
          [nodeId]: {
            data,
            message: JSON.stringify({
              ...outputPayload,
              input_msg: Object.values(data)[0],
              hisValue: Object.values(data)[0]
            }),
            message_id: outputMessage.message_id
          }
        }
      })
    }
    const handleSendForm = async (event: Event) => {
      const detail = (event as CustomEvent<InputFormEventDetail>).detail
      const { data, msg } = detail
      setInputForm(null)
      createSendMsg(msg)
      await createWebSocket()
      const { flow_id, chat_id } = onBeforSend('flowInfo', {}) as {
        flow_id?: string
        chat_id?: string
      }
      sendWsMsg({
        action: 'input',
        flow_id,
        chat_id,
        data: {
          [inputNodeIdRef.current]: {
            data,
            message: msg,
            message_id: messageIdRef.current,
            category: 'question',
            extra: '',
            source: 0
          }
        }
      })
    }
    document.addEventListener('inputFormEvent', handleSendForm)
    document.addEventListener('outputMsgEvent', handleOutPutEvent)
    document.addEventListener('userResendMsgEvent', handleCustomEvent)
    return () => {
      document.removeEventListener('inputFormEvent', handleSendForm)
      document.removeEventListener('outputMsgEvent', handleOutPutEvent)
      document.removeEventListener('userResendMsgEvent', handleCustomEvent)
    }
  }, [inputLock.locked, showWhenLocked])

  // auto input height
  const handleTextAreaHeight = (e: FormEvent<HTMLTextAreaElement>) => {
    const textarea = e.currentTarget
    textarea.style.height = 'auto'
    textarea.style.height = textarea.scrollHeight + 'px'
    // setInputEmpty(textarea.value.trim() === '')
  }

  // stop click
  const handleStopClick = () => {
    if (stop.disable) return
    setStop({ show: true, disable: true })
    sendWsMsg({ action: 'stop' })
  }
  // restart
  const restartCallBackRef = useRef<Record<string, (() => void) | null>>({})
  const restartFallbackTimerRef = useRef<number | null>(null)
  const [restarted, setRestarted] = useState(false)
  const clearRestartFallbackTimer = () => {
    if (restartFallbackTimerRef.current === null) return
    window.clearTimeout(restartFallbackTimerRef.current)
    restartFallbackTimerRef.current = null
  }
  useEffect(() => {
    return () => {
      if (restartFallbackTimerRef.current === null) return
      window.clearTimeout(restartFallbackTimerRef.current)
      restartFallbackTimerRef.current = null
    }
  }, [])
  const runRestartFlow = () => {
    clearRestartFallbackTimer()
    createWebSocket()
      .then(() => {
        const data = onBeforSend('refresh_flow', {})
        sendWsMsg(data)
      })
      .catch((err) => {
        console.error('重启工作流失败', err)
      })
      .finally(() => {
        setRestarted(false)
      })
  }
  const handleRestartClick = () => {
    if (restarted) return
    setInputForm(null)
    setRestarted(true)

    const wsReady = wsRef.current?.readyState === WebSocket.OPEN
    if (!stop.show || !wsReady) {
      runRestartFlow()
      return
    }

    const currentChatId = currentChatIdRef.current ?? ''
    const chatId = currentChatId.startsWith('test') ? '' : currentChatId
    restartCallBackRef.current[chatId] = runRestartFlow
    restartCallBackRef.current[''] = runRestartFlow
    clearRestartFallbackTimer()
    restartFallbackTimerRef.current = window.setTimeout(() => {
      const pendingCallback =
        restartCallBackRef.current[chatId] ??
        restartCallBackRef.current['']
      if (!pendingCallback) return
      restartCallBackRef.current[chatId] = null
      restartCallBackRef.current[''] = null
      runRestartFlow()
    }, 2500)
    sendWsMsg({ action: 'stop' })
    // wsRef.current?.close()
    // wsRef.current = null
    // stop.show && insetSeparator(t('chat.chatEndMessage'))
    // setTimeout(() => {
    //     createWebSocket().then(() => {
    //         sendWsMsg(onBeforSend('init_data', {}))
    //     })
    // }, 300);
    if (stop.show) {
      reRunStateRef.current = true
    }
  }

  const placholder = useMemo(() => {
    // if (inputForm) {
    //     return '      点击刷新按钮可开启新对话'
    // }
    const reason = inputLock.reason || ' '
    return inputLock.locked ? reason : t('chat.inputPlaceholder')
  }, [inputForm, inputLock])

  const { fileUploading, getFileIds, loadingChange } = useFileLoading(inputLock.locked)
  return <div className="relative z-10 w-full shrink-0 px-4 pb-4 pt-1 bg-transparent">

    <div className={`relative ${clear && 'pl-9'}`}>

      {/* restart */}
      <div className="flex absolute left-0 top-[calc(50%-18px)] z-10">
        <Tip side={`${version === 'v2' ? 'right' : 'top'}`} content={t('chat.rerun')}>
          <Button className="rounded-full border border-border bg-background-main-content shadow-sm" disabled={restarted} variant="ghost" size="icon" onClick={handleRestartClick}><RefreshCw size={18} /></Button>
        </Tip>
      </div>

      {/* form switch */}
      <div className="flex absolute left-3 top-[calc(50%-18px)] z-10">
        {
          form && <div
            className='flex h-6 w-6 cursor-pointer items-center justify-center rounded-sm hover:bg-muted'
          // onClick={() => (showWhenLocked || !inputLock.locked) && setFormShow(!formShow)}
          ><FormIcon className={!showWhenLocked && inputLock.locked ? 'text-muted-foreground' : 'text-foreground'}></FormIcon></div>
        }
      </div>
      {/* 附件 */}
      {!inputLock.locked && <ChatFiles accepts={accepts} disabled={audioOpening} v={location.href.indexOf('/chat/flow/') === -1 ? 'v1' : 'v2'} onChange={loadingChange} />}
      {/* send */}
      <div className="absolute right-3.5 top-[calc(50%-12px)] z-10 flex items-center gap-2">
        {stop.show ? (
          <div
            className={`flex items-center justify-center size-6 rounded-full transition-all duration-200 bg-black/90 hover:bg-black hover:scale-105 ${stop.disable ? 'bg-muted-foreground hover:bg-muted-foreground cursor-not-allowed' : 'cursor-pointer'}`}
            onClick={handleStopClick}
          >
            <div className="size-3 rounded-sm bg-white"></div>
          </div>
        ) : (
          <div
            id="bs-send-btn"
            className={cn("w-7 h-7 rounded-full transition-all duration-300 flex justify-center items-center",
              (inputLock.locked || fileUploading || audioOpening) ? 'opacity-50 cursor-not-allowed grayscale' : 'hover:opacity-90 hover:scale-105 cursor-pointer'
            )}
            onClick={() => { !inputLock.locked && !fileUploading && !audioOpening && handleSendClick() }}
          >
            <img src={sendingSvg} alt='Send' className='size-full' />
          </div>
        )}
      </div>
      {/* stop & 重置 */}
      <div className="absolute w-full flex justify-center left-0 bottom-full mb-4">
        {!stop.show && <Button
          className="rounded-full bg-background-main-content"
          variant="outline"
          disabled={restarted}
          onClick={handleRestartClick}>
          <RefreshCw className="mr-1" size={16} />
          {t('chat.runNewWorkflow')}
        </Button>
        }
      </div>
      {/* question */}
      <Textarea
        id="bs-send-input"
        ref={inputRef}
        rows={1}
        style={{ height: 56 }}
        disabled={inputLock.locked}
        onInput={handleTextAreaHeight}
        placeholder={placholder}
        className={cn("text-md min-h-6 max-h-[200px] resize-none overflow-y-auto rounded-2xl border border-border bg-background-main-content py-4 pr-40 text-foreground shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition-all duration-300 focus-visible:border-border focus-visible:ring-1 focus-visible:ring-primary/20 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]", form && 'pl-10')}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            !inputLock.locked && handleSendClick()
          }
        }}
      ></Textarea>
    </div>
    <p className="pt-2 pb-4 text-center text-sm text-text-hint">{appConfig.dialogTips}</p>
  </div>
};



const useFileLoading = (locked: boolean) => {
  const [loading, setLoading] = useState(false);
  const filesRef = useRef<UploadedFileRef[]>([])
  useEffect(() => {
    if (locked) filesRef.current = []
  }, [locked])
  return {
    fileUploading: loading,
    getFileIds: () => filesRef.current,
    loadingChange(files: UploadedFileRef[] | null) {
      if (files) {
        setLoading(false)
        filesRef.current = files
      } else {
        setLoading(true)
        filesRef.current = []
      }
    },
    clear() {
      setLoading(false)
      filesRef.current = []
    }
  }
}
