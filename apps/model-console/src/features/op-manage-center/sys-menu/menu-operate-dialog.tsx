import { useToast } from "@/hooks/use-toast";
import { forwardRef, useEffect, useImperativeHandle, useState } from "react";
import { useTranslation } from "react-i18next";
import { sysMenuAddPost, sysMenuUpdatePost, sysMenuTreeGet, type SysMenuTreeVO, type SysMenuCreateReqDTO, sysMenuUpdatePostBody } from "@/servers";
import { CircleAlert, X } from 'lucide-react'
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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Switch, Tooltip, TooltipContent, TooltipTrigger
} from '@gce/ui'
import { cn } from "@/lib/utils";
import {
  buildMenuIconValue,
  DEFAULT_PHOSPHOR_ICON_WEIGHT,
  parseMenuIcon,
  PHOSPHOR_ICON_WEIGHT_OPTIONS,
  renderMenuIcon,
  type PhosphorIconWeight,
} from "@/lib/menu-icon";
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

// @ts-ignore
const CreateMenu = forwardRef(({ onChange }: Props, ref) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const [iconNameInput, setIconNameInput] = useState('');
  const [iconWeight, setIconWeight] = useState<PhosphorIconWeight>(DEFAULT_PHOSPHOR_ICON_WEIGHT);
  const [legacyIconValue, setLegacyIconValue] = useState<string | null>(null);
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
      setIconNameInput('')
      setIconWeight(DEFAULT_PHOSPHOR_ICON_WEIGHT)
      setLegacyIconValue(null)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const parsed = parseMenuIcon(menuIconUrl)
    if (parsed.library === 'none') {
      setIconNameInput('')
      setIconWeight(DEFAULT_PHOSPHOR_ICON_WEIGHT)
      setLegacyIconValue(null)
      return
    }
    setIconNameInput(parsed.name)
    setIconWeight(parsed.weight || DEFAULT_PHOSPHOR_ICON_WEIGHT)
    setLegacyIconValue(parsed.library === 'ph' ? null : parsed.raw)
  }, [open, menuIconUrl])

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
                <FormItem className="w-full">
                  <FormLabel >
                    <div className="flex items-center gap-1">
                      {t('page.system.menu.icon')}
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <CircleAlert className='size-3' />
                        </TooltipTrigger>
                        <TooltipContent className='max-w-[320px] text-xs leading-5'>
                          <div>
                            <p>输入图标组件名称（区分大小写），例如：House、UserCircle。</p>
                            <p>图标类型可选：Thin / Light / Regular / Bold / Fill / Duotone（默认 Duotone）。</p>
                            <p>
                              图标网址：
                              <a
                                href='https://phosphoricons.com/'
                                target='_blank'
                                rel='noreferrer'
                                className='underline'
                              >
                                https://phosphoricons.com/
                              </a>
                            </p>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </FormLabel>
                  <FormControl>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-[170px] shrink-0">
                          <Select
                            value={iconWeight}
                            onValueChange={(nextWeight) => {
                              const weight = nextWeight as PhosphorIconWeight
                              setIconWeight(weight)
                              setLegacyIconValue(null)
                              const nextName = iconNameInput.trim()
                              field.onChange(nextName ? buildMenuIconValue('ph', nextName, { weight }) : '')
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {PHOSPHOR_ICON_WEIGHT_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Input
                          value={iconNameInput}
                          placeholder="请输入图标名称，例如 House"
                          onChange={(e) => {
                            const nextName = e.target.value
                            setIconNameInput(nextName)
                            setLegacyIconValue(null)
                            field.onChange(nextName.trim() ? buildMenuIconValue('ph', nextName, { weight: iconWeight }) : '')
                          }}
                        />
                      </div>
                      <div className='flex items-center gap-2'>
                        {menuIconUrl ? renderMenuIcon(menuIconUrl, 'size-5') : null}
                        <span className='text-xs text-muted-foreground'>
                          {menuIconUrl || '未设置图标'}
                        </span>
                        {menuIconUrl && (
                          <Button
                            variant='ghost'
                            size='icon'
                            onClick={() => {
                              setIconNameInput('')
                              setIconWeight(DEFAULT_PHOSPHOR_ICON_WEIGHT)
                              setLegacyIconValue(null)
                              field.onChange('')
                            }}
                          >
                            <X size={16} />
                          </Button>
                        )}
                      </div>
                      {legacyIconValue && (
                        <p className='text-xs text-muted-foreground'>
                          检测到历史图标值（{legacyIconValue}）。不修改图标名称将原样保存；修改类型或名称后将保存为 ph:Weight:Name。
                        </p>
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
    </>
  )
});

export default CreateMenu;
