import { LoadingIcon } from "@/components/bs-icons/loading"
import { Button, DialogClose } from "@gce/ui"
import { fileContentGet, fileUploadPost, workflowOfficeUrlGet, workflowReportFileGet, workflowReportUploadPost, type BodyReportUploadFileApiV1WorkflowReportUploadPost } from "@/servers"
import { getApiBasePath, getApiBaseURL } from "@/lib/base-ur"
import { ChevronDown, ChevronLeft } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import SelectVar from "./SelectVar"
import i18next from "i18next"
import { useToast } from "@/hooks/use-toast"

// save(fe) -> office(onlyofc) -> upload(be)
type ReportWordEditProps = {
  versionKey: string;
  nodeId: string;
  onChange: (versionKey: string) => void;
};
export default function ReportWordEdit({ versionKey, nodeId, onChange }: ReportWordEditProps) {
  const { t } = useTranslation('flow')
  const BASE_URL = getApiBasePath()

  const { docx, loading, pageLoading, createDocx, importDocx } = useReport(versionKey, onChange)

  // inset var
  const iframeRef = useRef<HTMLDivElement | null>(null)
  const handleInset = (value: string) => {
    if (!iframeRef.current) return
    const iframeDom = iframeRef.current.querySelector('iframe')
    if (!iframeDom) return
    const targetWindow = iframeDom.contentWindow
    if (!targetWindow) return
    // console.log('iframeDom', iframeDom);

    console.log('value :>> ', value);
    console.log('targetWindow', targetWindow)
    console.log('通信值', JSON.stringify({
      type: "onExternalPluginMessage",
      action: 'insetMarker',
      data: value
    }))
    targetWindow.postMessage(JSON.stringify({
      type: "onExternalPluginMessage",
      action: 'insetMarker',
      data: value
    }), '*');
  }
  const [show, setShow] = useState(true) // 处理var select聚焦问题

  if (pageLoading) return <div className="absolute w-full h-full top-0 left-0 flex justify-center items-center z-10 bg-primary/20">
    <LoadingIcon />
  </div>

  // new
  if (!docx.path) return <div className="relative size-full">
    <div className="absolute -top-10 z-10 flex gap-4">
      <DialogClose asChild className="">
        <Button variant="outline" size="icon" className="bg-[#fff] size-8"><ChevronLeft /></Button>
      </DialogClose>
    </div>
    <div className="bg-accent size-full flex justify-center items-center">
      <div className="border rounded-sm p-8 py-10 w-1/2 bg-card">
        <p className="text-xl">{t('report.reportTemplate')}</p>
        <p className="text-sm mt-2">{t('report.reportDescription')}</p>
        <div className="flex gap-2 mt-4">
          <Button size="sm" className="flex-1" onClick={createDocx}>{t('report.newButton')}</Button>
          <Button variant="outline" disabled={loading} size="sm" className="flex-1 border-gray-200" onClick={importDocx}>
            {loading && <span className="loading loading-spinner loading-sm pointer-events-none h-8 pl-3"></span>}
            {t('report.importButton')}
          </Button>
        </div>
      </div>
    </div>
  </div>

  return <div className="relative size-full">
    {loading && <div className="absolute w-full h-full top-0 left-0 flex justify-center items-center z-10 bg-primary/20">
      <LoadingIcon />
    </div>}
    <div className="flex h-full">
      <div ref={iframeRef} className="relative flex-1 border bg-accent">
        <div className="absolute -top-10 z-10 flex gap-4">
          <DialogClose asChild className="">
            <Button variant="outline" size="icon" className="bg-[#fff] size-8"><ChevronLeft /></Button>
          </DialogClose>
          {show && <SelectVar nodeId={nodeId} itemKey={''} onSelect={(E, v) => {
            handleInset(`${E.id}.${v.value}`)
            setShow(false)
            setTimeout(() => {
              setShow(true)
            }, 1);
          }}>
            <Button className="h-8 ">{t('inserVar')}<ChevronDown size={14} className="text-white" /></Button>
          </SelectVar>}
        </div>

        <WordPreview data={docx} workflow />
        {/* <LabelPanne onInset={handleInset}></LabelPanne> */}
      </div>
    </div>
  </div >
};


const useReport = (versionKey: string, onchange: (nextKey: string) => void) => {
  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(true)
  const BASE_URL = getApiBasePath()
  const [docx, setDocx] = useState({
    key: '',
    path: ''
  })

  useEffect(() => {
    workflowReportFileGet({ version_key: versionKey }).then(({ data, error }) => {
      setPageLoading(false)
      if (error || !data) return
      const baseUrl = getApiBaseURL()
      const url = data.url || ''
      let normalizedUrl = url.startsWith('http') ? url : url ? `${location.origin}${baseUrl}/atai-agent-platform${url}` : ''
      if (import.meta.env.DEV) { //本地调试
        normalizedUrl = url.startsWith('http') ? url : url ? `http://172.16.13.100:32173/backend/atai-agent-platform${url}` : ''
      }
      const nextVersionKey = data.versionKey || versionKey || ''
      setDocx({
        key: nextVersionKey,
        path: normalizedUrl
      })
      console.warn('REPORT:读取报告所用KEY是 :>> ', versionKey);
      console.warn('REPORT:读取报告所后变更KEY是 :>> ', nextVersionKey);
      nextVersionKey && onchange(nextVersionKey)
    })
  }, [])

  const handleCreate = async () => {
    console.info(location.origin + BASE_URL + `/atai-agent-platform/api/v1/workflow/report/empty`)
    // 本地调试-开发环境
    if (import.meta.env.DEV) {
      setDocx(doc => ({ ...docx, path: `http://172.16.13.100:32173/backend/atai-agent-platform/api/v1/workflow/report/empty` }))// 文档服务能访问到的文件地址
      return
    }
    setDocx(doc => ({ ...docx, path: location.origin + BASE_URL + `/atai-agent-platform/api/v1/workflow/report/empty` }))// 文档服务能访问到的文件地址
  }

  const handleImport = () => {
    // 上传
    // Create a file input element
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".doc, .docx";
    input.style.display = "none"; // Hidden from view
    input.multiple = false; // Allow only one file selection

    input.onchange = (e: Event) => {
      setLoading(true);

      // Get the selected file
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) {
        setLoading(false);
        return;
      }
      uploadFileWithProgress(file, (progress) => { }).then(res => {
        setLoading(false);
        setDocx(docx => ({ ...docx, path: res.fileUrl }))
      })
    };

    input.click();
  }

  return {
    loading,
    pageLoading,
    docx,
    createDocx: handleCreate,
    importDocx: handleImport
  }
}

const uploadFileWithProgress = async (
  file: File,
  onProgress: (progress: number) => void
): Promise<{ fileId: string; fileUrl: string }> => {
  const formData = new FormData();
  formData.append("file", file);
  const BASE_URL = getApiBasePath()
  // const { data, error } = await fileUploadPost(
  //   formData as unknown as Parameters<typeof fileUploadPost>[0],
  //   {
  //     headers: { "Content-Type": "multipart/form-data" },
  //     onUploadProgress: (event) => {
  //       const total = event.total ?? file.size;
  //       const progress = total ? Math.round((event.loaded / total) * 100) : 0;
  //       onProgress(progress);
  //     },
  //   }
  // );

  // if (error || !data?.result) {
  //   throw new Error("File upload failed");
  // }

  // const fileId = String(data.result);
  // const { data: fileData, error: fileError } = await fileContentGet(
  //   { id: fileId },
  //   { responseType: "blob" }
  // );

  // if (fileError || !fileData) {
  //   throw new Error("File content fetch failed");
  // }

  // const fileUrl = URL.createObjectURL(new Blob([fileData as BlobPart]));
  // console.log('fileUrl',fileUrl)

  const { data, error } = await workflowReportUploadPost({
    file: file
  } as BodyReportUploadFileApiV1WorkflowReportUploadPost)
  if (error) {
    // throw new Error("File upload failed");
    console.error(error)
  }
  const getUrl = () => {
    if (import.meta.env.DEV) { // 本地调试
      return `http://172.16.13.100:32173/backend/atai-agent-platform${(data as { url?: string }).url}`
    }
    return location.origin + BASE_URL + `/atai-agent-platform${(data as { url?: string }).url}`
  }
  return { fileId: '', fileUrl: getUrl() };
};

const WordPreview = ({ data, workflow = false }: { data: { path: string; key: string }, workflow?: boolean }) => {
  const BASE_URL = getApiBasePath()
  // const wordUrl = appConfig.officeUrl
  const [wordUrl, setWordUrl] = useState<string>('')
  const host = `${location.origin}${BASE_URL}`
  // 调试写死
  // const backUrl = `http://172.16.13.100:32173/backend/atai-agent-platform/api/v1/workflow/report/callback`
  let backUrl = workflow ? `${host}/atai-agent-platform/api/v1/workflow/report/callback` :
    `${host}/atai-agent-platform/api/v1/report/callback`
  if (import.meta.env.DEV) { // 本地调试
    backUrl = workflow ? `http://172.16.13.100:32173/backend/atai-agent-platform/api/v1/workflow/report/callback` :
      `http://172.16.13.100:32173/backend/atai-agent-platform/api/v1/report/callback`
  }
  console.info('backUrl', backUrl)
  const editorConfig = {
    // 编辑器宽度
    width: '100%',
    // 编辑器高度
    height: '100%',
    // 编辑器类型，支持 word（文档）、cell（表格）、slide（PPT）
    documentType: 'word',
    // 文档配置
    document: {
      // 文件类型
      fileType: 'docx',
      // 文档标识符
      key: data.key,
      // 文档地址，绝对路径
      url: data.path,
      // 文档标题
      title: 'ATAI.docx',
      permissions: {
        changeHistory: true,
        comment: true,
        copy: true,
        download: true,
        edit: true,
        print: true,
        reader: true,
        rename: false,
        review: true
      }
    },
    editorConfig: {
      callbackUrl: backUrl,
      // method: "GET",
      lang: i18next.language === 'zh' ? "zh-CN" : 'en',
      mode: "edit",
      customization: {
        anonymous: { request: false, label: "" },
        comments: false,
        customer: false,
        help: false,
        chat: false,
        about: false,
        features: { spellcheck: false },
        forcesave: true,
        hideRightMenu: true,
        rightMenu: true,
        unit: "cm",
        uiTheme: "theme-dark",
        logo: {
          "image": location.origin + BASE_URL + "/assets/bisheng/logo.jpeg",
          "imageDark": location.origin + BASE_URL + "/assets/bisheng/logo.jpeg",
          "url": "https://example.com"
        }
      },
      plugins: {
        autostart: ['asc.{D2A0F3BE-CC8D-4956-BCD9-6CBEA6E8960E}']
        // pluginsData: ['ommon-plugins/config.json']
      },
      user: {
        group: "Group1",
        id: "001",
        name: ""
      }
    }
  }

  const createEditor = () => {
    window.editor = new window.DocsAPI.DocEditor('bsoffice', editorConfig)
  }
  const { message } = useToast()

  const getWordUrl = async () => {
    const { data, error } = await workflowOfficeUrlGet()
    if (!error) {
      const url = data || ''
      setWordUrl(url)
      initEditor(url)
    }
  }
  const initEditor = (url?: string) => {
    if (window.DocsAPI) {
      createEditor()
    } else {
      const script = document.createElement('script')

      script.src = url + '/web-apps/apps/api/documents/api.js' // 在线编辑服务
      script.onload = createEditor
      document.head.appendChild(script)
      script.onerror = () => {
        message({
          type: 'error',
          title: 'word编辑器加载失败',
          description: '请检查Office服务地址配置是否正确并正常启动.'
        })
      }
    }
  }
  useEffect(() => {
    getWordUrl()
    // initEditor('http://172.16.13.100:31435') //本地调试
    return () => {
      console.log('destroyEditor :>> ');
      window.editor?.destroyEditor();
    }
  }, [])
  // if(!wordUrl) {
  //   return null
  // }
  return <div className="relative w-full h-full">
    <div className="absolute bg-[#252525] left-0 top-0 h-[26px] leading-[26px] w-full text-gray-400 text-center text-xs">ctrl+s to save</div>
    <div id="bsoffice"></div>
  </div>
}
