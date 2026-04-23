import {
  orgOrgUserTreeGet,
  type UserTagCreateReqDTO,
  type UserTagRuleDTO,
  userTagAddPost,
  userTagFieldConfigAllGet,
  userTagByIdGet,
  userTagTypeListGet,
  userTagByIdUpdatePost,
} from '@/servers'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Spinner,
} from '@gce/ui'
import SectionTitle from '@gce/ui/custom/section-title'
import DrillingTree from '@/components/drilling-tree'
import FixedActionBar from '@/components/common/fixed-action-bar'
import RequiredLabel from '@/components/data-table/required-label'
import BreadcrumbComp from '@/components/breadcrumb'
import RuleSet from './rule-set'
import MemberList from './member-list'
import { ViewLayout } from '@/components/layout/view-layout'

const nullableToOptional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((val) => (val === null ? undefined : val), schema.optional());

const splitMultiValue = (value?: string) =>
  (value ?? '')
    .split(/[,，\n]+/)
    .map((item) => item.trim())
    .filter(Boolean)

const buildRuleSchema = (t: TFunction): z.ZodType<any> => {
  const ruleSchema: z.ZodType<any> = z.lazy(() =>
    z.object({
      attribute: nullableToOptional(z.string()).optional(),
      expression: nullableToOptional(z.number()).optional(),
      value: nullableToOptional(z.string()).optional(),
      inputType: nullableToOptional(z.number()).optional(),
      groupOperation: nullableToOptional(z.number()).optional(),
      rules: nullableToOptional(z.array(ruleSchema)).optional(),
    }).superRefine((data, ctx) => {
      // 如果没有 rules 字段，说明这是一条普通规则，attribute/expression/value 必填
      if (!data.rules || data.rules.length === 0) {
        if (!data.attribute) {
          ctx.addIssue({
            code: 'custom',
            message: t('userTag.validation.selectAttribute'),
            path: ['attribute'],
          });
        }
        if (data.expression === undefined || data.expression === null) {
          ctx.addIssue({
            code: 'custom',
            message: t('userTag.validation.selectExpression'),
            path: ['expression'],
          });
        }
        // 这里的 value 根据需求判断是否为空字符串
        if (data.value === undefined || data.value === null || data.value === '') {
          ctx.addIssue({
            code: 'custom',
            message: t('userTag.validation.valueRequired'),
            path: ['value'],
          });
        } else if (data.inputType !== undefined) {
          if ([2, 4, 6].includes(data.inputType)) {
            const values = splitMultiValue(data.value)
            if (values.length === 0) {
              ctx.addIssue({
                code: 'custom',
                message: t('userTag.validation.multiValueRequired'),
                path: ['value'],
              });
            }
          }
          if (data.inputType === 7 && !/^\d+$/.test(data.value)) {
            ctx.addIssue({
              code: 'custom',
              message: t('userTag.validation.numberRequired'),
              path: ['value'],
            });
          }
        }
      } else {
        // 如果是组，可以校验 groupOperation 是否存在
        if (data.groupOperation === undefined) {
          ctx.addIssue({
            code: 'custom',
            message: t('userTag.validation.selectLogic'),
            path: ['groupOperation'],
          });
        }
      }
    })
  );

  return ruleSchema
}

const buildFormSchema = (t: TFunction): z.ZodType<UserTagCreateReqDTO, any, any> => {
  const ruleSchema = buildRuleSchema(t)
  return z.object({
    name: z.string().trim()
      .min(1, t('userTag.validation.nameRequired'))
      .max(20, t('userTag.validation.maxChars20')),
    userTagTypeId: z.string().trim().min(1, t('userTag.validation.typeRequired')),
    description: z.string().max(100, t('userTag.validation.maxChars100')).optional(),
    dataDTOList: z.array(
      z.object({
        dataId: z.string(),
        dataType: z.number(),
      })
    ).optional(),
    type: z.number(),
    rule: z.array(ruleSchema).optional(),
  }).superRefine((values, ctx) => {
    if (values.type === 1 && (!values.dataDTOList || values.dataDTOList.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        message: t('userTag.validation.selectMembers'),
        path: ['dataDTOList']
      })
    }
    if (values.type === 2 && (!values.rule || values.rule.length === 0)) {
      ctx.addIssue({
        code: 'custom',
        message: t('userTag.validation.configRule'),
        path: ['rule']
      })
    }
  })
}

type RuleWithInputType = UserTagRuleDTO & { inputType?: number }

const normalizeRule = (rules?: RuleWithInputType[]): UserTagRuleDTO[] | undefined => {
  if (!rules || rules.length === 0) return rules
  return rules.map((rule) => {
    const { inputType, rules: childRules, ...rest } = rule
    return childRules ? { ...rest, rules: normalizeRule(childRules) } : { ...rest }
  })
}

export default function TagViewPage() {
  const { t } = useTranslation()
  const formSchema = useMemo(() => buildFormSchema(t), [t])
  const search = useSearch({ from: '/_authenticated/user-tag/view/' })
  const actionType = search?.actionType ?? 'create'
  const id = search?.id ?? ''
  const typeFromSearch = useMemo(() => {
    if (search?.type && [1, 2].includes(Number(search.type))) {
      return Number(search.type)
    }
    return 1
  }, [search?.type])
  const hasId = !!id
  const isViewMode = actionType === 'view' && hasId
  const isEditMode = actionType === 'edit' && hasId
  const isCreateMode = actionType === 'create' || !hasId
  const [submitLoading, setSubmitLoading] = useState(false)
  // 初始化 useForm
  const form = useForm<UserTagCreateReqDTO>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      userTagTypeId: '',
      description: '',
      dataDTOList: [],
      type: typeFromSearch,
      rule: [],
    },
  })

  const { data: userTagTypeListData } = useQuery({
    queryKey: ['userTagTypeList'],
    queryFn: () => userTagTypeListGet(),
    gcTime: 0
  })

  const { data: ruleFieIdsListData } = useQuery({
    queryKey: ['ruleFieIdsList'],
    queryFn: () => userTagFieldConfigAllGet()
  })

  const drillingTreeRequest = useMemo(() => ({
    responsePath: 'data',
    params: {},
    httpFn: (params: any) => orgOrgUserTreeGet(params)
  }), [])

  // DrillingTree 辅助用的 Map
  const [treeMap, setTreeMapList] = useState<Map<string, any>>()

  const { data: detailData } = useQuery({
    queryKey: ['userTagDetail', id],
    queryFn: () => userTagByIdGet(id),
    enabled: !isCreateMode && !!id,
    gcTime: 0
  })

  type UserTagDetail = Partial<UserTagCreateReqDTO> & { id?: string; status?: number }
  const detail = detailData?.data as UserTagDetail | undefined

  useEffect(() => {
    if (detail) {
      form.reset({
        name: detail.name ?? '',
        userTagTypeId: detail.userTagTypeId ?? '',
        description: detail.description ?? '',
        dataDTOList: detail.dataDTOList ?? [],
        type: detail.type ?? typeFromSearch,
        rule: detail.rule ?? [],
      })
    } else if (isCreateMode) {
      form.reset({
        name: '',
        userTagTypeId: '',
        description: '',
        dataDTOList: [],
        type: typeFromSearch,
        rule: [],
      })
    }
  }, [detail, userTagTypeListData, form, isCreateMode, typeFromSearch])

  const currentType = form.watch('type') ?? typeFromSearch
  const showMemberSection = currentType === 1
  const showRuleSection = currentType === 2

  const initialRuleFromDetail = useMemo(() => {
    return detail?.rule;
  }, [detail?.id]); // 绑定 id 而不是整个 detail 对象
  const getRule = useCallback(() => form.getValues('rule'), [form, detail])
  const trigger = form.trigger

  const navigate = useNavigate()

  const onSubmit = async (values: UserTagCreateReqDTO) => {
    if (isViewMode) return
    setSubmitLoading(true)
    const payload: UserTagCreateReqDTO = {
      ...values,
      rule: values.type === 2 ? normalizeRule(values.rule as Array<UserTagRuleDTO & { inputType?: number }>) : undefined,
      dataDTOList: values.type === 1 ? values.dataDTOList : undefined,
    }
    let result = null
    if (isEditMode && id) {
      result = await userTagByIdUpdatePost(id, { ...payload, id })
    } else {
      result = await userTagAddPost(payload)
    }
    setSubmitLoading(false)
    if (result.error) return
    navigate({
      to: '/user-tag',
      search: { type: typeFromSearch }
    })
  }

  const breadcrumbList = [
    {
      name: t('userTag.title'),
      to: `/user-tag?type=${typeFromSearch}`
    },
    {
      name: actionType === 'edit'
        ? t('userTag.actions.edit')
        : actionType === 'view'
          ? t('userTag.actions.view')
          : t('userTag.actions.create'),
      to: '/user-tag/view'
    }
  ]

  return (
    <ViewLayout
      header={<BreadcrumbComp list={breadcrumbList} className="mb-6"></BreadcrumbComp>}
    >
      <div className='flex flex-col flex-1 min-h-0'>
        <Form {...form}>
          <form
            id="tag-edit-form"
            onSubmit={form.handleSubmit(onSubmit, (errors) => { console.log('errors', errors) })}
            className='flex-1 overflow-y-auto pb-24'
          >
            <SectionTitle title={t('userTag.section.info')} />
            <div className='grid grid-cols-2 gap-x-4'>
              {/* 标签名称 */}
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <RequiredLabel>{t('userTag.fields.name')}</RequiredLabel>
                    <FormControl>
                      <Input placeholder={t('userTag.inputPlaceholder')} disabled={isViewMode} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 标签分类 */}
              <FormField
                control={form.control}
                name='userTagTypeId'
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <RequiredLabel>{t('userTag.fields.type')}</RequiredLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                      disabled={isViewMode}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('userTag.selectPlaceholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectGroup>
                          {userTagTypeListData?.data?.content?.map(item => (
                            item.id && (
                              <SelectItem value={item.id} key={item.id}>
                                {item.name}
                              </SelectItem>
                            )
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* 描述 */}
              <FormField
                control={form.control}
                name='description'
                render={({ field }) => (
                  <FormItem className="mb-4">
                    <FormLabel>{t('userTag.fields.description')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t('userTag.inputPlaceholder')} disabled={isViewMode} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {showRuleSection && (
              <>
                <SectionTitle title={t('userTag.section.rule')} />
                <FormField
                  control={form.control}
                  name='rule'
                  render={({ field }) => (
                    <FormItem className="mb-4">
                      <FormLabel className='hidden'></FormLabel>
                      <FormControl>
                        <RuleSet
                          fieldList={ruleFieIdsListData?.data?.content || []}
                          disabled={isViewMode}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <SectionTitle title={t('userTag.section.members')} />
                <MemberList getRule={getRule} initialRule={initialRuleFromDetail} trigger={trigger} />
              </>
            )}

            {showMemberSection && (
              <>
                <SectionTitle title={t('userTag.section.members')} />
                <FormField
                  control={form.control}
                  name='dataDTOList'
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormControl>
                        <DrillingTree
                          cacheKey='cacheOrgAndUserTree'
                          virtualOrg={false}
                          selectedData={field.value?.map((item) => item.dataId)}
                          itemSize={50}
                          treeRequest={drillingTreeRequest}
                          isOrgFn={node => [1].includes(node?.dataType)}
                          refreshClearKeys={false}
                          height={470}
                          checkStrictly={false}
                          mode={2}
                          fields={{
                            value: 'id',
                            showValue: 'sourceUserId',
                            children: 'children',
                            label: 'name',
                            virtualOrg: (item) => item.physical === false ? t('components.drillingTree.xu') : ''
                          }}
                          onTreeMapChange={setTreeMapList}
                          onChange={(checkedKeys) => {
                            if (isViewMode) return
                            const selectRangeData = checkedKeys.map((key: string) => {
                              const node = treeMap?.get(key);
                              return {
                                dataId: key,
                                dataType: node?.data?.dataType ?? 1 // 默认 1 或根据逻辑获取
                              }
                            });
                            field.onChange(selectRangeData);
                          }}
                          disabledFn={(data) => isViewMode || data?.select === false}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}
          </form>
        </Form>

        {!isViewMode && (
          <FixedActionBar>
            <Button size='sm' variant='outline' onClick={() => navigate({
              to: '/user-tag',
              search: { type: typeFromSearch }
            })} disabled={submitLoading}>
              {t('common.cancel')}
            </Button>
            {/* 使用 type="submit" 关联 form id */}
            <Button size='sm' type='submit' form='tag-edit-form' disabled={submitLoading}>
              {submitLoading && <Spinner />}
              {t('common.submit')}
            </Button>
          </FixedActionBar>
        )}
      </div>
    </ViewLayout>
  )
}
