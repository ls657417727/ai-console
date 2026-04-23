// @ts-nocheck
import type React from 'react'
// eslint-disable-next-line no-duplicate-imports
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { knowledgeKnowledgeCategoryTreeGet } from '@/servers'
import { captureAndAlertRequestErrorHoc } from '@/servers/request/request'
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Textarea,
  QuestionTooltip,
} from '@gce/ui'
import Cascader from '@gce/ui/custom/cascader'
import { ChevronDown, CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useConfirm } from '@/hooks/use-confirm'
import { useModel } from '@/hooks/use-model'
import { useTable } from '@/hooks/use-table'
import { useToast } from '@/hooks/use-toast'
import { BookIcon } from '@/components/bs-icons/knowledge'
import { LoadIcon } from '@/components/bs-icons/loading'
import Table from '@/components/table'
import SearchForm, {
  type TableFormSearchConfig,
} from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import TableOpButtonGroup from '@/components/table/table-operate-button-group'
import type { TableColumn } from '@/components/table/type'
import {
  copyLibDatabase,
  createFileLib,
  deleteFileLib,
  getKnowledgeModelConfig,
  readFileLibDatabase,
  updateKnowledge,
} from './api'
import CreateKnowledgeCategoryDialog from './components/CreateKnowledgeCategoryDialog'
import type { KnowledgeCategoryTreeNode } from './type'
import Tree from '@/components/tree'
import AuthButton from '@/components/common/auth-button'

type KnowledgeLib = {
  id: number
  name: string
  description?: string
  model?: string | number
  categoryId?: number
  categoryName?: string
  create_time?: string
  update_time?: string
  user_name?: string
  state?: number
  copiable?: boolean
}

type CreateModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onLoadEnd: () => void
  treeData: KnowledgeCategoryTreeNode[]
  mode?: 'create' | 'edit'
  currentLib?: KnowledgeLib | null
}

const ROOT_CATEGORY_VALUE = '0'
const CATEGORY_TREE_FIELD_NAMES = {
  key: 'id',
  title: 'name',
  children: 'children',
}

// 知识库状态
const enum KnowledgeBaseStatus {
  Unpublished = 0,
  Published = 1, // 文档知识库构建成功的状态
  Copying = 2,
  Rebuilding = 3, // 文档知识库重建中的状态
  Failed = 4, // 文档知识库重建失败的状态
}
const COPIED_PENDING_TIMEOUT_MS = 30 * 1000

function buildCategoryPathMap(
  treeData: KnowledgeCategoryTreeNode[],
  parentNames: string[] = []
) {
  return treeData.reduce((pathMap, node) => {
    const currentPath = [...parentNames, node.name]
    pathMap.set(String(node.id), currentPath.join(' / '))

    if (node.children?.length) {
      buildCategoryPathMap(node.children, currentPath).forEach(
        (label, value) => {
          pathMap.set(value, label)
        }
      )
    }

    return pathMap
  }, new Map<string, string>())
}

function CreateModal({
  open,
  onOpenChange,
  onLoadEnd,
  treeData,
  mode = 'create',
  currentLib = null,
}: CreateModalProps) {
  const { t } = useTranslation('knowledge')
  const navigate = useNavigate()
  const { activeSpace } = useAuth()

  const nameRef = useRef<HTMLInputElement | null>(null)
  const descRef = useRef<HTMLTextAreaElement | null>(null)
  const [modelId, setModelId] = useState('')
  const [selectedCategoryId, setSelectedCategoryId] = useState('')
  const [isCategoryPopoverOpen, setIsCategoryPopoverOpen] = useState(false)
  const [categorySearchValue, setCategorySearchValue] = useState('')

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isModelChanged, setIsModelChanged] = useState(false)

  const { embeddings, isLoading } = useModel()
  const categoryPathMap = useMemo(
    () => buildCategoryPathMap(treeData),
    [treeData]
  )
  const selectedCategoryLabel = useMemo(() => {
    if (selectedCategoryId === ROOT_CATEGORY_VALUE) {
      return t('categoryRootOption')
    }

    if (!selectedCategoryId) {
      return ''
    }

    return categoryPathMap.get(selectedCategoryId) || ''
  }, [categoryPathMap, selectedCategoryId, t])
  const modelDefaultValue = useMemo(() => {
    if (!modelId || embeddings.length === 0) return []
    const normalizedValue = String(modelId)
    for (const option of embeddings) {
      const model = option.children?.find(
        (item) => String(item.value) === normalizedValue
      )
      if (model) {
        return [
          { value: option.value, label: option.label },
          { value: model.value, label: model.label },
        ]
      }
    }
    return []
  }, [modelId, embeddings])
  // 统一处理模型数据获取
  useEffect(() => {
    if (!open) return

    const fetchModelData = async () => {
      try {
        if (mode === 'create') {
          const config = await getKnowledgeModelConfig()
          setModelId(String(config.embedding_model_id || ''))
          setSelectedCategoryId('')
        } else {
          setModelId(String(currentLib?.model || ''))
          setSelectedCategoryId(
            currentLib?.categoryId !== undefined &&
              currentLib?.categoryId !== null
              ? String(currentLib.categoryId)
              : ''
          )
        }

        if (mode === 'edit' && currentLib) {
          // 使用 setTimeout 确保 DOM 已经渲染
          setTimeout(() => {
            if (nameRef.current) nameRef.current.value = currentLib.name || ''
            if (descRef.current)
              descRef.current.value = currentLib.description || ''
          }, 0)
        }
      } catch (error) {
        console.error('Failed to load model data:', error)
        message({
          variant: 'error',
          description: t('loadModelFailed'),
        })
      }
    }

    fetchModelData()
  }, [open, mode, currentLib])

  useEffect(() => {
    // 当弹窗关闭时，清空所有内部状态
    if (!open) {
      setModelId('')
      setIsSubmitting(false)
      setIsModelChanged(false)
      setSelectedCategoryId('')
      setIsCategoryPopoverOpen(false)
      setCategorySearchValue('')
      setError({ name: false, desc: false, category: false })
    }
  }, [open])

  const { message } = useToast()
  const [error, setError] = useState({
    name: false,
    desc: false,
    category: false,
  })

  const handleCategorySelect = (selectedKeys: (string | number)[]) => {
    const selectedKey = selectedKeys[0]

    if (selectedKey === undefined) {
      return
    }

    setSelectedCategoryId(String(selectedKey))
    setError((previousState) => ({ ...previousState, category: false }))
    setIsCategoryPopoverOpen(false)
    setCategorySearchValue('')
  }

  const handleRootCategorySelect = () => {
    setSelectedCategoryId(ROOT_CATEGORY_VALUE)
    setError((previousState) => ({ ...previousState, category: false }))
    setIsCategoryPopoverOpen(false)
    setCategorySearchValue('')
  }

  const handleCategoryPopoverChange = (nextOpen: boolean) => {
    setIsCategoryPopoverOpen(nextOpen)

    if (!nextOpen) {
      setCategorySearchValue('')
    }
  }

  const handleCreate = async (_e: React.MouseEvent, isImport = false) => {
    const name = nameRef.current?.value || '' // 名称（默认空字符串，避免null）
    let desc = descRef.current?.value || '' // 描述（默认空字符串）

    // 1. 定义默认描述的"固定文本部分"（不含名称）
    const defaultDescPrefix = t('defaultDescPrefix')
    const defaultDescSuffix = t('defaultDescSuffix')
    // 固定文本总长度 = 前缀长度 + 后缀长度
    const fixedTextLength = defaultDescPrefix.length + defaultDescSuffix.length
    // 名称可占用的最大长度 = 200 - 固定文本长度（确保名称+固定文本≤200）
    const maxNameLengthForDefaultDesc = 200 - fixedTextLength

    // 2. 未输入描述时，生成默认描述（严格控制总长度≤200）
    if (!desc) {
      // 情况1：名称长度 ≤ 可占用最大长度 → 直接拼接生成默认描述
      if (name.length <= maxNameLengthForDefaultDesc) {
        desc = `${defaultDescPrefix}${name}${defaultDescSuffix}`
      }
      // 情况2：名称长度 > 可占用最大长度 → 截断名称后再拼接
      else {
        desc = ''
      }
    }

    // 3. 原有校验逻辑（仅针对用户手动输入的描述，默认描述已确保≤200）
    if (!name) {
      handleError(t('lib.enterLibraryName'))
      return
    }
    if (name.length > 200) {
      handleError(t('lib.nameLengthLimit'))
      return
    }

    if (!selectedCategoryId) {
      setError((previousState) => ({ ...previousState, category: true }))
      handleError(t('parentCategoryRequired'))
      return
    }

    // 仅校验用户手动输入的描述（默认描述已控制长度，可跳过）
    if (descRef.current?.value && desc.length > 200) {
      handleError(t('lib.descriptionLimit'))
      return
    }

    setIsSubmitting(true)
    if (mode === 'create') {
      await captureAndAlertRequestErrorHoc(
        createFileLib(
          {
            name,
            description: desc,
            model: modelId,
            categoryId: selectedCategoryId
              ? Number(selectedCategoryId)
              : undefined,
            type: 0,
          },
          activeSpace?.id
        ).then((res) => {
          window.libname = [name, desc]
          if (isImport) {
            navigate({
              to: '/space/resource/knowledge/upload/$id',
              params: { id: String(res.id) },
            })
          } else {
            navigate({
              to: '/space/resource/knowledge/$id',
              params: { id: String(res.id) },
            })
          }
          onOpenChange(false) // 修复：用onOpenChange关闭弹窗
        })
      ).finally(() => {
        setIsSubmitting(false)
      })
    } else {
      if (!currentLib) {
        message({ variant: 'error', description: t('libNotFound') })
        return
      }
      const data = {
        model_id: modelId,
        model_type: 'embedding',
        knowledge_id: currentLib.id,
        knowledge_name: name,
        description: desc,
        categoryId: selectedCategoryId
          ? Number(selectedCategoryId)
          : undefined,
      }
      await captureAndAlertRequestErrorHoc(
        updateKnowledge(data, activeSpace?.id)
          .then((res) => {
            message({
              variant: 'success',
              description: t('updateSuccess'),
            })
            onOpenChange(false) // 修复：用onOpenChange关闭弹窗（替代原setOpen）
            onLoadEnd()
          })
          .catch((error) => {
            message({
              variant: 'error',
              description: error || t('updateFailedRetry'),
            })
            onOpenChange(false) // 错误时也关闭弹窗，避免状态卡住
          })
      ).finally(() => {
        setIsSubmitting(false)
      })
    }
  }

  const handleError = (text: string) => {
    message({
      variant: 'error',
      description: text,
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[625px]'>
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? t('lib.createLibrary') : t('settings')}
          </DialogTitle>
        </DialogHeader>
        <div className='flex flex-col gap-4 py-2'>
          <div className=''>
            <div className='mb-[10px] flex'>
              <label htmlFor='name' className='atai-label '>
                {t('lib.libraryName')}
              </label>
              <span className='text-red-500'>*</span>
            </div>
            <Input
              name='name'
              ref={nameRef}
              defaultValue={
                mode === 'edit' && currentLib ? currentLib.name : ''
              }
              placeholder={t('lib.enterLibraryName')}
              className={`col-span-3 ${error.name && 'border-red-400'}`}
            />
          </div>
          <div className=''>
            <div className='mb-[10px] flex'>
              <label htmlFor='desc' className='atai-label'>
                {t('desc')}
              </label>
            </div>
            <Textarea
              id='desc'
              ref={descRef}
              defaultValue={
                mode === 'edit' && currentLib ? currentLib.description : ''
              }
              placeholder={t('descPlaceholder')}
              rows={8}
              className={`col-span-3 ${error.desc && 'border-red-400'}`}
            />
          </div>
          <div className=''>
            <div className='mb-[10px] flex'>
              <label htmlFor='model' className='atai-label'>
                {t('embeddingModelSelect')}
              </label>
            </div>
            {isLoading ? (
              <div className='flex items-center gap-2 rounded-sm border bg-gray-50 p-3'>
                <LoadIcon className='h-4 w-4 animate-spin' />
                <span className='text-sm text-gray-600'>
                  {t('loadingModelList')}
                </span>
              </div>
            ) : embeddings.length > 0 ? (
              <Cascader
                selectPlaceholder=''
                close
                options={embeddings}
                defaultValue={modelDefaultValue}
                disabled={mode === 'edit'}
                onChange={(
                  _vals: string[],
                  selectedOptions: Array<{ value: string; label: string }>
                ) => {
                  const selected = selectedOptions[selectedOptions.length - 1]
                  if (!selected) return
                  setModelId(String(selected.value))
                  if (mode === 'edit') setIsModelChanged(true)
                }}
              />
            ) : (
              <div className='rounded-sm border bg-gray-50 p-3 text-sm text-gray-600'>
                {t('noAvailableModels')}
              </div>
            )}
            {mode === 'edit' && isModelChanged && (
              <p className='mt-1 flex items-center gap-1 text-sm text-red-500'>
                <CircleAlert className='h-4 w-4' color='#ef4444' />
                {t('embeddingModelChangeWarning')}
              </p>
            )}
          </div>
          <div className=''>
            <div className='mb-[10px] flex'>
              <label
                htmlFor='knowledge-library-category'
                className='atai-label'
              >
                {t('lib.choose')}
              </label>
              <span className='text-red-500'>*</span>
            </div>
            <Popover
              open={isCategoryPopoverOpen}
              onOpenChange={handleCategoryPopoverChange}
            >
              <PopoverTrigger asChild>
                <Button
                  id='knowledge-library-category'
                  type='button'
                  variant='outline'
                  className={`w-full justify-between px-3 font-normal ${error.category ? 'border-red-400' : ''
                    }`}
                >
                  <span
                    className={`truncate text-left ${selectedCategoryLabel
                      ? 'text-foreground'
                      : 'text-muted-foreground'
                      }`}
                  >
                    {selectedCategoryLabel || t('lib.choosePlaceholder')}
                  </span>
                  <ChevronDown className='h-4 w-4 shrink-0 opacity-50' />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className='w-[360px] p-3'
                align='start'
                onWheel={(event) => event.stopPropagation()}
              >
                <div className='flex flex-col gap-3'>
                  <Input
                    value={categorySearchValue}
                    placeholder={t('parentCategoryPlaceholder')}
                    onChange={(event) =>
                      setCategorySearchValue(event.target.value)
                    }
                  />
                  <div className='max-h-[320px] overflow-auto rounded-sm border p-2'>
                    <Tree
                      className='w-full'
                      treeData={treeData}
                      fieldNames={CATEGORY_TREE_FIELD_NAMES}
                      checkable={false}
                      selectable
                      defaultExpandedAll
                      searchValue={categorySearchValue}
                      selectedKeys={
                        selectedCategoryId &&
                          selectedCategoryId !== ROOT_CATEGORY_VALUE
                          ? [Number(selectedCategoryId)]
                          : []
                      }
                      onSelect={handleCategorySelect}
                    />
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant='outline' className='h-8 px-8'>
              {t('cancel')}
            </Button>
          </DialogClose>
          {mode === 'create' ? (
            <>
              <Button
                variant='outline'
                className='flex h-8 px-8'
                onClick={(e) => handleCreate(e, false)}
                disabled={isSubmitting}
              >
                {isSubmitting && <LoadIcon className='mr-1' />}
                {t('finishCreate')}
              </Button>
              <Button
                type='submit'
                className='flex h-8 px-8'
                onClick={(e) => handleCreate(e, true)}
                disabled={isSubmitting}
              >
                {isSubmitting && <LoadIcon className='mr-1' />}
                {t('createImport')}
              </Button>
            </>
          ) : (
            <Button
              type='submit'
              className='flex h-8 px-8'
              onClick={(e) => handleCreate(e, false)}
              disabled={isSubmitting}
            >
              {isSubmitting && <LoadIcon className='mr-1' />}
              {t('confirm')}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const doing: Record<string, boolean> = {} // 记录copy中的知识库
/**
 * 文档知识库列表页，负责列表查询、创建、复制、设置与分类管理入口。
 * @returns 文档知识库管理页面。
 */
export default function KnowledgeFile() {
  const [open, setOpen] = useState(false)
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false)
  const { userInfo, activeSpace } = useAuth()
  const isAdmin = userInfo?.id === 'admin'
  const { t } = useTranslation('knowledge')
  const { message } = useToast()
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [currentSettingLib, setCurrentSettingLib] = useState(null)
  const [copyLoadingId, setCopyLoadingId] = useState<string | null>(null)
  const [pendingCopiedIds, setPendingCopiedIds] = useState<
    Record<string, number>
  >({})
  const [modalKey, setModalKey] = useState(0) // 用于强制重新渲染弹窗
  const [typeTreeData, setTypeTreeData] = useState<KnowledgeCategoryTreeNode[]>(
    []
  )
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isPollingRef = useRef(false)
  const isSilentPollingReloadRef = useRef(false)
  const prevStateMapRef = useRef<Record<string, number | undefined>>({})
  const cachedPage =
    typeof window !== 'undefined' && window.LibPage?.type === 'file'
      ? Number(window.LibPage.page)
      : undefined
  const initialPage = Number.isFinite(cachedPage) ? cachedPage : 1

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
      keyword: '',
      category_id: '',
    },
    apiFn: async (params) => {
      try {
        const res = await readFileLibDatabase(
          {
            page: params.page ?? params.current ?? 1,
            pageSize: params.size ?? 10,
            name: params.keyword,
            type: 0,
            category_id: params.category_id,
          },
          activeSpace?.id
        )
        return {
          data: {
            content: res?.data || [],
            page: { total: res?.total || 0 },
          },
          error: null,
        }
      } catch (error) {
        return {
          data: { content: [], page: { total: 0 } },
          error,
        }
      }
    },
  })

  const reloadRef = useRef(reload)

  /**
   * 拉取最新的知识库分类树，供筛选和创建分类弹窗共用。
   */
  async function loadCategoryTree() {
    try {
      if (!activeSpace?.id) {
        return
      }
      const res = await knowledgeKnowledgeCategoryTreeGet({
        space_id: activeSpace?.id,
      })
      setTypeTreeData(res?.data || [])
    } catch (_error) {
      setTypeTreeData([])
    }
  }

  useEffect(() => {
    reloadRef.current = reload
    void loadCategoryTree()
  }, [reload, activeSpace])

  /**
   * 分类创建成功后刷新分类树，确保筛选项和后续创建知识库都能立即使用。
   */
  async function handleCreateCategorySuccess() {
    await loadCategoryTree()
  }

  /**
   * 打开创建分类弹窗。
   */
  function handleOpenCreateCategoryDialog() {
    setCreateCategoryOpen(true)
  }

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current)
      pollTimerRef.current = null
    }
  }, [])

  const pollKnowledgeList = useCallback(async () => {
    if (isPollingRef.current) return
    isPollingRef.current = true
    try {
      isSilentPollingReloadRef.current = true
      await reloadRef.current()
    } finally {
      isSilentPollingReloadRef.current = false
      isPollingRef.current = false
    }
  }, [])

  // 轮询状态管理：Copying/Rebuilding 与“新复制出的未就绪知识库”都保持加载态
  useEffect(() => {
    const nextStateMap: Record<string, number | undefined> = {}
    const visibleIdSet = new Set<string>()
    const now = Date.now()

    datalist.forEach((item) => {
      const id = String(item.id)
      visibleIdSet.add(id)
      const currState = item.state
      const prevState = prevStateMapRef.current[id]
      if (
        doing[id] &&
        prevState === KnowledgeBaseStatus.Copying &&
        currState === KnowledgeBaseStatus.Published
      ) {
        message({
          variant: 'success',
          description: t('copyCompleted', { name: item.name }),
        })
        delete doing[id]
      }
      nextStateMap[id] = currState
    })

    prevStateMapRef.current = nextStateMap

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
    )
    const hasPendingCopied = Object.keys(pendingCopiedIds).length > 0

    if (hasPendingState || hasPendingCopied) {
      if (!pollTimerRef.current) {
        void pollKnowledgeList()
        pollTimerRef.current = setInterval(() => {
          void pollKnowledgeList()
        }, 1000)
      }
      return
    }

    stopPolling()
  }, [datalist, message, pendingCopiedIds, pollKnowledgeList, stopPolling, t])

  useEffect(() => {
    return () => {
      stopPolling()
      isPollingRef.current = false
      isSilentPollingReloadRef.current = false
    }
  }, [stopPolling])

  const handleDelete = (id: number) => {
    confirm({
      title: t('prompt'),
      desc: t('lib.confirmDeleteLibrary'),
      destructive: true,
      onOk: async () => {
        await captureAndAlertRequestErrorHoc(
          deleteFileLib(id, activeSpace?.id).then(() => reload())
        )
      },
    })
  }

  const handleOpenSettings = (lib: any) => {
    // 1. 深拷贝：彻底断开与原 lib 的引用关联（解决嵌套属性引用不变问题）
    const newCurrentLib = JSON.parse(JSON.stringify(lib))
    // 2. 注入唯一标识：即使数据完全相同，也让 currentSettingLib 引用绝对唯一
    newCurrentLib.__updateKey = Date.now() // 每次点击生成不同的时间戳

    setCurrentSettingLib(newCurrentLib) // 此时传递的是完全新的对象引用
    setSettingsOpen(true)
    setModalKey((prev) => prev + 1) // 保留 modalKey 确保弹窗重新挂载
  }

  const handleSettingsClose = (isOpen: boolean) => {
    setSettingsOpen(isOpen)
    if (!isOpen) {
      setCurrentSettingLib(null)
    }
  }

  // 进详情页前缓存 page, 临时方案
  const handleCachePage = () => {
    window.LibPage = { page, type: 'file' }
  }

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.LibPage?.type === 'file') {
      delete window.LibPage
    }
  }, [])

  // copy
  const handleCopy = async (elem: any) => {
    const newName = t('copyName', { name: elem.name })
    if (newName.length > 200) {
      message({
        title: t('operationFailed'),
        variant: 'error',
        description: t('copyNameTooLong'),
      })

      setCopyLoadingId(null)

      setModalKey((prev) => prev + 1)
      return
    }

    setCopyLoadingId(elem.id)
    doing[elem.id] = true

    try {
      const copied = await copyLibDatabase(elem.id, activeSpace?.id)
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
      await pollKnowledgeList()
    } catch (error) {
      const errorMessage =
        typeof error === 'string'
          ? error
          : (error as any)?.message || t('copyFailed')
      message({
        variant: 'error',
        description: errorMessage,
      })
    } finally {
      setCopyLoadingId(null)
      setModalKey((prev) => prev + 1)
    }
  }

  const searchOptions: TableFormSearchConfig = useMemo(
    () => ({
      searchFields: [
        {
          label: t('lib.libraryName'),
          key: 'keyword',
          type: 'input',
          placeholder: t('lib.searchPlaceholder'),
          layout: { lg: 8, md: 8, sm: 12 },
        },
        {
          label: t('lib.choose'),
          key: 'category_id',
          type: 'tree',
          placeholder: t('lib.choosePlaceholder'),
          tree: {
            treeData: typeTreeData,
          },
          layout: { lg: 8, md: 8, sm: 12 },
        },
      ],
    }),
    [t, typeTreeData]
  )

  const columns: TableColumn<KnowledgeLib>[] = useMemo(
    () => [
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
          <div className='flex items-center gap-2'>
            <div className='flex size-12 h-[40px] w-[40px] items-center justify-center rounded-sm text-white'>
              <BookIcon className='text-primary size-10' />
            </div>
            <div>
              <div className='flex w-[264px] max-w-[500px] items-center gap-2 truncate pt-2 text-[14px] font-medium'>
                {record?.name}
              </div>
              <QuestionTooltip
                content={record?.description || ''}
                error={false}
                className='w-full text-start'
              >
                <div className='max-w-[500px] truncate pt-1 text-[12px] text-[#5A5A5A]'>
                  {record?.description || ''}
                </div>
              </QuestionTooltip>
            </div>
          </div>
        ),
      },
      {
        key: 'modelName',
        title: t('lib.model'),
        dataIndex: 'modelName',
        align: 'center',
        render: (value) => value || '--',
      },
      {
        key: 'categoryName',
        title: t('lib.type'),
        dataIndex: 'categoryName',
        align: 'center',
        render: (value) => value || '--',
      },
      {
        key: 'createdTime',
        title: t('createTime'),
        dataIndex: 'createdTime',
        align: 'center',
        render: (value) => (value ? String(value).replace('T', ' ') : '--'),
      },
      {
        key: 'updatedTime',
        title: t('updateTime'),
        dataIndex: 'updatedTime',
        align: 'center',
        render: (value) => (value ? String(value).replace('T', ' ') : '--'),
      },
      {
        key: 'userName',
        title: t('lib.createUser'),
        dataIndex: 'userName',
        align: 'center',
        render: (value) => value || '--',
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
            copyLoadingId === record?.id
          if (isRowPending) {
            return (
              <div className='border-primary/20 bg-primary/5 text-primary/90 pointer-events-none inline-flex h-7 items-center gap-1.5 rounded-sm border px-2 text-xs'>
                <LoadIcon className='!text-primary size-3' />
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
                e.stopPropagation()
                window.libname = [record?.name, record?.description]
                navigate({
                  to: '/space/resource/knowledge/$id',
                  params: { id: String(record?.id) },
                })
                handleCachePage()
              },
            },
            {
              label: t('lib.copy'),
              isShow: canOperate,
              className: !canCopy ? 'opacity-50' : '',
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                e.stopPropagation()
                if (!canCopy) return
                handleCopy(record as KnowledgeLib)
              },
            },
            {
              label: t('settings'),
              isShow: canOperate,
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                e.stopPropagation()
                handleOpenSettings(record as KnowledgeLib)
              },
            },
            {
              label: t('delete'),
              isShow: canOperate,
              onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                e.stopPropagation()
                handleDelete(record?.id as number)
              },
            },
          ]
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <TableOpButtonGroup renderList={renderList} />
            </div>
          )
        },
      },
    ],
    [
      copyLoadingId,
      handleCopy,
      handleDelete,
      handleOpenSettings,
      handleCachePage,
      isAdmin,
      navigate,
      pendingCopiedIds,
      t,
    ]
  )

  return (
    <div className='relative flex h-full flex-col overflow-hidden'>
      <TableLayout
        className='max-h-full min-h-0 flex-1 p-0'
        tableSearchRender={
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <AuthButton
                code={['space:resource:createTree']}
              >
                <Button
                  variant='outline'
                  className='px-8'
                  onClick={handleOpenCreateCategoryDialog}
                >
                  {t('createCategory')}
                </Button>
              </AuthButton>
              <Button
                className='px-8 text-[#FFFFFF]'
                onClick={() => setOpen(true)}
              >
                {t('createLib')}
              </Button>
            </div>
            <SearchForm
              options={searchOptions}
              onSearch={(values) => {
                search({
                  keyword: values.keyword || '',
                  category_id: values.category_id || '',
                })
              }}
              onReset={() => reset()}
            />
          </div>
        }
      >
        <Table
          data={datalist}
          loading={loading && !isSilentPollingReloadRef.current}
          columns={columns}
          rowKey='id'
          pagination={pagination}
        />
      </TableLayout>

      {/* 创建弹窗 */}
      <CreateModal
        open={open}
        onOpenChange={setOpen}
        onLoadEnd={() => { }}
        treeData={typeTreeData}
        mode='create'
      />

      <CreateKnowledgeCategoryDialog
        open={createCategoryOpen}
        treeData={typeTreeData}
        onOpenChange={setCreateCategoryOpen}
        onSuccess={handleCreateCategorySuccess}
      />

      {/* 编辑（设置）弹窗 - 使用 key 强制重新渲染 */}
      {settingsOpen && (
        <CreateModal
          key={`settings-modal-${modalKey}`}
          open={settingsOpen}
          onOpenChange={handleSettingsClose}
          onLoadEnd={reload}
          treeData={typeTreeData}
          mode='edit'
          currentLib={currentSettingLib}
        />
      )}
    </div>
  )
}
