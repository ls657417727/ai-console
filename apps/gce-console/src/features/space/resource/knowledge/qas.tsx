// @ts-nocheck
import { LoadIcon } from "@/components/bs-icons";
import InputList from "@/components/common/input-list";
import Tip from "@/components/common/tip";
import { useAuth } from "@/context/auth-provider";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { downloadFile, formatDate } from "@/lib/utils";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Switch, Textarea } from "@gce/ui";
import { SquareCheckBig, SquareX, Trash2 } from "lucide-react";
import type React from "react";
// eslint-disable-next-line no-duplicate-imports
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import BreadcrumbComp from "@/components/breadcrumb";
import { useParams } from "@tanstack/react-router";
import { deleteQa, generateSimilarQa, getQaDetail, getQaFile, getQaList, updateQa, updateQaStatus } from "./api";
import { useTable } from "@/hooks/use-table";
import { ImportQa, type ImportQaHandle } from "./components/ImportQa";
import { checkSassUrl } from "./components/FileView";
import Table from "@/components/table";
import { TableLayout } from "@/components/table/table-layout";
import type { TableColumn } from "@/components/table/type";
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { ViewLayout } from "@/components/layout/view-layout";

const defaultQa = {
  question: '',
  similarQuestions: [''],
  answer: ''
}

type QaRecord = Record<string, any>;

type EditQaHandle = {
  open: () => void;
  edit: (item: QaRecord) => void;
};

type EditQaProps = {
  knowlageId: string | number;
  onChange: () => void;
};

// 添加&编辑qa
const EditQa = forwardRef<EditQaHandle, EditQaProps>(function ({ knowlageId, onChange }, ref) {
  const { t } = useTranslation('knowledge');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...defaultQa });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState({
    question: false,
    answer: false
  });

  const idRef = useRef('');
  const sourceRef = useRef('');
  useImperativeHandle(ref, () => ({
    open() {
      setOpen(true);
    },
    edit(item: QaRecord) {
      const { id, source } = item;
      idRef.current = id;
      sourceRef.current = source;
      setOpen(true);

      getQaDetail(id).then((res: any) => {
        const { questions, answers } = res;
        const [question, ...similarQuestions] = questions;
        setForm({
          question,
          similarQuestions: [...similarQuestions, ''],
          answer: answers
        });
      });
    }
  }));

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prevForm) => ({
      ...prevForm,
      [name]: value
    }));
  };

  const handleSimilarQuestionsChange = (list: any) => {
    const values = Array.isArray(list)
      ? list.map((item) => (typeof item === 'string' ? item : item?.value ?? ''))
      : [];
    setForm((prevForm) => ({
      ...prevForm,
      similarQuestions: values
    }));
  };

  const { message } = useToast();

  // 模型生成
  const handleModelGenerate = async () => {
    if (!form.question) {
      return message({
        variant: 'warning',
        description: t('pleaseEnterQuestion')
      });
    }
    setLoading(true);
    captureAndAlertRequestErrorHoc(generateSimilarQa(form.question, form.answer).then((res: any) => {
      setForm((prevForm) => {
        const updatedSimilarQuestions = [...prevForm.similarQuestions];
        updatedSimilarQuestions.splice(updatedSimilarQuestions.length - 1, 0, ...res.questions);
        return {
          ...prevForm,
          similarQuestions: updatedSimilarQuestions
        };
      });
      setLoading(false);
    }));
  };

  const [saveLoad, setSaveLoad] = useState(false);
  const handleSubmit = async () => {
    const isQuestionEmpty = !form.question.trim();
    const isAnswerEmpty = !form.answer.trim();

    if (isQuestionEmpty || isAnswerEmpty) {
      setError({
        question: isQuestionEmpty,
        answer: isAnswerEmpty
      });

      return message({
        variant: 'warning',
        description: t('questionAndAnswerCannotBeEmpty')
      });
    }

    const _similarQuestions = form.similarQuestions.filter((question) => question.trim() !== '');
    if (_similarQuestions.some((q) => q.length > 100)) {
      return message({
        variant: 'warning',
        description: t('max100CharactersForSimilarQuestion')
      });
    }
    if (form.answer.length > 10000) {
      return message({
        variant: 'warning',
        description: t('max1000CharactersForAnswer')
      });
    }

    setSaveLoad(true);
    const qaId = Number(idRef.current) || 0;
    await captureAndAlertRequestErrorHoc(updateQa(qaId, {
      questions: [form.question, ..._similarQuestions],
      answers: [form.answer],
      knowledge_id: Number(knowlageId),
      source: sourceRef.current || 1
    }));

    onChange();
    setSaveLoad(false);
    close();
  };

  const close = () => {
    idRef.current = '';
    sourceRef.current = '';
    setForm({ ...defaultQa });
    setOpen(false);
    setError({
      question: false,
      answer: false
    });
  };

  return (
    <Dialog open={open} onOpenChange={(bln) => bln ? setOpen(bln) : close()}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>{idRef.current ? t('updateQa') : t('createQa')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div>
            <label htmlFor="question" className="atai-label">
              <span className="text-red-500">*</span>{t('question')}
            </label>
            <Input
              name="question"
              className={`col-span-3 ${error.question && 'border-red-400'}`}
              value={form.question}
              onChange={handleInputChange}
            />
          </div>
          <div>
            <label htmlFor="similarQuestions" className="atai-label">{t('similarQuestions')}</label>
            <InputList
              className="max-h-60 overflow-y-auto"
              value={form.similarQuestions}
              onChange={handleSimilarQuestionsChange}
            />
            <Button className="mt-2" size="sm" onClick={handleModelGenerate} disabled={loading}>
              {loading && <LoadIcon />} {t('aiGenerate')}
            </Button>
          </div>
          <div>
            <label htmlFor="answer" className="atai-label">
              <span className="text-red-500">*</span>{t('answer')}
            </label>
            <Textarea
              name="answer"
              className={`col-span-3 h-36 ${error.answer && 'border-red-400'}`}
              value={form.answer}
              onChange={handleInputChange}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="px-11" type="button" onClick={close}>
              {t('cancel2')}
            </Button>
          </DialogClose>
          <Button
            disabled={saveLoad}
            type="submit"
            className="px-11"
            onClick={handleSubmit}
          >
            {saveLoad && <LoadIcon className="mr-1" />}
            {t('confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});


export default function QasPage() {
  const { t } = useTranslation('knowledge')
  const { id } = useParams({ from: '/_authenticated/space/resource/knowledge/qa/$id' })
  const { activeSpace } = useAuth()
  const { confirm } = useConfirm()
  const { message } = useToast();

  const [title, setTitle] = useState('')
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const editRef = useRef<EditQaHandle | null>(null)
  const importRef = useRef<ImportQaHandle | null>(null)
  const [hasPermission, setHasPermission] = useState(false)

  const {
    data: datalist,
    loading,
    pagination,
    search,
    reload,
    reset,
    setData
  } = useTable({
    pageSize: 20,
    apiParams: {
      current: 1,
      size: 20,
      keyword: ''
    },
    apiFn: async (params) => {
      try {
        const res: any = await getQaList(id, {
          page: params.page ?? params.current ?? 1,
          pageSize: params.size ?? 20,
          keyword: params.keyword
        }, activeSpace?.id);
        setHasPermission(res?.writeable);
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
  const handleRowSelectionChange = useCallback((rows: QaRecord[]) => {
    const currentPageIds = datalist.map(item => item.id);
    setSelectedItems(prev => {
      const next = new Set(prev);
      currentPageIds.forEach(id => next.delete(id));
      rows.forEach(row => next.add(Number(row.id)));
      return Array.from(next);
    });
  }, [datalist]);
  const refreshData = useCallback((compareFn: (item: any) => boolean, nextData: any) => {
    setData((list: any[]) =>
      list.map((item) => {
        if (compareFn(item)) {
          const patch = typeof nextData === 'function' ? nextData(item) : nextData;
          return { ...item, ...patch };
        }
        return item;
      })
    );
  }, [setData]);

  // 轮询
  useEffect(() => {
    const runing = datalist.some(item => item.status === 2)
    if (runing) {
      const timer = setTimeout(() => {
        reload()
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [datalist])

  // 修改 useEffect 中处理标题的部分
  useEffect(() => {
    // 处理 window.libname 可能的格式问题
    let libName = '';
    // 检查 window.libname 是否存在且有效
    if (window.libname) {
      // 处理数组格式（[名称, 描述]）
      if (Array.isArray(window.libname) && window.libname.length > 0) {
        libName = window.libname[0];
      }
      // 处理字符串格式
      else if (typeof window.libname === 'string') {
        libName = window.libname;
      }
      // 存储到 localStorage 时只存名称
      localStorage.setItem('libname', libName);
    }
    // 从 localStorage 获取备份
    else {
      libName = localStorage.getItem('libname') || '';
    }
    setTitle(libName || t('unknownKnowledgeBase')); // 提供默认文本
  }, []);

  const handleEnableSelected = async () => {
    if (!selectedItems.length) {
      message({ variant: 'warning', description: t('selectEnableFirst') });
      return;
    }

    try {
      const itemsToEnable = selectedItems.filter(id => {
        const item = datalist.find(el => el.id === id);
        return !item || item.status !== 1;
      });

      if (itemsToEnable.length === 0) {
        message({ variant: 'info', description: t('alreadyEnabled') });
        return;
      }

      refreshData(
        item => itemsToEnable.includes(item.id),
        { status: 2 } // 处理中状态
      );

      // 优化：使用Promise.allSettled，避免单个ID失败导致整体中断
      const results = await Promise.allSettled(
        itemsToEnable.map(id => updateQaStatus(id, 1, activeSpace?.id)) // 1 = 启用
      );

      // 4. 统计结果（成功/失败）
      const successCount = results.filter(res => res.status === 'fulfilled').length;
      const failedIds = results
        .filter(res => res.status === 'rejected')
        .map((res, idx) => itemsToEnable[idx]); // 匹配失败的ID

      // 5. 关键：刷新所有分页数据，同步第二页及以后的状态
      await reload();

      // 6. 操作完成：清空选中项（可选，根据业务需求决定是否保留）
      setSelectedItems([]);

      // 7. 结果提示
      if (successCount > 0) {
        message({ variant: 'success', description: t('enableSuccess', { count: successCount }) });
      }
      if (failedIds.length > 0) {
        message({
          variant: 'warning',
          description: t('enablePartialFailed', { ids: failedIds.join(', ') })
        });
      }
    } catch (error) {
      message({ variant: 'error', description: t('enableBatchFailedRetry') });
    }
  };

  // 批量禁用勾选的 QA 项
  const handleDisableSelected = async () => {
    if (!selectedItems.length) {
      message({ variant: 'warning', description: t('selectDisableFirst') });
      return;
    }

    try {
      // 1. 筛选所有跨页选中项中“未禁用”的ID
      const itemsToDisable = selectedItems.filter(id => {
        const item = datalist.find(el => el.id === id);
        return !item || item.status !== 0; // 0 = 禁用
      });

      if (itemsToDisable.length === 0) {
        message({ variant: 'info', description: t('alreadyDisabled') });
        return;
      }

      // 2. 跨页批量调用API
      const results = await Promise.allSettled(
        itemsToDisable.map(id => updateQaStatus(id, 0, activeSpace?.id))
      );

      // 3. 统计结果
      const successCount = results.filter(res => res.status === 'fulfilled').length;
      const failedIds = results
        .filter(res => res.status === 'rejected')
        .map((res, idx) => itemsToDisable[idx]);

      // 4. 关键：刷新所有数据，同步第二页状态
      await reload();

      // 5. 清空选中项
      setSelectedItems([]);

      // 6. 提示
      if (successCount > 0) {
        message({ variant: 'success', description: t('disableSuccess', { count: successCount }) });
      }
      if (failedIds.length > 0) {
        message({
          variant: 'warning',
          description: t('disablePartialFailed', { ids: failedIds.join(', ') })
        });
      }
    } catch (error) {
      message({ variant: 'error', description: t('disableBatchFailedRetry') });
    }
  };

  const handleDelete = (qaId: number) => {
    confirm({
      title: t('prompt'),
      desc: t('confirmDeleteSelectedQaData'),
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(deleteQa([qaId], activeSpace?.id).then(() => {
          reload();
        }))
      },
    })
  }

  const handleDeleteSelected = () => {
    if (!selectedItems.length) {
      message({ variant: 'warning', description: t('selectDeleteFirst') });
      return;
    }

    confirm({
      title: t('prompt'),
      desc: t('confirmDeleteSelectedQaData', { count: selectedItems.length }), // 显示跨页选中总数
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(
          deleteQa(selectedItems, activeSpace?.id)
            .then(() => {
              reload(); // 刷新所有数据，同步第二页
              setSelectedItems([]); // 清空选中
            })
        );
      },
    });
  };

  const handleStatusClick = async (qaId: number, checked: boolean) => {
    const targetStatus = checked ? 1 : 0;
    const item = datalist.find(el => el.id === qaId);

    // 如果状态已经是目标状态，则不执行操作
    if (item && item.status === targetStatus) {
      return;
    }

    const isOpening = checked;
    try {
      if (isOpening) {
        refreshData(item => item.id === qaId, { status: 2 });
      }
      await updateQaStatus(qaId, targetStatus, activeSpace?.id);
      refreshData(item => item.id === qaId, { status: targetStatus });
    } catch (error) {
      message({
        variant: 'error',
        description: (error as any)?.message || String(error)
      });
      refreshData(item => item.id === qaId, {
        status: 3
      });
    }
  };

  const searchOptions: TableFormSearchConfig = useMemo(() => ({
    searchFields: [
      {
        label: t('qaContent'),
        key: 'keyword',
        type: 'input',
        placeholder: t('qaContent'),
        layout: { lg: 8, md: 8, sm: 12 }
      }
    ],
  }), [t]);

  const columns: TableColumn<QaRecord>[] = useMemo(() => [
    {
      key: 'questions',
      title: t('question'),
      dataIndex: 'questions',
      width: 340,
      render: (value) => (
        <div className="max-h-48 overflow-y-auto scrollbar-hide">
          {value}
        </div>
      )
    },
    {
      key: 'answers',
      title: t('answer'),
      dataIndex: 'answers',
      width: 300,
      render: (value) => (
        <div className="max-h-48 overflow-y-auto scrollbar-hide">
          {value}
        </div>
      )
    },
    {
      key: 'source',
      title: t('type'),
      dataIndex: 'source',
      width: 140,
      render: (value) => [
        t('unknown'),
        t('manualCreation'),
        t('labelImport'),
        t('apiImport'),
        t('batchImport'),
      ][Number(value)] || '--'
    },
    {
      key: 'updated_time',
      title: t('updateTime'),
      dataIndex: 'updated_time',
      width: 160,
      render: (value, record) => {
        const finalValue = value ?? record?.updated_time ?? record?.update_time;
        return finalValue ? String(finalValue).replace('T', ' ') : '--';
      }
    },
    {
      key: 'user_name',
      title: t('creator'),
      dataIndex: 'user_name',
      width: 140,
      render: (value) => value || '--'
    },
    {
      key: 'op',
      title: t('operations'),
      dataIndex: 'op',
      width: 200,
      fixed: 'right',
      render: (_value, record) => (
        <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center">
            {record.status !== 2 && (
              <Tip
                content={!hasPermission ? t('noPermission') : ''}
                side='top'>
                <div onClick={(e) => e.stopPropagation()}>
                  <Switch
                    checked={record.status === 1}
                    disabled={!hasPermission}
                    className="disabled:pointer-events-auto"
                    onCheckedChange={(bln: boolean) => handleStatusClick(record.id, bln)}
                  />
                </div>
              </Tip>
            )}
            {record.status === 2 && (
              <span className="text-sm">{t('processing')}</span>
            )}
            {record.status === 3 && (
              <span className="text-sm">{t('notEnabledRetry')}</span>
            )}
          </div>
          <Tip
            content={!hasPermission ? t('noPermission') : ''}
            styleClasses="-translate-x-6"
            side='top'>
            <Button
              variant="ghost"
              size="icon"
              className="disabled:pointer-events-auto"
              disabled={!hasPermission}
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(record.id);
              }}
            >
              <Trash2 size={16} />
            </Button>
          </Tip>
        </div>
      )
    }
  ], [hasPermission, handleDelete, handleStatusClick, t]);

  const handleRowClick = useCallback((record: QaRecord) => {
    if (!hasPermission) return;
    editRef.current?.edit(record);
  }, [hasPermission]);

  const breadcrumbList = [
    { name: t('resourceLibrary'), to: '/space/resource?type=knowledge' },
    { name: title || t('qaDetail'), to: `/space/resource/knowledge/qa/${id}` },
  ]

  return (
    <ViewLayout
      scrollable={false}
      header={
        <BreadcrumbComp list={breadcrumbList} className="mb-4" backUrl="/space/resource?type=knowledge" />
      }
    >
      <TableLayout
        className="flex-1 min-h-0 p-0"
        tableSearchRender={
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tip content={!hasPermission ? t('noPermission') : ''} side='top'>
                <Button
                  variant="outline"
                  className="disabled:pointer-events-auto"
                  disabled={!hasPermission}
                  onClick={handleDeleteSelected}
                >
                  <Trash2 className="mr-2 h-4 w-4" ></Trash2> {t('delete')}
                </Button>
              </Tip>
              <Tip content={!hasPermission ? t('noPermission') : ''} side='top'>
                <Button
                  variant="outline"
                  className="disabled:pointer-events-auto ml-2"
                  disabled={!hasPermission}
                  onClick={handleDisableSelected}
                >
                  <SquareX className="mr-2 h-4 w-4" /> {t('disable')}
                </Button>
              </Tip>
              <Tip content={!hasPermission ? t('noPermission') : ''} side='top'>
                <Button
                  variant="outline"
                  className="disabled:pointer-events-auto ml-2"
                  disabled={!hasPermission}
                  onClick={handleEnableSelected}
                >
                  <SquareCheckBig className="mr-2 h-4 w-4" /> {t('enable')}
                </Button>
              </Tip>
              <Tip content={!hasPermission ? t('noPermission') : ''} side='top'>
                <Button variant="outline" disabled={!hasPermission} className="disabled:pointer-events-auto px-8" onClick={() => importRef.current?.open()}>{t('import')}</Button>
              </Tip>
              <Button variant="outline" className="px-8" onClick={() => {
                getQaFile(Number(id), selectedItems, activeSpace?.id).then((res: any) => {
                  const fileName = `${title} ${formatDate(new Date(), 'yyyy-MM-dd')}.xlsx`;
                  if (res instanceof Blob) {
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(res);
                    link.download = fileName;
                    link.click();
                    URL.revokeObjectURL(link.href);
                    return;
                  }
                  const fileUrl = res?.file_list?.[0] || res?.fileList?.[0] || res?.url;
                  if (!fileUrl) return;
                  downloadFile(checkSassUrl(fileUrl), fileName);
                })
              }}>{t('export')}</Button>
              <Tip content={!hasPermission ? t('noPermission') : ''} side='top'>
                <Button className="disabled:pointer-events-auto px-8" disabled={!hasPermission} onClick={() => editRef.current?.open()}>{t('createQA')}</Button>
              </Tip>
            </div>
            <SearchForm
              options={searchOptions}
              onSearch={(values) => search({ keyword: values.keyword || '' })}
              onReset={() => reset()}
            />
          </div>

        }
      >
        <Table
          data={datalist}
          loading={loading}
          columns={columns}
          rowKey="id"
          pagination={pagination}
          rowSelection={{
            selectKeys: selectedItems.map(String),
            onRowSelectionChange: handleRowSelectionChange,
          }}
          onRowClick={(record) => handleRowClick(record)}
        />
      </TableLayout>
      <EditQa ref={editRef} knowlageId={id} onChange={reload} />
      <ImportQa ref={importRef} knowlageId={id} onChange={reload} />
    </ViewLayout>

  );
}
