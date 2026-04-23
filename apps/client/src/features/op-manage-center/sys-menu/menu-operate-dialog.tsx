import { useToast } from "@/hooks/use-toast";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { sysMenuAddPost, sysMenuUpdatePost, sysMenuTreeGet, type SysMenuTreeVO, type SysMenuCreateReqDTO, sysMenuUpdatePostBody } from "@/servers";
import { icons as lucideIcons, type LucideIcon, X } from 'lucide-react'
import Cascader from "@gce/ui/custom/cascader";
import DialogComp from "@/components/common/dialog";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form';
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel, Textarea,
  Input, Label, RadioGroup, RadioGroupItem, Button,
  Dialog, DialogContent, DialogHeader, DialogTitle, Switch, ScrollArea, Skeleton
} from '@gce/ui'
import { cn } from "@/lib/utils";
type FormModel = SysMenuCreateReqDTO & {
  id: string
}
type Props = {
  onChange: () => void
}
// 注意初始化，一定要跟zod定义的类型一致否则校验不了报错
const DEFAULT_FORM: FormModel = {
  id: '',
  name: '',
  systemType: undefined,
  type: 1, //1目录，2菜单，3按钮
  linkUrl: '',
  iconUrl: '',
  parentId: '',
  code: '',
  status: 1, //1启用 0 禁用
  sort: 0,
  ext: ''
};

export const renderLucideIcon = (name?: string, className?: string) => {
  if (!name) return null
  const IconComp = lucideIcons?.[name as keyof typeof lucideIcons] as LucideIcon | undefined
  if (!IconComp) return null
  return <IconComp className={className} />
}

// @ts-ignore
const CreateMenu = forwardRef(({ onChange }: Props, ref) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const initForm = () => {
    return DEFAULT_FORM as FormModel
  };
  const formSchema = sysMenuUpdatePostBody.extend({
    name: z.string().min(1, t('page.system.menu.form.placeMenuName')),
    linkUrl: z.string().optional(),
    code: z.string().min(1, t('page.system.menu.form.placeMenuCode')),
    sort: z.number().min(0, t('page.system.menu.form.placeMenuSort')),
    status: z.number().min(0, t('page.system.menu.form.placeMenuStatus')),
    parentId: z.string().optional()/* .min(1, t('page.system.menu.form.placeParentMenu')) */,
    type: z.number().min(1, t('page.system.menu.form.placeMenuType')),
  }).superRefine((data, ctx) => {
    // 自定义校验
    const { type, parentId, linkUrl } = data;
    if (type === 2) {
      if (!linkUrl || linkUrl.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          message: t('page.system.menu.form.placeMenuLinkUrl'),
          path: ['linkUrl'],
        });
      }
    }
    if (type === 3) {
      if (!parentId || parentId.trim() === '') {
        ctx.addIssue({
          code: 'custom',
          message: t('page.system.menu.form.placeParentMenu'),
          path: ['parentId'],
        });
      } else if (parentId && findTreeItem(undefined, parentId).type !== 2) {
        ctx.addIssue(
          {
            code: 'custom',
            message: t('page.system.menu.form.btnTypeParentMene'),
            path: ['parentId'],
          }
        )
      }
    }
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [menuType, menuParentId, menuStatus, menuIconUrl] = form.watch(['type', 'parentId', 'status', 'iconUrl'])
  const { message } = useToast();
  const [isEdit, setIsEdit] = useState(false);
  let menuId: any = null;
  const [loading, setLoading] = useState(false)
  useImperativeHandle(ref, () => ({
    async open(item?: SysMenuTreeVO, type = '') {
      setIsEdit(item && type !== 'addChild' ? true : false);
      setOpen(true);
      form.setValue('type', item?.type || 1) //先设置菜单类型
      await getListAPI() //先获取数据

      if (item) {
        menuId = item.id;

        if (type === 'addChild') {
          form.reset({
            ...initForm(),
            parentId: item['id'],
            type: item.type === 2 ? 3 : 2,

          })
        } else {
          const result: Record<string, any> = {}
          for (const [key, value] of Object.entries(initForm())) {
            const k = key as keyof FormModel
            result[k] = (item as FormModel)?.[k] ?? value
          }
          form.reset(result)
        }
      }



    }
  }));
  useEffect(() => {
    if (!open) {
      form.reset({ ...initForm() })
    }
  }, [open])

  const [menuTreeList, setMenuTreeList] = useState<SysMenuTreeVO[]>([])
  const [dealMenuTreeList, setDealMenuTreeList] = useState<any[]>([])
  // 级联把数据转换为label，value形式
  function dealOptions(list: any[], { value = 'id', label = 'name', isLeaf = 'isLeaf', children = 'children' } = {}) {
    let result: any[] = []
    function run(list: any[]) {
      const _resu: any[] = [];
      (list || []).forEach((item) => {
        const pushItem = {
          id: item[value],
          label: item[label],
          value: item[value],
          children: item[children] || undefined,
          isLeaf: item[isLeaf] || undefined
        }
        if (pushItem.isLeaf === undefined) {
          delete pushItem.isLeaf
        }
        if (!pushItem.children) {
          delete pushItem.children
        } else
          if (pushItem.children && pushItem.children.length > 0) {
            pushItem.children = run(pushItem.children)
          }
        _resu.push(pushItem)
      })
      return _resu
    }
    result = run(list)
    return result
  }
  const handleRadioMenuTypeChange = (value?: string) => {
    form.setValue('type', value as any)
    form.setValue('linkUrl', '' as any)
    form.setValue('parentId', '' as any)
    // form.type = value as any;
    // 按钮上级设置全部：菜单，目录
    setCascaderData(menuTreeList);
  };
  const setCascaderData = (data: any[]) => {
    const result = [...dealOptions(getTreeList(data), { value: 'id', label: 'name', isLeaf: 'isLeaf', children: 'children' })]
    // Object.assign(dealMenuTreeList,result)
    setDealMenuTreeList(result)
  }
  const getListAPI = async () => {
    return await sysMenuTreeGet({}).then((res) => {
      // Object.assign(menuTreeList,res.data)
      if (!res.error) {
        setMenuTreeList(res.data?.content || [])
        setCascaderData(res.data?.content || [])
      }
    })
  }


  const handelCascaderChange = (val: string[]) => {
    // setForm((preValue) => ({ ...preValue, parentId: val[val.length - 1] || '' }))
    form.setValue('parentId', val[val.length - 1] || '')
  }
  // 获取路径，回显
  const getCascaderDefaultValue = (parentId: string) => {
    if (!parentId) return []
    const defaultValue = [...getCascaderPath(parentId).map((id: any) => {
      const findItem = findTreeItem(menuTreeList, id) || {}
      return {
        label: findItem.name,
        value: findItem.id
      }
    })]
    return defaultValue
  }
  // 找到父菜单级联的路径回显
  const getCascaderPath = (parentId: string) => {
    let pathList: string[] = []
    function run(list: any[] = [], paths: string[] = []) {
      list.some((item) => {
        if (item.id === parentId) {
          paths.push(parentId);
          pathList = paths;
          return true
        } else {
          item.children && run(item.children as any[], [...paths, item.id,])
        }
      })
    }
    run(menuTreeList, [])
    return pathList
  }
  // 通过id找树型中的数据
  const findTreeItem = (list: any[] = menuTreeList, id: string) => {
    let findItem: any = undefined
    list.find((item: any) => {
      if (item.id === id) {
        findItem = item;
        return true
      } else {
        findItem = findTreeItem(item.children || [], id)
        if (findItem) return true
      }
    })
    return findItem
  }
  function getTreeList(list?: any[], result: any[] = []) {
    const modelType = form.getValues('type');
    console.log('modelType', modelType)
    const typeList = modelType === 1 || modelType === 2 ? [1] : [1, 2];
    (list || []).forEach(menu => {
      if (typeList.includes(menu.type as number) && menuId !== menu.id) {
        const pushItem: Record<string, any> = {
          ...menu
        }
        if (menu.children && menu.children.length > 0) {
          pushItem.children = []
          getTreeList(menu.children as any[], pushItem.children)
          if (pushItem.children.length === 0) {
            delete pushItem.children
          }
        }
        result.push(pushItem)
      }
    })
    console.log('result', result)
    return result
  }

  const handleSubmit = async (formData: FormValues) => {
    const params = {
      ...formData
    }
    const _success = () => {
      setOpen(false);
      message({
        type: 'success',
        description: params.id ? t('common.updateSuccess') : t('common.createSuccess')
      });
      onChange?.();
    }
    setLoading(true)
    const { error, data } = params.id ? await sysMenuUpdatePost(params) : await sysMenuAddPost(params)
    if (!error) {
      _success();
    }
    setLoading(false);
  };

  return (
    <>
      <DialogComp loading={loading} className="w-[700px]" title={isEdit ? t('page.system.menu.form.editMenu') : t('page.system.menu.form.addMenu')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
        <Form {...form}>
          <FormField
            control={form.control}
            name='type'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel >{t('page.system.database.createType')}</FormRequiredLabel>
                <FormControl>
                  <RadioGroup
                    value={menuType as any}
                    onValueChange={handleRadioMenuTypeChange}
                    name='type'
                  >
                    <div className="flex items-center gap-x-6">
                      <div className="flex items-center">
                        <RadioGroupItem value={1 as any} id="dir" />
                        <Label htmlFor="dir" className="px-2"> {t('page.system.menu.dir')}</Label>
                      </div>
                      <div className="flex items-center">
                        <RadioGroupItem value={2 as any} id="menu" />
                        <Label htmlFor="menu" className="px-2">{t('page.system.menu.menu')}</Label>
                      </div>
                      <div className="flex items-center">
                        <RadioGroupItem value={3 as any} id="btn" />
                        <Label htmlFor="btn" className="px-2">{t('page.system.menu.btn')}</Label>
                      </div>
                    </div>
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-wrap gap-x-4 gap-y-0">
            <FormField
              control={form.control}
              name='parentId'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  {menuType === 3 ? <FormRequiredLabel >{t('page.system.menu.form.parentMenu')}</FormRequiredLabel>
                    : <FormLabel >{t('page.system.menu.form.parentMenu')}</FormLabel>}
                  <FormControl>
                    <Cascader
                      placeholder={t('common.pleaseSelect')}
                      defaultValue={getCascaderDefaultValue(menuParentId as string)}
                      options={dealMenuTreeList}
                      allowAnyLevel
                      onChange={(val: string[]) => handelCascaderChange(val)}>
                    </Cascader>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  <FormRequiredLabel >{t('page.system.menu.name')}</FormRequiredLabel>
                  <FormControl>
                    <Input
                      placeholder={t('common.pleaseInput')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='code'
              render={({ field }) => (
                <FormItem className={cn("w-[46%]", menuType !== 2 ? 'w-[calc(92%+16px)]' : '')}>
                  <FormRequiredLabel >{t('page.system.menu.code')}</FormRequiredLabel>
                  <FormControl>
                    <Input
                      placeholder={t('common.pleaseInput')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {menuType === 2 && <FormField
              control={form.control}
              name='linkUrl'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  <FormRequiredLabel >{t('page.system.menu.linkUrl')}</FormRequiredLabel>
                  <FormControl>
                    <Input
                      placeholder={t('common.pleaseInput')}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />}

            <FormField
              control={form.control}
              name='status'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  <FormRequiredLabel >{t('common.status')}</FormRequiredLabel>
                  <FormControl>
                    <div>
                      <Switch
                        name="status"
                        checked={menuStatus ? true : false}
                        onCheckedChange={(val) => { form.setValue('status', val ? 1 : 0) }}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='sort'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  <FormRequiredLabel >{t('page.system.menu.sort')}</FormRequiredLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder={t('common.pleaseInput')}
                      {...field}
                      min={0}
                      onChange={(e) => {
                        const val = e.target.value;
                        // 转为 number，空字符串转为 undefined 或 0
                        field.onChange(val === '' ? 0 : Number(val));
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='iconUrl'
              render={({ field }) => (
                <FormItem className="w-[46%]">
                  <FormLabel >{t('page.system.menu.icon')}</FormLabel>
                  <FormControl>
                    <div className="flex items-center justify-start gap-x-2">
                      <Button variant='outline' onClick={() => setIconPickerOpen(true)}>
                        {menuIconUrl ? renderLucideIcon(menuIconUrl, 'mr-2 size-5') : null}
                        {t('page.system.menu.selectIcon')}
                      </Button>
                      {menuIconUrl && (
                        <Button variant='ghost' size='icon' onClick={() => field.onChange('')}> {/* 不能为undefinde */}
                          <X size={16}></X>
                        </Button>
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name='ext'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.menu.ext')}</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t('common.pleaseInput')}
                    {...field}
                    rows={4}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </Form>
      </DialogComp>
      <IconPickerDialog
        open={iconPickerOpen}
        onOpenChange={setIconPickerOpen}
        onSelect={(name) => form.setValue('iconUrl', name)}
        value={menuIconUrl}
        title={t('page.system.menu.selectIcon')}
      />
    </>
  )
});

function IconPickerDialog({
  open,
  onOpenChange,
  onSelect,
  value,
  title,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSelect: (name: string) => void
  value?: string
  title: string
}) {
  const [icons, setIcons] = useState<[string, LucideIcon][]>([])
  const [loading, setLoading] = useState(false)
  const [searchInput, setSearchInput] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!open) {
      setSearchInput('')
      setSearchKeyword('')
      setIcons([])
      setLoading(false)
      return
    }
    setLoading(true)
    timerRef.current = setTimeout(() => {
      const list = Object.entries(lucideIcons) as [string, LucideIcon][]
      setIcons(list)
      setLoading(false)
    }, 200)
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [open])

  const filteredIcons = useMemo(() => {
    if (!searchKeyword) return icons
    const q = searchKeyword.toLowerCase()
    return icons.filter(([name]) => name.toLowerCase().includes(q))
  }, [icons, searchKeyword])

  const iconItems = useMemo(() => {
    return filteredIcons.map(([name, IconComp]) => (
      <Button
        key={name}
        type="button"
        variant={value === name ? 'default' : 'outline'}
        onClick={() => {
          onSelect(name)
          onOpenChange(false)
        }}
        className="h-[110px] overflow-hidden"
      >
        <div className="flex flex-col items-center justify-center gap-2 py-3 overflow-hidden">
          <IconComp className="size-8" />
          <span className="text-xs truncate max-w-full">{name}</span>
        </div>
      </Button>
    ))
  }, [filteredIcons, onOpenChange, onSelect, value])

  const doSearch = () => {
    setLoading(true)
    setSearchKeyword(searchInput)
    setTimeout(() => setLoading(false), 300)
  }
  const { t } = useTranslation()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[720px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex gap-2 items-center">
            <Input
              close
              placeholder={t('page.system.menu.searchIconName')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') doSearch()
              }}
            />
            <Button type="button" onClick={doSearch}>{t('common.search')}</Button>
          </div>
          <div className="border rounded-md h-[400px]">
            {loading ? (
              <div className="flex h-full items-center justify-center">
                <Skeleton className="h-6 w-32" />
              </div>
            ) : (
              <ScrollArea className="h-[400px] w-full">
                <div className="grid grid-cols-6 gap-3 p-3">
                  {iconItems}
                  {filteredIcons.length === 0 && (
                    <div className="col-span-6 text-center text-sm text-muted-foreground py-4">
                      {t('page.system.menu.noFindIcon')}
                    </div>
                  )}
                </div>
              </ScrollArea>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default CreateMenu;
