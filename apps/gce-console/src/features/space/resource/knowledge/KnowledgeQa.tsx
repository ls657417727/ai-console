// @ts-nocheck
import { QaIcon } from "@/components/bs-icons/knowledge";
import { LoadIcon } from "@/components/bs-icons/loading";
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import Cascader from "@gce/ui/custom/cascader";
import { useAuth } from "@/context/auth-provider";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { useModel } from "@/hooks/use-model";
import Table from "@/components/table";
import { TableLayout } from "@/components/table/table-layout";
import type { TableColumn } from "@/components/table/type";
import TableOpButtonGroup from "@/components/table/table-operate-button-group";
import { copyQaDatabase, createFileLib, deleteFileLib, getKnowledgeModelConfig, readFileLibDatabase, updateKnowledge } from "./api";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { useTable } from "@/hooks/use-table";
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, QuestionTooltip, Textarea } from "@gce/ui";
import { CircleAlert, RotateCw } from "lucide-react";
import type React from "react";
// eslint-disable-next-line no-duplicate-imports
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";

// 知识库状态
const enum KnowledgeBaseStatus {
  Unpublished = 0,
  Published = 1,
  Copying = 2,
  Rebuilding = 3,
  Failed = 4
}
const COPIED_PENDING_TIMEOUT_MS = 30 * 1000

type KnowledgeQaLib = {
  id: number;
  name: string;
  description?: string;
  model?: string | number;
  create_time?: string;
  update_time?: string;
  user_name?: string;
  state?: number;
  copiable?: boolean;
};

type CreateModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLoadEnd: () => void;
  mode?: 'create' | 'edit';
  currentLib?: KnowledgeQaLib | null;
};

function CreateModal({ open, onOpenChange, onLoadEnd, mode = 'create', currentLib = null }: CreateModalProps) {
  const { t } = useTranslation('knowledge')
  const navigate = useNavigate()
  const { activeSpace } = useAuth()
  const nameRef = useRef<HTMLInputElement | null>(null)
  const descRef = useRef<HTMLTextAreaElement | null>(null)
  const [modelId, setModelId] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isModelChanged, setIsModelChanged] = useState(false)

  const { embeddings, isLoading } = useModel()
  const modelDefaultValue = useMemo(() => {
    if (!modelId || embeddings.length === 0) return [];
    const normalizedValue = String(modelId);
    for (const option of embeddings) {
      const model = option.children?.find((item) => String(item.value) === normalizedValue);
      if (model) {
        return [
          { value: option.value, label: option.label },
          { value: model.value, label: model.label },
        ];
      }
    }
    return [];
  }, [modelId, embeddings]);

  useEffect(() => {
    if (!open) return;

    const fetchModelData = async () => {
      try {
        if (mode === 'create') {
          const config = await getKnowledgeModelConfig();
          setModelId(String(config.embedding_model_id || ''));
        } else {
          setModelId(String(currentLib?.model || ''));
        }

        if (mode === 'edit' && currentLib) {
          // 使用 setTimeout 确保 DOM 已经渲染
          setTimeout(() => {
            if (nameRef.current) nameRef.current.value = currentLib.name || '';
            if (descRef.current) descRef.current.value = currentLib.description || '';
          }, 0);
        }
      } catch (error) {
        console.error('Failed to load model data:', error);
        message({ variant: "error", description: t('loadModelFailed') });
      }
    };

    fetchModelData();
  }, [open, mode, currentLib]);

  useEffect(() => {
    if (!open) {
      setModelId('');
      setIsSubmitting(false);
      setIsModelChanged(false);
    }
  }, [open]);

  const { message } = useToast()

  const handleCreate = async (_e: React.MouseEvent, isImport = false) => {
    const name = nameRef.current?.value || '';
    let desc = descRef.current?.value || '';

    const defaultDescPrefix = t('defaultDescPrefix');
    const defaultDescSuffix = t('defaultDescSuffix');
    const fixedTextLength = defaultDescPrefix.length + defaultDescSuffix.length;
    const maxNameLengthForDefaultDesc = 200 - fixedTextLength;

    if (!desc) {
      desc = name.length <= maxNameLengthForDefaultDesc
        ? `${defaultDescPrefix}${name}${defaultDescSuffix}`
        : '';
    }

    if (!name) {
      message({ variant: 'error', description: t('lib.enterLibraryName') });
      return;
    }
    if (name.length > 200) {
      message({ variant: 'error', description: t('lib.nameLengthLimit') });
      return;
    }
    if (descRef.current?.value && desc.length > 200) {
      message({ variant: 'error', description: t('lib.descriptionLimit') });
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'create') {
        await captureAndAlertRequestErrorHoc(createFileLib({
          name,
          description: desc,
          model: modelId,
          type: 1
        }, activeSpace?.id).then((res) => {
          window.libname = [name, desc];
          if (isImport) {
            navigate({
              to: '/space/resource/knowledge/qa/upload/$id',
              params: { id: String(res.id) },
            })
          } else {
            navigate({
              to: '/space/resource/knowledge/qa/$id',
              params: { id: String(res.id) },
            })
          }
          onOpenChange(false);
        })).finally(() => {
          setIsSubmitting(false)
        });

      } else {
        if (!currentLib) {
          message({ variant: "error", description: t('libNotFound') });
          return;
        }
        await updateKnowledge({
          model_id: modelId,
          model_type: "embedding",
          knowledge_id: currentLib.id,
          knowledge_name: name,
          description: desc
        }, activeSpace?.id);
        message({ variant: "success", description: t('updateSuccess') });
        onOpenChange(false);
        onLoadEnd();
      }
    } catch (error) {
      if (error) {
        message({ variant: "error", description: String(error || t('operationFailedContactAdmin')) });
      } else {
        message({ variant: "error", description: mode === 'create' ? t('createFailed') : t('updateFailedRetry') });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? t('lib.createLibrary') : t('settings')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2">
          <div className="">
            <label htmlFor="name" className="atai-label">{t('lib.libraryName')}</label>
            <span className="text-red-500">*</span>
            <Input
              name="name"
              ref={nameRef}
              placeholder={t('lib.enterLibraryName')}
              className="col-span-3"
            />
          </div>
          <div className="">
            <label htmlFor="desc" className="atai-label">{t('desc')}</label>
            <Textarea
              id="desc"
              ref={descRef}
              placeholder={t('descPlaceholder')}
              rows={8}
              className="col-span-3"
            />
          </div>
          <div className="">
            <label htmlFor="model" className="atai-label">{t('embeddingModelSelect')}</label>
            {isLoading ? (
              <div className="flex items-center gap-2 p-3 border rounded-sm bg-gray-50">
                <LoadIcon className="w-4 h-4 animate-spin" />
                <span className="text-sm text-gray-600">{t('loadingModelList')}</span>
              </div>
            ) : embeddings.length > 0 ? (
              <Cascader
                selectPlaceholder=""
                close
                options={embeddings}
                defaultValue={modelDefaultValue}
                disabled={mode === 'edit'}
                onChange={(_vals: string[], selectedOptions: Array<{ value: string; label: string }>) => {
                  const selected = selectedOptions[selectedOptions.length - 1]
                  if (!selected) return
                  setModelId(String(selected.value));
                  if (mode === 'edit') setIsModelChanged(true);
                }}
              />
            ) : (
              <div className="p-3 border rounded-sm bg-gray-50 text-sm text-gray-600">
                {t('noAvailableModels')}
              </div>
            )}
            {mode === 'edit' && isModelChanged && (
              <p className="text-red-500 text-sm mt-1 flex items-center gap-1">
                <CircleAlert className="w-4 h-4" color="#ef4444" />
                {t('embeddingModelChangeWarning')}
              </p>
            )}
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="px-11">{t('cancel')}</Button>
          </DialogClose>
          {mode === 'create' ? (
            <>
              <Button
                type="submit"
                className="px-11 flex"
                onClick={(e) => handleCreate(e, false)}
                disabled={isSubmitting}
              >
                {isSubmitting && <LoadIcon className="mr-1" />}
                {t('finishCreate')}
              </Button>
              {/* <Button
                                type="submit"
                                className="px-8 h-8 flex"
                                onClick={(e) => handleCreate(e, true)}
                                disabled={isSubmitting}
                            >
                                {isSubmitting && <LoadIcon className="mr-1" />}
                                {t('createImport')}
                            </Button> */}
            </>
          ) : (
            <Button
              type="submit"
              className="px-8 h-8 flex"
              onClick={(e) => handleCreate(e, false)}
              disabled={isSubmitting}
            >
              {isSubmitting && <LoadIcon className="mr-1" />}
              {t('confirm')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const doing: Record<string, boolean> = {};
export default function KnowledgeQa(_params: any) {
  const [open, setOpen] = useState(false);
  const { userInfo, activeSpace } = useAuth();
  const isAdmin = userInfo?.id === 'admin';
  const { t } = useTranslation('knowledge');
  const { message } = useToast();
  const { confirm } = useConfirm();
  const navigate = useNavigate();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [currentSettingLib, setCurrentSettingLib] = useState(null);
  const [copyLoadingId, setCopyLoadingId] = useState<string | null>(null);
  const [pendingCopiedIds, setPendingCopiedIds] = useState<Record<string, number>>({});
  const [modalKey, setModalKey] = useState(0);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPollingRef = useRef(false);
  const isSilentPollingReloadRef = useRef(false);
  const prevStateMapRef = useRef<Record<string, number | undefined>>({});
  const cachedPage =
    typeof window !== 'undefined' && window.LibPage?.type === 'qa'
      ? Number(window.LibPage.page)
      : undefined;
  const initialPage = Number.isFinite(cachedPage) ? cachedPage : 1;

  const {
    page,
    data: datalist,
    loading,
    pagination,
    search,
    reload,
    reset,
  } = useTable({
    pageSize: 10,
    apiParams: {
      current: initialPage,
      size: 10,
      keyword: ''
    },
    apiFn: async (params) => {
      try {
        const res = await readFileLibDatabase(
          {
            page: params.page ?? params.current ?? 1,
            pageSize: params.size ?? 10,
            name: params.keyword,
            type: 1
          },
          activeSpace?.id
        );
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

  const reloadRef = useRef(reload);
  useEffect(() => {
    reloadRef.current = reload;
  }, [reload]);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const pollKnowledgeList = useCallback(async () => {
    if (isPollingRef.current) return;
    isPollingRef.current = true;
    try {
      isSilentPollingReloadRef.current = true;
      await reloadRef.current();
    } finally {
      isSilentPollingReloadRef.current = false;
      isPollingRef.current = false;
    }
  }, []);

  // 轮询状态管理：Copying/Rebuilding 与“新复制出的未就绪知识库”都保持加载态
  useEffect(() => {
    const nextStateMap: Record<string, number | undefined> = {};
    const visibleIdSet = new Set<string>();
    const now = Date.now();

    datalist.forEach((item) => {
      const id = String(item.id);
      visibleIdSet.add(id);
      const currState = item.state;
      const prevState = prevStateMapRef.current[id];
      if (
        doing[id] &&
        prevState === KnowledgeBaseStatus.Copying &&
        currState === KnowledgeBaseStatus.Published
      ) {
        message({
          variant: 'success',
          description: t('copyCompleted', { name: item.name })
        });
        delete doing[id];
      }
      nextStateMap[id] = currState;
    });

    prevStateMapRef.current = nextStateMap;

    setPendingCopiedIds((prev) => {
      const keys = Object.keys(prev)
      if (!keys.length) return prev

      let changed = false
      const next = { ...prev }

      keys.forEach((id) => {
        const createdAt = prev[id]
        const state = nextStateMap[id]

        if (state === KnowledgeBaseStatus.Published) {
          delete next[id]
          changed = true
          return
        }

        const expired = now - createdAt > COPIED_PENDING_TIMEOUT_MS
        if (!expired) return

        if (!visibleIdSet.has(id)) {
          delete next[id]
          changed = true
          return
        }

        if (
          state !== KnowledgeBaseStatus.Copying &&
          state !== KnowledgeBaseStatus.Rebuilding
        ) {
          delete next[id]
          changed = true
        }
      })

      return changed ? next : prev
    })

    const hasPendingState = datalist.some(
      (item) =>
        item.state === KnowledgeBaseStatus.Copying ||
        item.state === KnowledgeBaseStatus.Rebuilding
    );
    const hasPendingCopied = Object.keys(pendingCopiedIds).length > 0

    if (hasPendingState || hasPendingCopied) {
      if (!pollTimerRef.current) {
        void pollKnowledgeList();
        pollTimerRef.current = setInterval(() => {
          void pollKnowledgeList();
        }, 1000);
      }
      return;
    }

    stopPolling();
  }, [datalist, message, pendingCopiedIds, pollKnowledgeList, stopPolling, t]);

  useEffect(() => {
    return () => {
      stopPolling();
      isPollingRef.current = false;
      isSilentPollingReloadRef.current = false;
    };
  }, [stopPolling]);

  const handleDelete = (id: number) => {
    confirm({
      title: t('prompt'),
      desc: t('lib.confirmDeleteLibrary'),
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(
          deleteFileLib(id, activeSpace?.id).then(reload)
        );
      },
    });
  };

  const handleOpenSettings = (lib: any) => {
    const newCurrentLib = JSON.parse(JSON.stringify(lib));
    newCurrentLib.__updateKey = Date.now();

    setCurrentSettingLib(newCurrentLib);
    setSettingsOpen(true);
    setModalKey(prev => prev + 1);
  };

  const handleSettingsClose = (isOpen: boolean) => {
    setSettingsOpen(isOpen);
    if (!isOpen) {
      setCurrentSettingLib(null);
    }
  };

  const handleCachePage = () => {
    window.LibPage = { page, type: 'qa' };
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.LibPage?.type === 'qa') {
      delete window.LibPage;
    }
  }, []);

  const handleCopy = async (elem: any) => {
    const newName = t('copyName', { name: elem.name });
    if (newName.length > 200) {
      message({ variant: 'error', description: t('copyNameTooLong') });
      return;
    }

    setCopyLoadingId(elem.id);
    doing[elem.id] = true;

    try {
      const copied = await copyQaDatabase(elem.id, activeSpace?.id);
      const copiedId = Number(
        copied?.id ??
        copied?.knowledge_id ??
        copied?.knowledgeId ??
        copied?.data?.id
      )
      const copiedState = Number(copied?.state ?? copied?.data?.state)
      if (
        Number.isFinite(copiedId) &&
        copiedId > 0 &&
        (!Number.isFinite(copiedState) ||
          copiedState !== KnowledgeBaseStatus.Published)
      ) {
        setPendingCopiedIds((prev) => ({
          ...prev,
          [String(copiedId)]: Date.now(),
        }))
      }
      await pollKnowledgeList();
    } catch (error) {
      const errorMessage =
        typeof error === 'string'
          ? error
          : (error as any)?.message || t('copyFailed');
      message({ variant: 'error', description: errorMessage });
    } finally {
      setCopyLoadingId(null);
    }
  };

  const searchOptions: TableFormSearchConfig = useMemo(() => ({
    searchFields: [
      {
        label: t('lib.libraryName'),
        key: 'keyword',
        type: 'input',
        placeholder: t('lib.searchPlaceholder'),
        layout: { lg: 8, md: 8, sm: 12 }
      }
    ],
  }), [t]);

  const columns: TableColumn<KnowledgeQaLib>[] = useMemo(() => [
    {
      key: 'id',
      title: t('lib.id'),
      dataIndex: 'id',
      align: 'center',
    },
    {
      key: 'name',
      title: t('lib.libraryName'),
      dataIndex: 'name',
      align: 'center',
      render: (_value, record) => (
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center size-12 text-white rounded-sm w-[40px] h-[40px]">
            <QaIcon className="text-primary size-10" />
          </div>
          <div>
            <div className="truncate max-w-[500px] w-[264px] text-[14px] font-medium pt-2" style={{ textAlign: 'start' }}>
              {record?.name}
            </div>
            <QuestionTooltip
              content={record?.description || ''}
              error={false}
              className="w-full text-start"
            >
              <div className="truncate max-w-[400px] text-[12px] text-[#5A5A5A] pt-1">
                {record?.description || ''}
              </div>
            </QuestionTooltip>
          </div>
        </div>
      )
    },
    {
      key: 'modelName',
      title: t('lib.model'),
      dataIndex: 'modelName',
      align: 'center',
      render: (value) => value ? String(value) : '--'
    },
    {
      key: 'createdTime',
      title: t('createTime'),
      dataIndex: 'createdTime',
      align: 'center',
      render: (value) => value ? String(value).replace('T', ' ') : '--'
    },
    {
      key: 'updatedTime',
      title: t('updateTime'),
      dataIndex: 'updatedTime',
      align: 'center',
      render: (value) => value ? String(value).replace('T', ' ') : '--'
    },
    {
      key: 'userName',
      title: t('lib.createUser'),
      dataIndex: 'userName',
      align: 'center',
      render: (value) => value || '--'
    },
    {
      key: 'op',
      title: t('operations'),
      dataIndex: 'op',
      width: 130,
      fixed: 'right',
      align: 'center',
      render: (_value, record) => {
        const recordId = String(record?.id ?? '')
        const isCopiedPending =
          !!recordId && pendingCopiedIds[recordId] !== undefined
        const isRowPending =
          record?.state === KnowledgeBaseStatus.Copying ||
          record?.state === KnowledgeBaseStatus.Rebuilding ||
          isCopiedPending ||
          copyLoadingId === record?.id;
        if (isRowPending) {
          return (
            <div className="inline-flex items-center gap-1.5 h-7 px-2 rounded-sm border border-primary/20 bg-primary/5 text-primary/90 text-xs pointer-events-none">
              <LoadIcon className="size-3 !text-primary" />
              <span>{t('processing')}</span>
            </div>
          )
        }

        const canOperate = record?.copiable || isAdmin
        const canCopy = canOperate && copyLoadingId !== record?.id
        const renderList = [
          {
            label: t('detail'),
            isShow: true,
            onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              window.libname = [record?.name, record?.description];
              navigate({
                to: '/space/resource/knowledge/qa/$id',
                params: { id: String(record?.id) },
              });
              handleCachePage();
            }
          },
          {
            label: t('lib.copy'),
            isShow: canOperate,
            className: !canCopy ? 'opacity-50' : '',
            onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              if (!canCopy) return;
              handleCopy(record as KnowledgeQaLib);
            }
          },
          {
            label: t('settings'),
            isShow: canOperate,
            onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              handleOpenSettings(record as KnowledgeQaLib);
            }
          },
          {
            label: t('delete'),
            isShow: canOperate,
            onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
              e.stopPropagation();
              handleDelete(record?.id as number);
            }
          }
        ]
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <TableOpButtonGroup renderList={renderList} />
          </div>
        )
      }
    }
  ], [copyLoadingId, handleCopy, handleDelete, handleOpenSettings, handleCachePage, isAdmin, navigate, pendingCopiedIds, t]);

  return (
    <div className="relative h-full flex flex-col overflow-hidden">
      <TableLayout
        className="flex-1 min-h-0 max-h-full p-0"
        tableSearchRender={
          <div className="flex items-center justify-between">
            <Button className="px-8 text-[#FFFFFF]" onClick={() => setOpen(true)}>
              {t('create')}
            </Button>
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
          loading={loading && !isSilentPollingReloadRef.current}
          columns={columns}
          rowKey="id"
          pagination={pagination}
        />
      </TableLayout>

      {/* 创建弹窗 */}
      <CreateModal
        open={open}
        onOpenChange={setOpen}
        onLoadEnd={() => { }}
        mode="create"
      />

      {/* 设置弹窗  */}
      {settingsOpen && (
        <CreateModal
          key={`settings-modal-${modalKey}`}
          open={settingsOpen}
          onOpenChange={handleSettingsClose}
          onLoadEnd={reload}
          mode="edit"
          currentLib={currentSettingLib}
        />
      )}
    </div>
  );
}
