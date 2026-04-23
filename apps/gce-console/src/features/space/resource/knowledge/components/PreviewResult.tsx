// @ts-nocheck
import { FileIcon } from "@/components/bs-icons/file";
import { useAuth } from "@/context/auth-provider";
import { cn } from "@/lib/utils";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@gce/ui";
import { useEffect, useMemo, useRef, useState } from "react";
import { delChunkInPreviewApi, downloadKnowledgeFileBlob, previewFileSplitApi, updatePreviewChunkApi } from "../api";
import useKnowledgeStore from "../useKnowledgeStore";
import PreviewFile from "./PreviewFile";
import PreviewParagraph from "./PreviewParagraph";

interface IProps {
  rules: any;
  step: number;
  /** 刷新 */
  previewCount: number;
  applyEachCell: boolean;
  cellGeneralConfig: any;
  handlePreviewResult: (isSuccess: boolean) => void;
  kId?: string | number;
  showPreview?: boolean;
  onDeleteFile?: (filePath: string) => void;
}
export type Partition = {
  [key in string]: { text: string, type: string, part_id: string }
}
export default function PreviewResult({
  showPreview, previewCount, rules, step, applyEachCell, cellGeneralConfig, kId, handlePreviewResult, onDeleteFile
}: IProps) {
  const { activeSpace } = useAuth();
  const knowledgeId = kId ?? rules?.knowledgeId ?? rules?.knowledge_id;

  const [chunks, setChunks] = useState([]) // 当前文件分块
  const [partitions, setPartitions] = useState<Partition>(null) // 当前文件分区
  const [selectId, setSelectId] = useState(''); // 当前选择文件id
  const [syncChunksSelectId, setSelectIdSyncChunks] = useState(''); // 当前选择文件id(与chunk更新保持同步)

  useEffect(() => {
    const file = rules.fileList[0]
    if (!file) return
    setSelectId(String(file.id))
  }, [rules?.fileList])

  const currentFile = useMemo(() => {  // 当前选择文件
    const _currentFile = rules.fileList.find(file => String(file.id) === String(selectId))
    // 触发keydown事件,切换tab
    if (_currentFile) {
      const dom = document.getElementById(_currentFile.fileType === 'table' ? 'knowledge_table_tab' : 'knowledge_file_tab')
      const keydownEvent = new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true,
        cancelable: true
      });
      dom && dom.dispatchEvent(keydownEvent);
    }
    return _currentFile
  }, [selectId, rules.fileList])

  const [fileViewUrl, setFileViewUrl] = useState<{ load: boolean; url: string }>({ load: true, url: '' }) // 当前选择文件预览url

  const [loading, setLoading] = useState(false)
  const prevPreviewCountMapRef = useRef({})

  useEffect(() => {
    if (!selectId || !currentFile || !knowledgeId) return;

    // 初始化状态（与原逻辑一致）
    setTimeout(() => {
      setLoading(true);
    }, 0);
    setFileViewUrl({ load: true, url: '' });
    setChunks([]);

    // 合并配置（与原逻辑一致）
    const { fileList, pageHeaderFooter, chunkOverlap, chunkSize, enableFormula, forceOcr, knowledgeId: rulesKnowledgeId, retainImages, separator, separatorRule } = rules;
    const resolvedSharePath = currentFile.shareFilePath || currentFile?.filePath;
    let preview_url;
    if (showPreview) {
      preview_url = currentFile.previewUrl || resolvedSharePath;
    } else {
      preview_url = resolvedSharePath;
    }
    const normalizeSeparators = (arr) => (arr || []).map((s) =>
      typeof s === 'string' ? s.replace(/\\n/g, '\n') : s
    );

    const isTextComparisonStep = step === 3 || (step === 2 && !showPreview);
    const shouldDownload = isTextComparisonStep && Boolean(currentFile?.uploadFileName);
    let canceled = false;
    let objectUrl: string | null = null;

    const fallbackPreviewUrl = () => currentFile.previewUrl || currentFile.filePath || '';

    const loadOriginalPreview = async () => {
      if (!shouldDownload) {
        setFileViewUrl({ load: false, url: fallbackPreviewUrl() });
        return;
      }
      try {
        const blob = await downloadKnowledgeFileBlob(currentFile.uploadFileName);
        if (canceled) return;
        objectUrl = URL.createObjectURL(blob);
        setFileViewUrl({ load: false, url: objectUrl });
      } catch (err) {
        if (canceled) return;
        setFileViewUrl({ load: false, url: fallbackPreviewUrl() });
      }
    };

    loadOriginalPreview();

    // 存储当前请求的 cancel 函数，用于组件卸载时取消

    // 调用 SSE 版本的接口
    const cancelFn = previewFileSplitApi(
      {
        cache: prevPreviewCountMapRef.current[currentFile.id] === previewCount,
        knowledge_id: knowledgeId || rulesKnowledgeId,
        space_id: activeSpace?.id,
        file_list: [{
          file_path: preview_url,
          excel_rule: applyEachCell ? currentFile.excelRule : { ...cellGeneralConfig }
        }],
        separator: normalizeSeparators(separator),
        separator_rule: separatorRule,
        chunk_size: chunkSize,
        chunk_overlap: chunkOverlap,
        retain_images: retainImages,
        enable_formula: enableFormula,
        force_ocr: forceOcr,
        fileter_page_header_footer: pageHeaderFooter
      },
      (eventType, data) => {
        switch (eventType) {
          case 'processing':
            // 处理中：保持 loading（无需额外操作）
            break;
          case 'completed':
            // 解析完成：处理结果（对应原 .then(res) 逻辑）
            handlePreviewResult(true);
            setChunks(data.chunks.map(chunk => ({
              bbox: chunk.metadata.bbox,
              activeLabels: {},
              chunkIndex: chunk.metadata.chunk_index,
              page: chunk.metadata.page,
              text: chunk.text,
              imageParams: chunk.imageParams || [],
              imageParamMap: chunk.imageParamMap || {}
            })));
            setSelectIdSyncChunks(selectId);
            if (!shouldDownload) {
              setFileViewUrl({ load: false, url: data.file_url });
            }
            setPartitions(data.partitions);
            prevPreviewCountMapRef.current[currentFile.id] = previewCount;
            setLoading(false);
            break;
          case 'error':
            // 解析错误：处理错误（对应原 error 回调逻辑）
            handlePreviewResult(false);
            setLoading(false);
            if (!shouldDownload) {
              setFileViewUrl({ load: false, url: '' });
              // 原错误处理逻辑：支持的文件类型显示原文件预览
              if (["pdf", "txt", "md", "html", "docx", "png", "jpg", "jpeg", "bmp"].includes(currentFile.suffix)) {
                setFileViewUrl({ load: false, url: fallbackPreviewUrl() });
              }
            }
            console.error('Parse error:', data.code, data.message);
            break;
          case 'canceled':
            // 被新请求取消：关闭 loading
            setLoading(false);
            break;
        }
      }
    );

    // 组件卸载时取消请求
    return () => {
      canceled = true;
      if (cancelFn) {
        cancelFn(); // 取消当前 SSE 连接
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };

  }, [selectId, previewCount, rules, currentFile, showPreview, knowledgeId, activeSpace?.id, step]);

  const handleDelete = async (chunkIndex: number, text: string) => {
    const filePath = rules.fileList.find(file => String(file.id) === String(selectId))?.filePath
    await captureAndAlertRequestErrorHoc(delChunkInPreviewApi({
      knowledge_id: knowledgeId,
      file_path: filePath,
      text: text,
      chunk_index: chunkIndex
    }, activeSpace?.id))
    const res = chunks.filter(chunk => chunk.chunkIndex !== chunkIndex)
    setChunks(res)
  }

  // 更新分段
  const selectedBbox = useKnowledgeStore((state) => state.selectedBbox);
  const handleChunkChange = (chunkIndex, text) => {

    const existingBbox = chunks[chunkIndex]?.bbox ? JSON.parse(chunks[chunkIndex].bbox) : { chunk_bboxes: [] };
    const targetChunkBboxes = selectedBbox && selectedBbox.length > 0
      ? selectedBbox
      : existingBbox.chunk_bboxes;
    const bbox = {
      chunk_bboxes: targetChunkBboxes
    };

    updatePreviewChunkApi({
      knowledge_id: Number(knowledgeId), file_path: currentFile.filePath, chunk_index: chunkIndex, text, bbox: JSON.stringify(bbox)
    }, activeSpace?.id)
    setChunks(chunks => chunks.map(chunk => chunk.chunkIndex === chunkIndex ? { ...chunk, text } : chunk))
  }

  return (<div className={cn("h-full min-h-0 w-full flex gap-2 justify-center overflow-hidden")}>

    {(step === 3 || step === 2 && !previewCount) && currentFile && !loading && <PreviewFile
      urlState={fileViewUrl}
      file={currentFile}
      step={step}
      chunks={chunks}
      setChunks={setChunks}
      partitions={partitions}
    />}
    <div className={cn('relative flex min-h-0 w-full flex-col overflow-hidden')}>
      {/* 下拉框 - 右上角 */}
      {(step === 3 || (step === 2 && showPreview)) && (
        <div className="flex justify-end">
          <Select value={selectId} onValueChange={setSelectId}>
            <SelectTrigger className="w-72">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {rules.fileList.map((file, index) => (
                <SelectItem key={file.id} value={String(file.id)}>
                  <div className="flex items-center gap-2">
                    <FileIcon type={file.suffix} className="size-4 min-w-4" />
                    {file.fileName}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>)
      }
      {/* 其他内容 */}
      <PreviewParagraph
        fileId={syncChunksSelectId}
        fileSuffix={currentFile?.suffix}
        previewCount={previewCount}
        edit={step === 3 || (step === 2 && !showPreview)}
        loading={loading}
        chunks={chunks}
        onDel={handleDelete}
        onChange={handleChunkChange}
      />
    </div>
  </div>
  )
}
