import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, Button } from "@gce/ui";
import { downloadFile } from "@/lib/utils";
import { Check, ChevronsRightIcon, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode, type MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "react-i18next";
import useFlowStore from "../flowStore";
import NodeLogo from "./NodeLogo";
import { ResultText } from "./RunTest";
import { LoadIcon } from "@/components/bs-icons/loading";
import type { WorkflowNode } from "../flow";

const enum Status {
  normal = 'normal',
  loading = 'loading',
  success = 'success',
  error = 'error'
}

type LogValueType = 'file' | 'variable' | 'param' | string;

type LogRawItem = {
  key: string;
  type: LogValueType;
  value: string;
};

type LogValue = {
  type: LogValueType;
  label: string;
  value: string;
};

type LogDisplayItem = {
  label: string;
  type: LogValueType;
  value: string;
};

type LogRun = LogDisplayItem[];

type NodeLogEventDetail = {
  nodeId: string;
  action: Status;
  data?: LogRawItem[][];
};

// 日志组件
export default function RunLog({ node, children }: { node: WorkflowNode; children: ReactNode }) {
  const [state, setState] = useState<Status>(Status.normal)
  const setRunCache = useFlowStore(state => state.setRunCache) // 缓存TODO
  const [data, setData] = useState<LogRun[]>([])
  const { t } = useTranslation('flow')
  // 订阅日志事件
  useEffect(() => {
    const buildData = (data?: LogRawItem[]): LogRun | undefined => {
      if (data) {
        /**
         * newData
         * key: {type, value}
         * "current_time": {type: "param", value: "2023-11-20 16:00:00"}
         */
        const newData = data.reduce((res, item) => {
          if (['file', 'variable'].includes(item.type)) {
            const key = item.key.split('.')
            res.set(key[key.length - 1], { type: item.type, label: '', value: item.value } as LogValue);
          } else {
            res.set(item.key, { type: item.type, label: '', value: item.value } as LogValue);
          }
          return res;
        }, new Map<string, LogValue>()); // 使用 Map 保持插入顺序

        const hasKeys: string[] = [];
        const isFormInputNode = node.type === 'input' && node.tab?.value === 'form_input'
        // 根据node params替换newData的key值 替换为name
        node.group_params.forEach(group => {
          group.params.forEach(param => {
            // 尝试去value中匹配 (input-form; preset-quesitons)
            if (Array.isArray(param.value) && param.value.some(el => newData.has(el.key))) {
              (param.value as Array<{ key: string; label?: string }>).forEach(value => {
                const entry = newData.get(value.key);
                if (!entry) return;
                entry.label = value.label || value.key;
                hasKeys.push(value.key);
              });
            } else if (newData.has(param.key)) {
              if (param.hidden) return newData.delete(param.key);
              const entry = newData.get(param.key);
              if (entry) {
                entry.label = param.label || param.key;
              }
              hasKeys.push(param.key);
            } else if (param.key === 'tool_list') {
              // tool
              (param.value as Array<{ tool_key: string; label: string }>).some(p => {
                const entry = newData.get(p.tool_key);
                if (!entry) return false;
                entry.label = p.label;
                hasKeys.push(p.tool_key);
                return true;
              });
            } else if (isFormInputNode && param.key === 'form_input') {
              (param.value as Array<{ file_type?: string; image_file?: string }>).forEach(value => {
                if (value.file_type === 'file' && value.image_file) {
                  newData.delete(value.image_file);
                }
              })
            }
          });
        });

        return Array.from(newData.entries()).map(([key, value]) => ({
          label: ['file', 'variable'].includes(value.type) && !key.startsWith('output_') ? key : value.label || key,
          type: value.type,
          value: value.value,
        }))
      }
    }

    const onNodeLogEvent = (event: Event) => {
      const { nodeId, action, data } = (event as CustomEvent<NodeLogEventDetail>).detail
      if (nodeId !== node.id && nodeId !== '*') return
      if (data) {
        const nextData = data
          .map(d => buildData(d))
          .filter((item): item is LogRun => !!item);
        setData(nextData)
      }
      setState(action)
    }
    window.addEventListener('nodeLogEvent', onNodeLogEvent)
    return () => {
      window.removeEventListener('nodeLogEvent', onNodeLogEvent)
    }
  }, [])

  const noLog = useMemo(() => {
    return ['report', 'end'].includes(node.type)
  }, [node])

  if (state === Status.normal) return children;

  if (state === Status.loading) return (
    <div className='atai-node-top flex items-center'>
      <LoadIcon className="text-primary mr-2" />
      <span className='text-sm text-primary'>{t('running')}</span>
    </div>
  );

  if (state === Status.success) return (
    <div className='atai-node-top flex justify-between bg-success/10'>
      <div className='flex items-center gap-2 text-sm'>
        <div className='flex h-4 w-4 items-center justify-center rounded-full bg-success text-white'><Check size={14} /></div>
        <span>{t('runSuccess')}</span>
      </div>
      {!noLog && <Log type={node.type} name={node.name} data={data} />}
    </div>
  );

  return (
    <div className='atai-node-top flex justify-between bg-error/10'>
      <div className='flex items-center gap-2 text-sm'>
        <div className='flex h-4 w-4 items-center justify-center rounded-full bg-error text-white'><X size={14} /></div>
        <span>{t('runFailed')}</span>
      </div>
      {!noLog && <Log type={node.type} name={node.name} data={data} />}
    </div>
  );
};


// 日志模板
const Log = ({ type, name, data }: { type: string; name: string; data: LogRun[] }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const { t } = useTranslation('flow')
  const [currentIndex, setCurrentIndex] = useState(0)
  // key
  const currentData = useMemo<LogRun>(() => data[currentIndex] || [], [data, currentIndex])

  const handleClickOutside = (event: MouseEvent) => {
    if (ref.current && !ref.current.contains(event.target as Node)) {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (open) {
      document.addEventListener("click", handleClickOutside);
    } else {
      document.removeEventListener("click", handleClickOutside);
    }
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <div
        className="flex items-center text-primary text-sm cursor-pointer"
        onClick={() => setOpen(!open)}
      >
        <span><span>{t('viewLogs')}</span></span>
        <span>
          <ChevronsRightIcon size={18} />
        </span>
      </div>
      {open && (
        <div className="absolute top-0 left-full z-10 w-96 rounded-sm border border-border bg-background-main-content p-2 shadow-lg">
          <div className="flex justify-between items-center mb-2">
            <div className="relative z-10 flex gap-2">
              <NodeLogo type={type} colorStr={name} />
              <span className="truncate block">{name}</span>
            </div>
            <X size={18} className="cursor-pointer" onClick={() => setOpen(false)} />
          </div>
          {data.length > 1 && <div className="mb-2">
            <Select value={currentIndex + ""} onValueChange={(val => setCurrentIndex(Number(val)))}>
              <SelectTrigger className="w-[180px]">
                {/* <SelectValue /> */}
                <span>第 {currentIndex + 1} 轮运行结果</span>
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {
                    data.map((_, index) => <SelectItem key={index} value={index + ""}>第 {index + 1} 轮运行结果</SelectItem>)
                  }
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>}
          <div className="">
            {currentData.map((item) => item.type === 'file' ?
              <ResultFile title={item.label} name={name} fileUrl={item.value} key={item.label + currentIndex} />
              : <ResultText title={item.label} value={item.value} key={item.label + currentIndex} />)}
          </div>
        </div>
      )}
    </div>
  );
};

// 下载文件
export const ResultFile = ({ title, name, fileUrl }: { title: string, name: string, fileUrl: string }) => {
  const { t } = useTranslation('flow');
  const { flow } = useFlowStore();

  const handleDownload = (_event: ReactMouseEvent<HTMLButtonElement>) => {
    if (!flow) return;
    downloadFile(fileUrl, `${flow.name}_${name}_${t('retrievalResult')}`)
  }

  return <div className="mb-2 rounded-sm border border-border bg-background-main-content text-sm shadow-sm">
    <div className="border-b px-2 flex justify-between items-center">
      <p>{title}</p>
    </div>
    <textarea defaultValue={t('retrievalResultTooLong')} disabled className="block h-12 w-full bg-layout p-2 text-muted-foreground" />
    <Button onClick={handleDownload} className="h-6 mt-2">{t('downloadFullContent')}</Button>
  </div>
}
