import { useEffect, useMemo, useState } from 'react'
import {
  knowledgeKnowledgeCategoryCreatePost,
} from '@/servers'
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
} from '@gce/ui'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useToast } from '@/hooks/use-toast'
import Tree from '@/components/tree'
import type {
  CreateKnowledgeCategoryDialogProps,
  CreateKnowledgeCategoryFormState,
  KnowledgeCategoryTreeNode,
} from '../type'
import { useAuth } from '@/context/auth-provider'

const ROOT_CATEGORY_VALUE = '0'
const CATEGORY_NAME_MAX_LENGTH = 200
const CATEGORY_TREE_FIELD_NAMES = {
  key: 'id',
  title: 'name',
  children: 'children',
}

/**
 * 构建分类 ID 到完整层级路径的映射，便于在触发器中展示已选父分类。
 * @param treeData 分类树原始数据。
 * @param parentNames 当前递归路径上的父分类名称。
 * @returns 分类 ID 和完整路径文案的映射。
 */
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

/**
 * 知识库分类创建弹窗，负责表单录入、校验和提交。
 * @param props 弹窗开关、分类树和创建成功后的回调。
 * @returns 分类创建弹窗节点。
 */
export default function CreateKnowledgeCategoryDialog({
  open,
  treeData,
  onOpenChange,
  onSuccess,
}: CreateKnowledgeCategoryDialogProps) {
  const { t } = useTranslation('knowledge')
  const { message } = useToast()
  const [formState, setFormState] = useState<CreateKnowledgeCategoryFormState>({
    name: '',
    remark: '',
    parentId: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isParentCategoryPopoverOpen, setIsParentCategoryPopoverOpen] =
    useState(false)
  const [parentCategorySearchValue, setParentCategorySearchValue] = useState('')
  const { activeSpace } = useAuth()
  const categoryPathMap = useMemo(
    () => buildCategoryPathMap(treeData),
    [treeData]
  )
  const selectedParentCategoryLabel = useMemo(() => {
    if (formState.parentId === ROOT_CATEGORY_VALUE) {
      return t('categoryRootOption')
    }

    if (!formState.parentId) {
      return ''
    }

    return categoryPathMap.get(formState.parentId) || ''
  }, [categoryPathMap, formState.parentId, t])

  useEffect(() => {
    if (!open) {
      resetForm()
    }
  }, [open])

  /**
   * 关闭或取消后重置表单，避免上一次输入残留。
   */
  function resetForm() {
    setFormState({
      name: '',
      remark: '',
      parentId: '',
    })
    setIsSubmitting(false)
    setIsParentCategoryPopoverOpen(false)
    setParentCategorySearchValue('')
  }
  /**
   * 处理树形选择器中的父分类单选，并在选中后收起浮层。
   * @param selectedKeys 树组件返回的当前选中分类 ID 列表。
   */
  function handleParentCategorySelect(selectedKeys: (string | number)[]) {
    const selectedKey = selectedKeys[0]

    if (selectedKey === undefined) {
      return
    }

    setFormState((previousState) => ({
      ...previousState,
      parentId: String(selectedKey),
    }))
    setIsParentCategoryPopoverOpen(false)
    setParentCategorySearchValue('')
  }

  /**
   * 选择创建为一级分类，并立即关闭树形选择浮层。
   */
  function handleRootCategorySelect() {
    setFormState((previousState) => ({
      ...previousState,
      parentId: ROOT_CATEGORY_VALUE,
    }))
    setIsParentCategoryPopoverOpen(false)
    setParentCategorySearchValue('')
  }

  /**
   * 统一处理父分类树形选择器的开关，关闭时清空搜索词。
   * @param nextOpen 浮层的下一状态。
   */
  function handleParentCategoryPopoverChange(nextOpen: boolean) {
    setIsParentCategoryPopoverOpen(nextOpen)

    if (!nextOpen) {
      setParentCategorySearchValue('')
    }
  }

  /**
   * 统一处理弹窗开关，关闭时顺便清理表单状态。
   * @param nextOpen 弹窗的下一状态。
   */
  function handleDialogChange(nextOpen: boolean) {
    if (!nextOpen) {
      resetForm()
    }
    onOpenChange(nextOpen)
  }

  /**
   * 提交创建分类请求，并在成功后刷新父层分类树。
   */
  async function handleSubmit() {
    if (!activeSpace?.id) {
      return
    }
    const name = formState.name.trim()
    const remark = formState.remark?.trim() || ''

    if (!name) {
      message({
        variant: 'error',
        description: t('categoryNameRequired'),
      })
      return
    }

    if (name.length > CATEGORY_NAME_MAX_LENGTH) {
      message({
        variant: 'error',
        description: t('categoryNameLengthLimit'),
      })
      return
    }

    if (!formState.parentId) {
      message({
        variant: 'error',
        description: t('parentCategoryRequired'),
      })
      return
    }

    const payload = {
      name,
      parentId: Number(formState.parentId),
      remark: remark || undefined,
      spaceId: activeSpace?.id,
    }

    setIsSubmitting(true)

    try {
      await knowledgeKnowledgeCategoryCreatePost(payload)
      await onSuccess()
      message({
        variant: 'success',
        description: t('createCategorySuccess'),
      })
      handleDialogChange(false)
    } catch (error) {
      message({
        variant: 'error',
        description:
          (error as { message?: string })?.message || t('createCategoryFailed'),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogChange}>
      <DialogContent className='sm:max-w-[625px]'>
        <DialogHeader>
          <DialogTitle>{t('categoryDialogTitle')}</DialogTitle>
        </DialogHeader>
        <div className='flex flex-col gap-4 py-2'>
          <div>
            <div className='mb-[10px] flex'>
              <label htmlFor='knowledge-category-name' className='atai-label'>
                {t('categoryName')}
              </label>
              <span className='text-red-500'>*</span>
            </div>
            <Input
              id='knowledge-category-name'
              value={formState.name}
              placeholder={t('categoryNamePlaceholder')}
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              onChange={(event) =>
                setFormState((previousState) => ({
                  ...previousState,
                  name: event.target.value,
                }))
              }
            />
          </div>

          <div>
            <div className='mb-[10px] flex'>
              <label htmlFor='knowledge-category-remark' className='atai-label'>
                {t('categoryDescription')}
              </label>
            </div>
            <Textarea
              id='knowledge-category-remark'
              value={formState.remark}
              placeholder={t('categoryDescriptionPlaceholder')}
              rows={8}
              onChange={(event) =>
                setFormState((previousState) => ({
                  ...previousState,
                  remark: event.target.value,
                }))
              }
            />
          </div>

          <div>
            <div className='mb-[10px] flex'>
              <label htmlFor='knowledge-category-parent' className='atai-label'>
                {t('parentCategory')}
              </label>
              <span className='text-red-500'>*</span>
            </div>
            <Popover
              open={isParentCategoryPopoverOpen}
              onOpenChange={handleParentCategoryPopoverChange}
            >
              <PopoverTrigger asChild>
                <Button
                  id='knowledge-category-parent'
                  type='button'
                  variant='outline'
                  className='w-full justify-between px-3 font-normal'
                >
                  <span
                    className={`truncate text-left ${selectedParentCategoryLabel
                      ? 'text-foreground'
                      : 'text-muted-foreground'
                      }`}
                  >
                    {selectedParentCategoryLabel ||
                      t('parentCategoryPlaceholder')}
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
                    value={parentCategorySearchValue}
                    placeholder={t('parentCategoryPlaceholder')}
                    onChange={(event) =>
                      setParentCategorySearchValue(event.target.value)
                    }
                  />
                  <div className='max-h-[320px] overflow-auto rounded-sm border p-2'>
                    <button
                      type='button'
                      className={`mb-2 flex w-full rounded px-2 py-1.5 text-left text-sm transition-colors ${formState.parentId === ROOT_CATEGORY_VALUE
                        ? 'bg-accent text-accent-foreground'
                        : 'hover:bg-accent hover:text-accent-foreground'
                        }`}
                      onClick={handleRootCategorySelect}
                    >
                      {t('categoryRootOption')}
                    </button>
                    <Tree
                      className='w-full'
                      treeData={treeData}
                      fieldNames={CATEGORY_TREE_FIELD_NAMES}
                      checkable={false}
                      selectable
                      defaultExpandedAll
                      searchValue={parentCategorySearchValue}
                      selectedKeys={
                        formState.parentId &&
                          formState.parentId !== ROOT_CATEGORY_VALUE
                          ? [Number(formState.parentId)]
                          : []
                      }
                      onSelect={handleParentCategorySelect}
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
          <Button
            className='h-8 px-8'
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {t('create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
