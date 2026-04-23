// @ts-nocheck
import { Link, useParams } from "@tanstack/react-router";
import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@gce/ui";

import { FileIcon } from "@/components/bs-icons/file";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { truncateString } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import { Filter, RotateCw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { deleteFile, readFileByLibDatabase, retryKnowledgeFileApi } from "../api";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { useTable } from "@/hooks/use-table";
import useKnowledgeStore from "../useKnowledgeStore";
import Tip from "@/components/common/tip";
import { MetadataManagementDialog } from "./MetadataManagementDialog";
import { useAuth } from "@/context/auth-provider";
import Table from "@/components/table";
import { TableLayout } from "@/components/table/table-layout";
import type { TableColumn } from "@/components/table/type";
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search";

type FilesProps = {
  onPreview: (fileId: number | string) => void;
};

export default function Files({ onPreview }: FilesProps) {
  const { t } = useTranslation('knowledge')
  const { id } = useParams({ from: '/_authenticated/space/resource/knowledge/$id' })
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { message } = useToast()

  const { isEditable, setEditable } = useKnowledgeStore();
  const [dialogOpen, setDialogOpen] = useState(false)
  const {
    data: datalist,
    loading,
    loaded,
    pagination,
    search,
    reload,
    reset
  } = useTable({
    pageSize: 20,
    apiParams: {
      current: 1,
      size: 20,
      keyword: '',
      status: []
    },
    apiFn: async (params) => {
      try {
        const res: any = await readFileByLibDatabase(
          {
            id,
            page: params.page ?? params.current ?? 1,
            pageSize: params.size ?? 20,
            name: params.keyword,
            status: params.status ?? []
          },
          activeSpace?.id
        );
        setEditable(res?.writeable);
        return {
          data: {
            content: res?.data || [],
            page: { total: res?.total || 0 }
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
  // 存储完整文件对象（保留所有原始参数）
  const [selectedFileObjs, setSelectedFileObjs] = useState<Array<Record<string, any>>>([]);

  // 其他原有状态
  const [selectedFilters, setSelectedFilters] = useState<number[]>([]);
  const [tempFilters, setTempFilters] = useState<number[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // 解析中轮巡
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (datalist.some(el => el.status === 1)) {
      timerRef.current = setTimeout(() => {
        reload()
      }, 5000)
      return () => {
        if (timerRef.current) clearTimeout(timerRef.current)
      }
    }
  }, [datalist])

  const applyFilters = () => {
    setSelectedFilters([...tempFilters]);
    const params: any = {};
    if (tempFilters.length > 0) {
      params.status = tempFilters;
    } else {
      params.status = [];
    }

    search(params);
    setIsFilterOpen(false);
    setSelectedFileObjs([]);
  };

  const resetFilters = () => {
    const emptyFilters: number[] = [];
    setTempFilters(emptyFilters);
    setSelectedFilters(emptyFilters);
    search({ status: [] });
    setIsFilterOpen(false);
    setSelectedFileObjs([]);
  };

  const handleDelete = (fileId: number | string) => {
    confirm({
      title: t('prompt'),
      desc: t('confirmDeleteFile'),
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(
          deleteFile({ file_id: Number(fileId), knowledge_id: Number(id) }, activeSpace?.id).then(() => {
            reload()
            setSelectedFileObjs(prev => prev.filter(file => file.id !== fileId));
          })
        )
      },
    })
  }

  // 重试解析（保留原始文件参数结构）
  const handleRetry = (files: any[]) => {
    captureAndAlertRequestErrorHoc(retryKnowledgeFileApi({
      knowledge_id: Number(id),
      file_objs: files
    }, activeSpace?.id).then(() => {
      reload()
    }))
  }

  const handleRowSelectionChange = (rows: Array<Record<string, any>>) => {
    const currentPageIds = new Set(datalist.map(file => String(file.id)));
    setSelectedFileObjs(prev => {
      const nextMap = new Map(prev.map(item => [String(item.id), item]));
      currentPageIds.forEach((id) => nextMap.delete(id));
      rows.forEach((row) => nextMap.set(String(row.id), row));
      return Array.from(nextMap.values());
    });
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (!selectedFileObjs.length) {
      message({ variant: 'warning', description: t('selectDeleteFileFirst') })
      return
    }
    confirm({
      title: t('prompt'),
      desc: t('confirmDeleteSelectedFile', { count: selectedFileObjs.length }),
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(Promise.all(
          selectedFileObjs.map(file => deleteFile({ file_id: file.id, knowledge_id: Number(id) }, activeSpace?.id))
        ).then(() => {
          reload();
          setSelectedFileObjs([]);
        }))
      },
    })
  }

  // 批量重试（核心修复：传递完整文件对象）
  const handleBatchRetry = () => {
    if (!selectedFileObjs.length) {
      message({ variant: 'warning', description: t('selectRetryFileFirst') })
      return
    }
    // 筛选失败文件，保留完整参数
    const failedFiles = selectedFileObjs.filter(file => file.status === 3);

    if (failedFiles.length === 0) {
      message({ variant: 'warning', description: t('noFailedFilesSelected') })
      return
    }
    if (failedFiles.length > 0) {
      handleRetry(failedFiles); // 直接传递完整文件对象数组
      setSelectedFileObjs([]);
    }
  }

  // 策略解析（原有逻辑不变）
  const dataSouce = useMemo(() => {
    return datalist.map((el: any) => {
      const fileName = String(el.file_name ?? el.fileName ?? '');
      const suffix = fileName.split('.').pop()?.toLowerCase() || '';
      const isExcel = ['xlsx', 'xls', 'csv'].includes(suffix);

      if (isExcel && el.parse_type !== "local" && el.parse_type !== "uns") {
        try {
          const excel_rule = JSON.parse(el.split_rule || '{}').excel_rule
          return {
            ...el,
            strategy: ['', t('excelSlicePerRow', { count: excel_rule?.slice_length })]
          }
        } catch {
          return { ...el, strategy: ['', ''] }
        }
      }
      if (!el.split_rule) return {
        ...el,
        strategy: ['', '']
      }
      try {
        const rule = JSON.parse(el.split_rule)
        const { separator = [], separator_rule = [] } = rule || {}
        const data = (separator || []).map((value: string, i: number) =>
          `${separator_rule[i] === 'before' ? '✂️' : ''}${value}${separator_rule[i] === 'after' ? '✂️' : ''}`
        )
        return {
          ...el,
          strategy: [data.length > 2 ? data.slice(0, 2).join(',') : '', data.join(',')]
        }
      } catch {
        return { ...el, strategy: ['', ''] }
      }
    })
  }, [datalist])

  const splitRuleDesc = (el: any) => {
    if (!el.split_rule) return el.strategy[1].replace(/\n/g, '\\n')
    const fileName = String(el.file_name ?? el.fileName ?? '');
    const suffix = fileName.split('.').pop()?.toUpperCase() || ''
    try {
      const excel_rule = JSON.parse(el.split_rule).excel_rule
      if (!excel_rule) return el.strategy[1].replace(/\n/g, '\\n')
      return ['XLSX', 'XLS', 'CSV'].includes(suffix) ? t('excelSlicePerRow', { count: excel_rule.slice_length }) : el.strategy[1].replace(/\n/g, '\\n')
    } catch {
      return el.strategy[1].replace(/\n/g, '\\n')
    }
  }

  // 检查是否有选中的解析失败文件
  const hasSelectedFailedFiles = useMemo(() => {
    return selectedFileObjs.some(file => file.status === 3);
  }, [selectedFileObjs]);

  useEffect(() => {
    if (isFilterOpen) {
      setTempFilters([...selectedFilters]);
    }
  }, [isFilterOpen, selectedFilters]);

  // 处理下拉菜单关闭事件
  const handleOpenChange = (open: boolean) => {
    if (!open && isFilterOpen) {
      applyFilters();
    }
    setIsFilterOpen(open);
  };

  const searchOptions: TableFormSearchConfig = useMemo(() => ({
    searchFields: [
      {
        label: t('fileName'),
        key: 'keyword',
        type: 'input',
        placeholder: t('searchFileName'),
        layout: { lg: 8, md: 8, sm: 12 }
      }
    ],
  }), [t]);

  const columns: TableColumn<any>[] = useMemo(() => [
    {
      key: 'file_name',
      title: t('fileName'),
      dataIndex: 'file_name',
      width: 260,
      render: (_value, record) => (
        <div className="flex items-center gap-2">
          <FileIcon
            type={String(record.file_name ?? record.fileName ?? '')
              .split('.')
              .pop()
              ?.toLowerCase() || 'txt'}
            className="size-[30px] min-w-[30px]"
          />
          {truncateString(String(record.file_name ?? record.fileName ?? ''), 35)}
        </div>
      )
    },
    {
      key: 'strategy',
      title: t('segmentStrategy'),
      dataIndex: 'strategy',
      width: 200,
      render: (_value, record) => (
        record.strategy?.[0] ? (
          <TooltipProvider delayDuration={100}>
            <Tooltip>
              <TooltipTrigger className="truncate max-w-[180px]">
                {record.strategy[1].replace(/\n/g, '\\n')}
              </TooltipTrigger>
              <TooltipContent>
                <div className="max-w-96 text-left break-all whitespace-normal">
                  {record.strategy[1].replace(/\n/g, '\\n')}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : splitRuleDesc(record)
      )
    },
    {
      key: 'update_time',
      title: t('updateTime'),
      dataIndex: 'update_time',
      width: 140,
      render: (value) => value ? String(value).replace('T', ' ') : '--'
    },
    {
      key: 'status',
      title: t('status'),
      dataIndex: 'status',
      width: 160,
      render: (_value, record) => (
        record.status === 3 ? (
          <div className="flex items-center">
            <TooltipProvider delayDuration={100}>
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-2">
                  <span className="size-[6px] rounded-full bg-red-500"></span>
                  <span className="font-[500] text-[14px] text-red-500 leading-[100%] text-center">
                    {t('parseFailed')}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="top" className="whitespace-pre-line">
                  <div className="max-w-96 text-left break-all whitespace-normal">{record.remark}</div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            {record.status === 2 ? (
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-2">
                  <span className="size-[6px] rounded-full bg-green-500"></span>
                  <span className="font-[500] text-[14px] text-green-500 leading-[100%] text-center">
                    {t('completed')}
                  </span>
                </TooltipTrigger>
              </Tooltip>
            ) : record.status === 1 || record.status === 4 ? (
              <Tooltip>
                <TooltipTrigger className="flex items-center gap-2">
                  <span className="size-[6px] rounded-full bg-[#4D9BF0]"></span>
                  <span className="font-[500] text-[14px] text-[#4D9BF0] leading-[100%] text-center">
                    {t('parsing')}
                  </span>
                </TooltipTrigger>
              </Tooltip>
            ) : null}
          </div>
        )
      )
    },
    {
      key: 'op',
      title: t('operations'),
      dataIndex: 'op',
      width: 120,
      fixed: 'right',
      render: (_value, record) => (
        <div className="flex items-center justify-end gap-1">
          {record.status === 3 && (
            <Tip content={!isEditable ? t('noPermission') : ''} side='top'>
              <Button
                variant="ghost"
                size="icon"
                disabled={!isEditable}
                onClick={(e) => {
                  e.stopPropagation();
                  handleRetry([record]); // 单个重试传递完整对象
                }}
                className="disabled:pointer-events-auto"
                title={t('retry')}
              >
                <RotateCw size={16} />
              </Button>
            </Tip>
          )}
          <Tip
            content={!isEditable ? t('noPermission') : ''}
            side='top'
            styleClasses="-translate-x-6"
          >
            <Button
              variant="ghost"
              size="icon"
              className="disabled:pointer-events-auto"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(record.id);
              }}
              disabled={!isEditable}
              title={t('delete')}
            >
              <Trash2 size={16} />
            </Button>
          </Tip>
        </div>
      )
    }
  ], [
    applyFilters,
    handleDelete,
    handleRetry,
    handleOpenChange,
    isEditable,
    resetFilters,
    selectedFilters.length,
    splitRuleDesc,
    t,
    tempFilters
  ]);

  return (
    <div className="relative h-full flex flex-col overflow-hidden">
      <TableLayout
        className="flex-1 min-h-0 max-h-full p-0"
        tableSearchRender={
          <SearchForm
            options={searchOptions}
            onSearch={(values) => {
              search({ keyword: values.keyword || '' });
              setSelectedFileObjs([]);
            }}
            onReset={() => {
              reset();
              setSelectedFileObjs([]);
            }}
          />
        }
        tableOperateBtnsRender={
          <div className="flex items-center gap-2">
            <Tip content={!isEditable ? t('noPermission') : ''} side='bottom'>
              <Button
                variant="outline"
                onClick={handleBatchDelete}
                disabled={!isEditable}
                className="flex items-center gap-1 disabled:pointer-events-auto"
              >
                <Trash2 size={16} />
                {t('delete')}
              </Button>
            </Tip>
            <Tip content={!isEditable ? t('noPermission') : ''} side='bottom'>
              <Button
                variant="outline"
                onClick={handleBatchRetry}
                disabled={!isEditable}
                className="flex items-center gap-1 disabled:pointer-events-auto"
              >
                <RotateCw size={16} />
                {t('retry')}
              </Button>
            </Tip>
            {/* <Button variant="outline" onClick={() => setDialogOpen(true)} >
                            <FileSearch2 size={16} />
                            元数据
                        </Button> */}
            {isEditable && (
              <Link to="/space/resource/knowledge/upload/$id" params={{ id: String(id) }}>
                <Button className="px-8">{t('uploadFile')}</Button>
              </Link>
            )}
          </div>
        }
      >
        <Table
          data={dataSouce}
          loading={!loaded || loading}
          columns={columns}
          rowKey="id"
          pagination={pagination}
          rowSelection={{
            selectKeys: selectedFileObjs.map((item) => String(item.id)),
            onRowSelectionChange: handleRowSelectionChange
          }}
          onRowClick={(record) => {
            if (selectedFileObjs.length === 0 && record.status !== 3 && record.status !== 1) {
              onPreview(record.id);
            }
          }}
        />
      </TableLayout>

      {/* 元数据管理弹窗 */}
      <MetadataManagementDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        hasManagePermission={true}
      />
    </div>
  )
}
