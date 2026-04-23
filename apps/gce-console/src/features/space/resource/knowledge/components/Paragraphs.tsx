// @ts-nocheck
import { FileIcon } from "@/components/bs-icons/file";
import { LoadingIcon } from "@/components/bs-icons/loading";
import { SearchInput } from "@/components/common/input-search";
import FileSelect from "@/components/common/file-select";
import Tip from "@/components/common/tip";
import AutoPagination from "@/components/pagination/auto-pagination";
import ShadTooltip from "./ShadTooltipComponent";
import { useAuth } from "@/context/auth-provider";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { Button, Dialog, DialogContent, DialogHeader } from "@gce/ui";
import { delChunkApi, getFileBboxApi, getFilePathApi, getKnowledgeChunkApi, readFileByLibDatabase, updateChunkApi } from "../api";
import { useTable } from "@/hooks/use-table";
import { ArrowLeft, FileText } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate, useParams } from '@tanstack/react-router';
import useKnowledgeStore from '../useKnowledgeStore';
import ParagraphEdit from './ParagraphEdit';
import PreviewFile from './PreviewFile';
import PreviewParagraph from './PreviewParagraph';


export default function Paragraphs({ fileId, onBack }) {
  console.log('Props fileId:', fileId);

  const { t } = useTranslation('knowledge');
  const { id } = useParams({ from: '/_authenticated/space/resource/knowledge/$id' });
  const navigate = useNavigate();
  const location = useLocation();
  const { activeSpace } = useAuth();
  const { isEditable, selectedBbox } = useKnowledgeStore();
  const [hasInited, setHasInited] = useState(false);
  const [chunkSwitchTrigger, setChunkSwitchTrigger] = useState(0);
  // 状态管理（完全保留原始定义）
  const [selectedFileId, setSelectedFileId] = useState('');
  const [currentFile, setCurrentFile] = useState(null);
  const [fileUrl, setFileUrl] = useState('');
  const [chunks, setChunks] = useState([]);
  const [rawFiles, setRawFiles] = useState([]);
  const [metadataDialog, setMetadataDialog] = useState({
    open: false,
    file: null
  });
  const [paragraph, setParagraph] = useState({
    fileId: '',
    chunkId: '',
    parseType: '',
    isUns: false,
    show: false
  });
  const [selectError, setSelectError] = useState(null);
  const [isFetchingUrl, setIsFetchingUrl] = useState(false);
  const [partitions, setPartitions] = useState()
  // 引用（完全保留原始定义）
  const isLoadingFilesRef = useRef(false);
  const isMountedRef = useRef(true);
  const isChangingRef = useRef(false);
  const [isInitReady, setIsInitReady] = useState(false);
  const [previewUrl, setPreviewUrl] = useState()
  const [hasChunkBboxes, setHasChunkBboxes] = useState(false);
  const latestFileUrlRef = useRef('');
  const latestPreviewUrlRef = useRef('');
  const latestOriginalUrlRef = useRef('');
  const selectedChunkIndex = useKnowledgeStore((state) => state.selectedChunkIndex);
  const setSelectedBbox = useKnowledgeStore((state) => state.setSelectedBbox);
  useEffect(() => {
    // 切换chunk清空选中的高亮标注bbox
    setSelectedBbox([])
  }, [selectedChunkIndex])

  // 表格配置（完全保留原始逻辑）
  const {
    page,
    pageSize,
    data: datalist,
    total,
    loading,
    setPage,
    search,
    reload,
    setData
  } = useTable({
    unInitData: true,
    pageSize: 20,
    apiParams: {
      current: 1,
      size: 20,
      keyword: '',
      file_id: selectedFileId || undefined
    },
    apiFn: async (param) => {
      try {
        const response = await getKnowledgeChunkApi({
          knowledge_id: id,
          file_id: param.file_id || selectedFileId,
          page_size: param.size ?? 20,
          page_num: param.current ?? 1,
          keyword: param.keyword,
        }, activeSpace?.id);

        // 修复：解析 chunk_bboxes 并存储“是否非空”的布尔值
        let chunkBboxes = [];
        try {
          const firstChunk = response.data?.[0];
          if (firstChunk?.metadata?.bbox) {

            // 先判断bbox是否为空字符串
            if (typeof firstChunk.metadata.bbox === 'string' && JSON.parse(firstChunk?.metadata?.bbox).chunk_bboxes === '') {
              console.log('bbox为空字符串');
              chunkBboxes = [];
            } else {
              // 解析JSON
              const bboxObj = JSON.parse(firstChunk.metadata.bbox);
              chunkBboxes = bboxObj.chunk_bboxes || [];
            }
          }
        } catch (e) {
          console.error('解析 chunk_bboxes 失败:', e);
          chunkBboxes = [];
        }

        // 存储“是否非空数组”的布尔值（而非原始数组）
        const isBboxesNotEmpty = Array.isArray(chunkBboxes) && chunkBboxes.length > 0;
        setHasChunkBboxes(isBboxesNotEmpty);
        console.log('chunk_bboxes 是否非空:', isBboxesNotEmpty, '原始数据:', chunkBboxes);

        return {
          data: {
            content: response?.data || [],
            page: { total: response?.total || 0 }
          },
          error: null
        };
      } catch (error) {
        return {
          data: { content: [], page: { total: 0 } },
          error
        };
      }
    }
  });
  const refreshData = useCallback((compareFn, nextData) => {
    setData((list) =>
      list.map((item) => {
        if (compareFn(item)) {
          const patch = typeof nextData === 'function' ? nextData(item) : nextData;
          return { ...item, ...patch };
        }
        return item;
      })
    );
  }, [setData]);

  const [load, setLoad] = useState(true);
  const fetchFileUrl = useCallback(async (fileId) => {
    console.log('获取文件URL:', fileId);
    if (!fileId) return '';

    try {
      setIsFetchingUrl(true);
      const res = await getFilePathApi(fileId, activeSpace?.id);
      const pares = await getFileBboxApi(fileId, activeSpace?.id);
      setPartitions(pares || []);

      // 获取当前选中的文件信息
      const currentFile = rawFiles.find(f => String(f.id) === String(fileId));
      let finalUrl = '';
      let finalPreviewUrl = '';

      // 检查是否有有效的preview_url和original_url
      const hasPreviewUrl = typeof res.preview_url === 'string' && res.preview_url.trim() !== '';
      const hasOriginalUrl = typeof res.original_url === 'string' && res.original_url.trim() !== '';

      if (currentFile) {

        // 判断是否为UNS或LOCAL类型
        const isUnsOrLocal = currentFile.parse_type === "uns" || currentFile.parse_type === "local";


        if (isUnsOrLocal) {
          // UNS或LOCAL类型：根据bbox是否有效选择URL
          const isBboxesValid = hasChunkBboxes;
          const isBboxesEmpty = !hasChunkBboxes;
          if (!isBboxesEmpty && hasPreviewUrl) {
            // 有有效bbox且有preview_url → 使用preview_url
            finalUrl = res.preview_url.trim();
            finalPreviewUrl = res.preview_url.trim();
          } else {
            // 无有效bbox（为空数组/字符串）或无preview_url → 强制使用original_url
            finalUrl = hasOriginalUrl ? res.original_url.trim() : '';
            finalPreviewUrl = finalUrl;
          }
        } else {
          // 其他类型：优先使用preview_url，无则使用original_url
          if (hasPreviewUrl) {
            // 有preview_url → 优先使用
            finalUrl = res.preview_url.trim();
            finalPreviewUrl = res.preview_url.trim();
          } else {
            // 无preview_url → 使用original_url或备选URL
            finalUrl = hasOriginalUrl ? res.original_url.trim() : '';
            finalPreviewUrl = finalUrl;
          }
        }
      } else {
        // 如果没有找到当前文件，使用默认策略
        finalUrl = hasPreviewUrl ? res.preview_url.trim() : (hasOriginalUrl ? res.original_url.trim() : '');
        finalPreviewUrl = finalUrl;
      }

      if (finalUrl) {
        finalUrl = decodeURIComponent(finalUrl);
        finalPreviewUrl = decodeURIComponent(finalPreviewUrl);
        // 同时更新状态和ref（ref会同步生效）
        setFileUrl(finalUrl);
        setPreviewUrl(finalPreviewUrl);
        // 存储original_url到ref中
        latestOriginalUrlRef.current = hasOriginalUrl ? decodeURIComponent(res.original_url.trim()) : '';
        return finalUrl;
      } else {
        setFileUrl('');
        setPreviewUrl('');
        latestOriginalUrlRef.current = '';
        return '';
      }
    } catch (err) {
      console.error('获取文件URL失败:', err);
      setFileUrl('');
      setPreviewUrl('');
      setPartitions([]);
      latestOriginalUrlRef.current = '';
      return '';
    } finally {
      setIsFetchingUrl(false);
    }
  }, [rawFiles, hasChunkBboxes]);





  useEffect(() => {
    // 检查当前路径是否是adjust页面且没有有效的state数据
    if (location.pathname.startsWith('/space/resource/knowledge/adjust/') && !window.history.state?.isAdjustMode) {
      // 提取ID
      const adjustId = location.pathname.split('/')[5];
      if (adjustId) {
        // 重定向到对应的知识库页面
        navigate({
          to: '/space/resource/knowledge/$id',
          params: { id: String(adjustId) },
          replace: true
        });
      }
    }
  }, [location.pathname, navigate]);
  // 从datalist生成chunks（完全保留原始逻辑）
  useEffect(() => {
    if (!selectedFileId || !datalist.length) {
      setChunks([]);
      return;
    }

    const generatedChunks = datalist.map((item, index) => ({
      ...item,
      text: item.text || '',
      bbox: item.metadata?.bbox || {},
      activeLabels: {},
      chunkIndex: item.metadata?.chunk_index ?? index,
      page: item.metadata?.page || 0,
      metadata: item.metadata || {},
      imageParams: item.imageParams || [],
      imageParamMap: item.imageParamMap || {}
    }));

    setChunks(generatedChunks);
  }, [datalist, selectedFileId]);

  const handleFileChange = useCallback(async (newFileId) => {
    console.log('文件切换触发:', newFileId, '当前选中:', selectedFileId);

    // 强制类型转换，避免类型不匹配
    newFileId = String(newFileId);
    const currentId = String(selectedFileId);

    if (newFileId === currentId || !newFileId || rawFiles.length === 0) {
      return;
    }

    // 立即更新UI，避免闪烁
    const selectedFile = rawFiles.find(f => String(f.id) === newFileId);
    if (selectedFile) {
      console.log(selectedFile, fileUrl, previewUrl, 888);

      setCurrentFile({
        label: selectedFile.file_name || '',
        value: newFileId,
        id: selectedFile.id || '',
        name: selectedFile.file_name || '',
        size: selectedFile.size || 0,
        type: selectedFile.file_name?.split('.').pop() || '',
        filePath: fileUrl || previewUrl,
        suffix: selectedFile.file_name?.split('.').pop() || '',
        fileType: selectedFile.parse_type || 'unknown',
        fullData: selectedFile || {}
      });
      setSelectedFileId(newFileId);
    }

    isChangingRef.current = true;
    setSelectError(null);
    setIsFetchingUrl(true);
    setChunks([]);
    setFileUrl('');
    setPreviewUrl('');
    latestOriginalUrlRef.current = '';

    try {
      if (!selectedFile) throw new Error('未找到选中的文件');

      search({ file_id: newFileId });
      await fetchFileUrl(newFileId);
      setChunkSwitchTrigger(prev => prev + 1);
    } catch (err) {
      console.error('文件切换失败:', err);
      setSelectError(err.message || '文件切换失败');
    } finally {
      setIsFetchingUrl(false);
      isChangingRef.current = false;
      setLoad(false);
    }
  }, [rawFiles, fetchFileUrl, selectedFileId, search]);


  useEffect(() => {
    const loadFiles = async () => {
      if (isLoadingFilesRef.current || !isMountedRef.current) return;
      isLoadingFilesRef.current = true;

      try {
        const res = await readFileByLibDatabase({
          id,
          page: 1,
          pageSize: 4000,
          status: 2
        }, activeSpace?.id);

        const filesData = res?.data || [];
        setRawFiles(filesData);
        console.log('加载文件列表:', filesData);

        setIsInitReady(true);
        setHasInited(true); // 标记为已初始化
      } catch (err) {
        console.error('加载文件失败:', err);
        setSelectError('加载文件列表失败');
        setIsInitReady(true);
        setHasInited(true); // 即使失败也标记为已初始化
      } finally {
        isLoadingFilesRef.current = false;
      }
    };

    loadFiles();
    return () => { isMountedRef.current = false; };
  }, [id, activeSpace?.id]);


  useEffect(() => {
    // 核心修复：增加hasInited判断，防止切换后重复初始化
    if (rawFiles.length === 0 || !isInitReady || !isMountedRef.current || !hasInited) return;

    // 只有在首次加载时执行自动选中，切换后不执行
    if (!selectedFileId) {
      const targetFileId = fileId ? String(fileId) : String(rawFiles[0]?.id || '');
      console.log('目标文件ID（rawFiles就绪后）:', targetFileId);

      if (targetFileId) {
        handleFileChange(targetFileId);
      }
    }
  }, [rawFiles, isInitReady, fileId, handleFileChange, selectedFileId, hasInited]);

  // 处理分段修改
  const handleChunkChange = useCallback((chunkIndex, text) => {
    const chunkIndexPage = chunkIndex % pageSize;
    console.log('转换后的localIndex:', chunkIndexPage);

    // if(chunkIndex > 19){
    //     chunkIndexPage = chunkIndex % pageSize;
    // }
    const bbox = { chunk_bboxes: selectedBbox };

    // selectedBbox空数组时，使用safeChunks的bbox
    const targetChunk = chunks.find(chunk => chunk.chunkIndex === chunkIndex);
    const bboxStr = selectedBbox.length ? JSON.stringify(bbox) : targetChunk?.bbox;
    captureAndAlertRequestErrorHoc(updateChunkApi({
      knowledge_id: Number(id),
      file_id: Number(selectedFileId || currentFile?.id || ''),
      chunk_index: chunkIndex,
      text,
      bbox: bboxStr
    }, activeSpace?.id));

    setChunks(chunks => chunks.map(chunk =>
      chunk.chunkIndex === chunkIndex ? { ...chunk, bbox: bboxStr, text } : chunk
    ));

    refreshData(
      (item) => item?.metadata?.chunk_index === chunkIndex,
      (item) => ({ text, metadata: { ...item.metadata, bbox: bboxStr } })
    );
  }, [id, currentFile, refreshData, selectedBbox, chunks]);

  // 格式化文件列表（完全保留原始逻辑）
  const files = useMemo(() => {
    return (rawFiles || []).map(el => ({
      label: el?.file_name || '未命名文件',
      value: String(el?.id || ''),
      id: el?.id || '',
      name: el?.file_name || '',
      size: el?.size || 0,
      type: el?.file_name?.split('.').pop() || '',
      filePath: el?.object_name || '',
      suffix: el?.file_name?.split('.').pop() || '',
      fileType: el?.parse_type || 'unknown',
      fullData: el || {}
    }));
  }, [rawFiles]);

  // 生成安全的chunks数据（完全保留原始逻辑）
  const safeChunks = useMemo(() => {
    if (!selectedFileId || !datalist.length) return [];
    return (datalist || []).map((item, index) => ({
      text: item?.text || '',
      title: `分段${index + 1}`,
      chunkIndex: item?.metadata?.chunk_index || index,
      bbox: item?.metadata?.bbox
    }));
  }, [datalist, selectedFileId, chunkSwitchTrigger]);

  // 打开元数据弹窗（完全保留原始逻辑）
  const handleMetadataClick = useCallback(() => {
    if (currentFile?.fullData) {
      setMetadataDialog({
        open: true,
        file: currentFile.fullData
      });
    }
  }, [currentFile]);

  // 调整分段策略（完全保留原始逻辑）
  const handleAdjustSegmentation = useCallback(() => {
    const currentFileUrl = latestOriginalUrlRef.current; // 使用original_url而不是preview_url
    const currentPreviewUrl = latestPreviewUrlRef.current;

    navigate({
      to: '/space/resource/knowledge/adjust/$fileId',
      params: { fileId: String(id) },
      state: {
        skipToStep: 2,
        fileId: selectedFileId,
        fileData: {
          previewUrl: currentPreviewUrl,
          id: currentFile?.id,
          name: currentFile?.name,
          split_rule: currentFile?.split_rule || currentFile?.fullData?.split_rule,
          status: currentFile?.status,
          filePath: currentFileUrl || currentPreviewUrl,
          suffix: currentFile?.suffix,
          fileType: currentFile?.fileType,
        },
        isAdjustMode: true
      }
    });
  }, [id, selectedFileId, currentFile, navigate]);

  // 解析切分策略描述（完全保留原始逻辑）
  const splitRuleDesc = useCallback((file) => {
    if (!file.split_rule) return '';
    const suffix = file.file_name?.split('.').pop()?.toUpperCase() || '';
    try {
      const rule = JSON.parse(file.split_rule);
      const { excel_rule } = rule;

      // 处理Excel文件规则
      if (excel_rule && ['XLSX', 'XLS', 'CSV'].includes(suffix)) {
        return `每 ${excel_rule.slice_length} 行作为一个分段`;
      }

      // 处理分隔符规则
      const { separator, separator_rule } = rule;
      if (separator && separator_rule && separator.length === separator_rule.length) {
        const displayItems = separator.map((sep, index) => {
          // 核心修复：将实际换行符转换为可见的 \n 字符串
          const displaySep = sep
            .replace(/\n/g, '\\n')  // 替换换行符
            .replace(/\r/g, '\\r')  // 替换回车符（可选）
            .replace(/\t/g, '\\t'); // 替换制表符（可选）

          // 根据规则添加切割符号
          const prefix = separator_rule[index] === 'before' ? '✂️' : '';
          const suffix = separator_rule[index] === 'after' ? '✂️' : '';

          return `${prefix}${displaySep}${suffix}`;
        });
        return displayItems.join(', ');
      }
    } catch (e) {
      console.error('解析切分策略失败:', e);
    }

    // 解析失败时的兜底处理
    return file.split_rule
      .replace(/\n/g, '\\n')
      .replace(/\r/g, '\\r')
      .replace(/\t/g, '\\t');
  }, []);


  const handleDeleteChunk = useCallback((data) => {

    const updatedChunks = chunks.filter(chunk => chunk.chunkIndex !== data);
    setChunks(updatedChunks);

    // 清除选中的bbox（如果选中的是被删除的chunk）
    if (selectedChunkIndex === data) {
      setSelectedBbox([]);
    }

    captureAndAlertRequestErrorHoc(delChunkApi({
      knowledge_id: Number(id),
      file_id: selectedFileId || currentFile?.id || '',
      chunk_index: data || 0
    }, activeSpace?.id));

    reload();

  }, [
    id,
    reload,
    chunks,
    selectedFileId,
    currentFile?.id,
    setChunks,
    selectedChunkIndex, // 从store获取的选中chunkIndex
    setSelectedBbox     // 从store获取的set方法
  ]);
  // 格式化文件大小（完全保留原始逻辑）
  const formatFileSize = useCallback((bytes) => {
    if (bytes === 0) return '0 Bytes';

    // 定义单位转换边界（1024进制）
    const KB = 1024;
    const MB = KB * 1024;
    const GB = MB * 1024;

    // 根据文件大小选择合适的单位
    if (bytes < MB) {
      // 小于1024KB（1MB），使用KB
      return `${(bytes / KB).toFixed(2)} KB`;
    } else if (bytes < GB) {
      // 1024KB至1024MB之间，使用MB
      return `${(bytes / MB).toFixed(2)} MB`;
    } else {
      // 1024MB及以上，使用GB
      return `${(bytes / GB).toFixed(2)} GB`;
    }
  }, []);
  // 预览显示判断（完全保留原始逻辑）
  const isExcelFile = currentFile && ['xlsx', 'xls', 'csv'].includes(currentFile.suffix?.toLowerCase());
  const isPreviewVisible =
    isInitReady && // 新增：确保组件初始化完成，避免异步数据未加载
    !isExcelFile &&
    selectedFileId &&
    currentFile &&
    (previewUrl || fileUrl) && // 兼容 previewUrl 或 fileUrl 任一有值
    !isFetchingUrl;
  const isParagraphVisible = datalist.length > 0;

  // 布局类名计算（完全保留原始逻辑）
  const contentLayoutClass = useMemo(() => {
    const isSingleVisible = isPreviewVisible !== isParagraphVisible;
    const baseClass = "flex flex-1 min-h-0 overflow-hidden bg-background-main";
    return isSingleVisible ? `${baseClass} justify-center` : baseClass;
  }, [isPreviewVisible, isParagraphVisible]);
  useEffect(() => {
    latestFileUrlRef.current = fileUrl;
    latestPreviewUrlRef.current = previewUrl;
  }, [fileUrl, previewUrl]);
  // 渲染部分（完全保留原始样式，无任何修改）

  if (load) return <div className="absolute w-full h-full top-0 left-0 flex justify-center items-center z-10 bg-[rgba(255,255,255,0.6)] dark:bg-blur-shared">
    <LoadingIcon />
  </div>

  const adjustDisabled = true;

  return (
    <div className="relative flex flex-col h-full min-h-0 overflow-hidden">
      {/* 顶部导航栏 */}
      <div className="flex justify-between items-center px-4 pt-4 pb-4 shrink-0">
        <div className="min-w-72 max-w-[440px] flex items-center gap-2">
          <ShadTooltip content={t('back')} side="top">
            <button
              className="w-[36px] max-h-[36px]"
              onClick={onBack}
            >
              <ArrowLeft className="size-5 hover:text-accent-foreground" />
            </button>
          </ShadTooltip>
          <div className="relative">
            <FileSelect
              files={files}
              value={selectedFileId}
              onChange={(value) => handleFileChange(value)}
              placeholder={t('selectFile')}
              searchPlaceholder={t('搜索文件')}
            />
            {selectError && (
              <p className="absolute text-sm text-red-500 mt-1">{selectError}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="w-60">
            <SearchInput
              placeholder={t('searchSegments')}
              onChange={(e) => search({ keyword: e.target.value })}
              disabled={!selectedFileId}
            />
          </div>
          <Button variant="outline" onClick={handleMetadataClick} className="px-4 whitespace-nowrap">
            {t('元数据')}
          </Button>
          <Tip content={adjustDisabled ? '暂不支持调整分段策略' : (!isEditable && '暂无操作权限')} side='top'>
            <Button
              disabled={adjustDisabled || !isEditable}
              onClick={handleAdjustSegmentation}
              className={`px-4 whitespace-nowrap disabled:pointer-events-auto`}>
              {t('调整分段策略')}
            </Button>
          </Tip>
        </div>
      </div>

      {/* 主要内容区 */}
      <div className={contentLayoutClass}>
        {/* 预览组件 - 修复显示问题 */}
        {isPreviewVisible ? (
          <div className={`flex min-h-0 overflow-hidden ${isParagraphVisible ? 'flex-1' : 'w-full max-w-4xl'}`}>
            <PreviewFile
              rawFiles={rawFiles}
              key={selectedFileId}
              partitions={partitions}
              previewUrl={previewUrl}
              urlState={{ load: !isFetchingUrl, url: previewUrl || fileUrl }}
              file={currentFile}
              chunks={chunks}
              setChunks={setChunks}
              edit
              containerClassName="flex flex-col flex-1 min-h-0 w-full"
              scrollClassName="flex-1 min-h-0"
            />
          </div>
        ) : (
          !isParagraphVisible && (
            <div className="flex justify-center items-center h-[400px] text-gray-500 bg-gray-50 rounded-sm w-full max-w-4xl">
              <FileIcon className="size-8 mb-3 opacity-50" />
              <p className="text-lg font-medium">{t('文件无法预览')}</p>
            </div>
          )
        )}

        {/* 分段组件 */}
        {isParagraphVisible ? (
          <div className={`flex min-h-0 overflow-hidden ${isPreviewVisible ? 'flex-1' : 'w-full max-w-3xl'}`}>
            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex justify-center items-stretch relative text-sm gap-2 p-2 pt-0 flex-1 min-h-0">
                <PreviewParagraph
                  key={`preview-${selectedFileId}-${chunkSwitchTrigger}`}
                  fileId={selectedFileId}
                  previewCount={datalist.length}
                  edit={isEditable}
                  containerClassName="flex-1 min-h-0 w-full"
                  className="flex-1 min-h-0 pb-6"
                  fileSuffix={currentFile?.suffix || ''}
                  loading={loading}
                  chunks={chunks}
                  onDel={handleDeleteChunk}
                  onChange={handleChunkChange}
                />
              </div>
            </div>
          </div>
        ) : (
          !isPreviewVisible && (
            <div className="flex justify-center items-center flex-col h-[400px] text-gray-500 bg-gray-50 rounded-sm w-full max-w-4xl">
              <FileText className="size-8 mb-3 opacity-50" />
              <p className="text-lg font-medium">{t('无分段数据')}</p>
            </div>
          )
        )}
      </div>
      {/* 分页 */}
      <div className="py-2 shrink-0">
        <AutoPagination
          className="justify-end"
          page={page}
          pageSize={pageSize}
          total={total}
          showJumpInput={false}
          onChange={(nextPage) => setPage(nextPage, pageSize)}
          disabled={!selectedFileId}
        />
      </div>

      {/* 元数据弹窗 */}
      <Dialog open={metadataDialog.open} onOpenChange={(open) => setMetadataDialog(prev => ({ ...prev, open }))}>
        <DialogContent className="sm:max-w-[625px]">
          <DialogHeader>
            <h3 className="text-lg font-semibold">{t('文档元数据')}</h3>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-2">
              {[
                {
                  label: t('文件名称'),
                  value: metadataDialog.file?.file_name,
                  isFileName: true
                },
                { label: t('原始文件大小'), value: metadataDialog.file?.file_size ? formatFileSize(metadataDialog.file.file_size) : null },
                {
                  label: t('创建时间'),
                  value: metadataDialog.file?.create_time ? metadataDialog.file.create_time.replace('T', ' ') : null
                },
                {
                  label: t('更新时间'),
                  value: metadataDialog.file?.update_time ? metadataDialog.file.update_time.replace('T', ' ') : null
                },
                {
                  label: t('切分策略'),
                  value: metadataDialog.file ? splitRuleDesc(metadataDialog.file) : null
                },
                { label: t('全文摘要'), value: metadataDialog.file?.title }
              ].map((item, index) => (
                item.value && (
                  <div key={index} className="grid grid-cols-4 gap-4 items-center">
                    <span className="text-sm text-muted-foreground col-span-1">{item.label}</span>
                    <span className={`col-span-3 text-sm ${item.isFileName ? 'truncate max-w-full' : ''}`}>
                      {item.value || t('none')}
                    </span>
                  </div>
                )
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 分段编辑弹窗 */}
      <Dialog open={paragraph.show} onOpenChange={(show) => setParagraph(prev => ({ ...prev, show }))}>
        <DialogContent close={false} className='size-full max-w-full sm:rounded-none p-0 border-none'>
          <ParagraphEdit
            edit={isEditable}
            fileId={paragraph.fileId}
            chunkId={paragraph.chunkId}
            isUns={paragraph.isUns || ['etl4lm', 'un_etl4lm'].includes(paragraph.parseType)}
            parseType={paragraph.parseType}
            onClose={() => setParagraph(prev => ({ ...prev, show: false }))}
            onChange={(value) => refreshData(
              (item) => item?.metadata?.chunk_index === paragraph.chunkId,
              { text: value }
            )}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
