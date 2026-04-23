// @ts-nocheck
import { LoadingIcon } from "@/components/bs-icons/loading";
import Tip from "@/components/common/tip";
import { locationContext } from "@/contexts/locationContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import MessageMarkDown from "@/features/space/build/flow/FlowChat/MessageMarkDown";
import { Button } from "@gce/ui";
import { debounce } from "lodash-es";
import { CircleX, FileCode, LocateFixed } from "lucide-react";
import { forwardRef, useCallback, useContext, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import AceEditor from "react-ace";
import Vditor from 'vditor';
import 'vditor/dist/index.css';
import { downloadKnowledgeChunkImageBlob } from "../api";
import useKnowledgeStore from "../useKnowledgeStore";
import { vditorCdn } from "../vditor-assets";

export const MarkdownView = ({ noHead = false, data, resolveImage = undefined }) => {
  const { t } = useTranslation('knowledge')

  return <div className="p-4 bg-white rounded-sm shadow-sm border border-gray-200 hover:shadow-md hover:border-primary transition-shadow w-full">
    {!noHead && <p className="text-sm text-gray-500 flex gap-2 mb-1">
      <span>{t('segmentIndex', { index: data.chunkIndex + 1 })}</span>
      <span>-</span>
      <span>{t('charCount', { count: data.text.length })}</span>
    </p>}
    <MessageMarkDown
      message={data.text}
      imageParamMap={data.imageParamMap}
      resolveImage={resolveImage}
    />
  </div>
}

// 原始编辑
const AceEditorCom = ({ markdown, hidden, onChange, onBlur }) => {
  if (hidden) return null

  return <AceEditor
    value={markdown || ''}
    mode="markdown"
    theme={"github"}
    highlightActiveLine={false}
    showPrintMargin={false}
    fontSize={14}
    showGutter={false}
    enableLiveAutocompletion
    name="CodeEditor"
    onChange={onChange}
    onBlur={(e) => onBlur(markdown, () => {
      // 为空时恢复上一次数据
    })}
    onValidate={(e) => console.error('ace validate :>> ', e)}
    className="h-full w-full min-h-80 text-gray-500"
  />
}

// 预览编辑
const VditorEditor = forwardRef(({ defalutValue, hidden, onBlur, onChange, imageParamMap, resolveImage }, ref) => {
  const vditorRef = useRef(null);
  const readyRef = useRef(false); // 保证vditor初始化完成后,再调用实例方法,否则报错 Cannot read properties of undefined (reading 'currentMode')
  const valurCacheRef = useRef('');
  const domRef = useRef(null);
  const imageParamMapRef = useRef(imageParamMap);
  const resolveImageRef = useRef(resolveImage);

  // 处理hook  blur闭包
  const blurRef = useRef(onBlur);
  blurRef.current = onBlur;
  imageParamMapRef.current = imageParamMap;
  resolveImageRef.current = resolveImage;

  const resolvePreviewImages = useCallback(() => {
    const imageMap = imageParamMapRef.current;
    const resolver = resolveImageRef.current;
    const container = domRef.current;
    if (!container || !imageMap || !resolver) return;

    const findImageParam = (src) => {
      if (!src) return null;

      const candidates = [src];
      const noOrigin = src.replace(/^https?:\/\/[^/]+/i, '');
      if (noOrigin) candidates.push(noOrigin);
      if (noOrigin && !noOrigin.startsWith('/')) candidates.push(`/${noOrigin}`);

      try {
        const parsed = new URL(src, window.location.origin);
        if (parsed.pathname) candidates.push(parsed.pathname);
      } catch (_) {
        // ignore invalid url
      }

      candidates.push(decodeURIComponent(src));
      if (noOrigin) candidates.push(decodeURIComponent(noOrigin));

      const tested = new Set();
      for (const key of candidates) {
        if (!key || tested.has(key)) continue;
        tested.add(key);
        if (imageMap[key]) {
          return { key, value: imageMap[key] };
        }
      }
      return null;
    };

    const images = container.querySelectorAll('img');
    images.forEach((imageNode) => {
      const currentSrc = imageNode.dataset.originSrc || imageNode.getAttribute('src');
      const matchResult = findImageParam(currentSrc);
      if (!matchResult) return;

      const resolvedSrc = imageNode.dataset.resolvedSrc;
      if (resolvedSrc && imageNode.getAttribute('src') === resolvedSrc) return;

      resolver(matchResult.value)
        .then((blobUrl) => {
          if (!blobUrl || !imageNode.isConnected) return;
          imageNode.dataset.originSrc = matchResult.key;
          imageNode.dataset.resolvedSrc = blobUrl;
          imageNode.setAttribute('src', blobUrl);
        })
        .catch(() => undefined);
    });
  }, []);

  const scheduleResolvePreviewImages = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      resolvePreviewImages();
    });
  }, [resolvePreviewImages]);

  useEffect(() => {
    // console.log('markdown :>> ', markdown);
    const processedMarkdown = defalutValue
      .replace(/^( {4,})/gm, '   ')
    if (!hidden && vditorRef.current && readyRef.current) {
      vditorRef.current.setValue(processedMarkdown);
      scheduleResolvePreviewImages();
    } else {
      valurCacheRef.current = processedMarkdown;
    }
  }, [hidden, scheduleResolvePreviewImages])

  useImperativeHandle(ref, () => ({
    setValue(val) {
      const processedMarkdown = val.replace(/^( {4,})/gm, '   ')
      if (readyRef.current) {
        vditorRef.current?.setValue(processedMarkdown)
        scheduleResolvePreviewImages();
      } else {
        valurCacheRef.current = processedMarkdown;
      }
    }
  }), [scheduleResolvePreviewImages])

  useEffect(() => {
    vditorRef.current = new Vditor(domRef.current, {
      cdn: vditorCdn,
      height: '100%',
      toolbarConfig: {
        hide: true,
        pin: true,
      },
      mode: 'ir',  // 'sv' for split view, 'ir' for instant rendering
      preview: {
        hljs: {
          style: ''
        },
        markdown: {
          toc: true,
          mark: true,
        },
        math: {
          "inlineDigit": true
        }
      },
      cache: {
        enable: false,
      },
      after: () => {
        console.log('Vditor is ready');
        readyRef.current = true;

        if (valurCacheRef.current) {
          vditorRef.current?.setValue(valurCacheRef.current);
        }
        scheduleResolvePreviewImages();
        // vditorRef.current.disabled();
      },
      // input: onChange, // 有延时
      blur: () => {
        const value = vditorRef.current?.getValue()
        blurRef.current(
          value,
          () => {
            // 还原
            const processedMarkdown = defalutValue.replace(/^( {4,})/gm, '   ')
            vditorRef.current?.setValue(processedMarkdown);
          }
        );
        onChange(value);
        scheduleResolvePreviewImages();
      },
    });

    return () => {
      // 1. 校验实例存在 + 初始化完成 + DOM节点存在
      if (vditorRef.current && readyRef.current && domRef.current) {
        try {
          vditorRef.current.destroy(); // 仅在安全状态下执行销毁
        } catch (error) {
          console.warn('Vditor destroy error:', error); // 捕获异常避免阻断流程
        }
      }
      // 2. 清空引用，释放内存
      vditorRef.current = null;
      readyRef.current = false;
    };
  }, []);

  useEffect(() => {
    const container = domRef.current;
    if (!container) return;
    const observer = new MutationObserver(() => {
      scheduleResolvePreviewImages();
    });
    observer.observe(container, { subtree: true, childList: true });
    scheduleResolvePreviewImages();
    return () => observer.disconnect();
  }, [scheduleResolvePreviewImages]);

  return <div ref={domRef} className={`${hidden ? 'hidden' : ''} overflow-y-auto border-none file-vditor`}></div>;
});

const EditMarkdown = ({ data, active, oneLeft, fileSuffix, onClick, onDel, onChange, onPositionClick, imageParamMap, resolveImage }) => {

  const [edit, setEdit] = useState(false); // 编辑原始格式
  const { appConfig } = useContext(locationContext)
  const { t } = useTranslation('knowledge')

  const [value, setValue] = useState(data.text) // 不支持动态更新,更新文本请重新创建该组件
  const setDebounceValue = useCallback(debounce((value) => {
    setValue(value)
  }, 30), [setValue])
  // 强制覆盖chunk
  const needCoverData = useKnowledgeStore((state) => state.needCoverData);
  const vditorRef = useRef(null);
  useEffect(() => {
    const { index, txt } = needCoverData
    if (data.chunkIndex === index) {
      vditorRef.current.setValue(txt)
      onChange(data.chunkIndex, txt)
    }
  }, [needCoverData])

  const { message } = useToast()
  const handleBlur = (newValue, restore) => {
    if (!value.trim() || newValue.trim() === '') {
      setValue(data.text)
      restore?.()
      return message({
        variant: 'error',
        title: t('operationFailed'),
        description: t('segmentContentEmpty'),
      })
    }

    if (data.text === newValue) return // 无需保存
    onChange(data.chunkIndex, newValue)
  }

  return <div
    className={cn("group p-4 py-3 bg-white rounded-sm shadow-sm border border-gray-200 hover:shadow-md hover:border-primary transition-shadow w-full",
      active && 'border-primary')
    }
    onClick={(e) => {
      e.stopPropagation()
      onClick(data.chunkIndex)
    }}
  >
    <div className="text-sm text-gray-500 flex gap-2 justify-between mb-1">
      <div className="flex gap-2 items-center">
        <span>{t('segmentIndex', { index: data.chunkIndex + 1 })}</span>
        <span>-</span>
        <span>{t('charCount', { count: data.text.length })}</span>
        <div className="flex gap-2 justify-center items-center">
          {
            fileSuffix === 'pdf' && appConfig.enableEtl4lm && <Tip content={t('tipLocateOriginal')} side={"top"}  >
              <Button
                size="icon"
                variant="ghost"
                className={cn("size-6 text-primary opacity-0 group-hover:opacity-100")}
                onClick={onPositionClick}
              ><LocateFixed size={18} /></Button>
            </Tip>
          }
          {edit
            ? <div
              className={cn("size-6 text-primary flex justify-center items-center rounded-sm cursor-pointer opacity-0 group-hover:opacity-100", edit && 'bg-primary text-gray-50')}
              onClick={() => setEdit(!edit)}><FileCode size={18} /></div>
            : <Tip content={t('tipEditMarkdown')} side={"top"}  >
              <div
                className={cn("size-6 text-primary flex justify-center items-center rounded-sm cursor-pointer opacity-0 group-hover:opacity-100", edit && 'bg-primary text-gray-50')}
                onClick={() => setEdit(!edit)}><FileCode size={18} /></div>
            </Tip>}
        </div>
      </div>
      {!oneLeft &&
        <Tip content={t('tipDeleteSegment')} side={"top"}  >
          <Button
            size="icon"
            variant="ghost"
            className={cn("size-6 text-primary opacity-0 group-hover:opacity-100")}
            onClick={() => onDel(data.chunkIndex, data.text)}
          ><CircleX size={18} /></Button>
        </Tip>
      }
    </div>

    {/* 所见即所得Markdown编辑器 */}
    <VditorEditor
      ref={vditorRef}
      hidden={edit}
      defalutValue={value}
      onChange={setDebounceValue}
      onBlur={handleBlur}
      imageParamMap={imageParamMap}
      resolveImage={resolveImage}
    />
    {/* 普通Markdown编辑器 */}
    <AceEditorCom hidden={!edit} markdown={value} onChange={setDebounceValue} onBlur={handleBlur} />
  </div>
}

// 分段结果列表
export default function PreviewParagraph({ fileId, previewCount, edit, fileSuffix, loading, chunks, className, containerClassName, onDel, onChange }) {
  const containerRef = useRef(null);
  const [visibleItems, setVisibleItems] = useState(10); // 初始加载数量
  const loadingRef = useRef(false);
  const imageUrlCacheRef = useRef(new Map());
  const imagePendingRef = useRef(new Map());
  // 选中的分段
  const selectedChunkIndex = useKnowledgeStore((state) => state.selectedChunkIndex);
  const setSelectedChunkIndex = useKnowledgeStore((state) => state.setSelectedChunkIndex);
  const setSelectedChunkDistanceFactor = useKnowledgeStore(
    (state) => state.setSelectedChunkDistanceFactor
  );

  const resolveImage = useCallback(async (imageParam) => {
    const space_id = Number(imageParam?.space_id);
    const knowledge_id = Number(imageParam?.knowledge_id);
    const file_name = imageParam?.file_name;

    if (!file_name || !Number.isFinite(space_id) || !Number.isFinite(knowledge_id)) {
      return undefined;
    }

    const cacheKey = `${space_id}|${knowledge_id}|${file_name}`;
    const cacheHit = imageUrlCacheRef.current.get(cacheKey);
    if (cacheHit) return cacheHit;

    const pendingHit = imagePendingRef.current.get(cacheKey);
    if (pendingHit) return pendingHit;

    const request = downloadKnowledgeChunkImageBlob({
      space_id,
      knowledge_id,
      file_name,
    })
      .then((blob) => {
        if (!(blob instanceof Blob)) return undefined;
        const objectUrl = URL.createObjectURL(blob);
        imageUrlCacheRef.current.set(cacheKey, objectUrl);
        return objectUrl;
      })
      .catch(() => undefined)
      .finally(() => {
        imagePendingRef.current.delete(cacheKey);
      });

    imagePendingRef.current.set(cacheKey, request);
    return request;
  }, []);

  useEffect(() => {
    const pendingMap = imagePendingRef.current;
    const urlCache = imageUrlCacheRef.current;
    return () => {
      pendingMap.clear();
      urlCache.forEach((url) => URL.revokeObjectURL(url));
      urlCache.clear();
    };
  }, []);

  useEffect(() => {
    const fun = () => setSelectedChunkIndex(-1) // 失焦
    document.addEventListener('click', fun)
    return () => document.removeEventListener('click', fun)
  }, [])

  useEffect(() => {
    // 1. 重置懒加载计数（避免显示旧文件的前 N 项）
    setVisibleItems(10);
    // 2. 重置选中的分段（避免跨文件选中旧分段）
    setSelectedChunkIndex(-1);
    // 3. 重置滚动位置（避免新文件显示旧文件的滚动位置）
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
  }, [fileId, setSelectedChunkIndex]);

  // 懒加载逻辑
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    setVisibleItems(10)

    const handleScroll = () => {
      if (
        !loadingRef.current &&
        container.scrollHeight - container.scrollTop <= container.clientHeight + 100
      ) {
        loadingRef.current = true;
        setVisibleItems(prev => Math.min(prev + 10, chunks.length));
        setTimeout(() => { loadingRef.current = false }, 300);
      }
    };
    container.addEventListener('scroll', handleScroll);
    return () => container.removeEventListener('scroll', handleScroll);
  }, [chunks.length]);

  return <div className={cn("pt-3 relative w-full flex flex-col min-h-0", containerClassName)}>
    {loading && (
      <div className="absolute left-0 top-0 z-10 flex h-full w-full items-center justify-center bg-[rgba(255,255,255,0.6)] dark:bg-blur-shared">
        <LoadingIcon />
      </div>
    )}
    <div ref={containerRef} className={cn("flex-1 min-h-0 overflow-y-auto", className)}
      style={{ scrollbarWidth: 'thin' }}
    >
      <div className="space-y-6">
        {chunks.slice(0, visibleItems).map((chunk, index) => {
          const chunkKey = `${fileId ?? 'file'}-${chunk?.chunkIndex ?? chunk?.metadata?.chunk_index ?? chunk?.id ?? 'idx'}-${index}`
          return (
            edit
              ? <EditMarkdown
                key={chunkKey}
                data={chunk}
                fileSuffix={fileSuffix}
                active={selectedChunkIndex === chunk.chunkIndex}
                onClick={setSelectedChunkIndex}
                onPositionClick={setSelectedChunkDistanceFactor}
                oneLeft={chunks.length === 1}
                onDel={onDel}
                onChange={onChange}
                imageParamMap={chunk?.imageParamMap}
                resolveImage={resolveImage}
              />
              : <MarkdownView key={chunkKey} data={chunk} resolveImage={resolveImage} />
          )
        })}
        {!(chunks.length || loading) && <div className="p-4 bg-white rounded-sm shadow-sm border border-gray-200 hover:shadow-md hover:border-primary transition-shadow text-sm text-gray-500 flex gap-2 mb-1"
        >无解析结果</div>}
      </div>
    </div>
  </div>
};
