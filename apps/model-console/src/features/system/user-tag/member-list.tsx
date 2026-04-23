import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Input } from '@gce/ui'
import Table from '@/components/table'
import type { TableColumn } from '@/components/table/type'
import { useTable } from '@/hooks/use-table'
import { type UserTagCreateReqDTO, type UserTagMemberPageVO, type UserTagMemberPageQO, userTagPageMemberPost } from '@/servers'

interface MemberListProps {
  getRule: () => UserTagCreateReqDTO['rule']
  initialRule?: any[] // 接收初始值
  trigger: (name?: any) => Promise<boolean> // 增加 trigger 类型
}

const MemberList = memo(({ getRule, initialRule, trigger }: MemberListProps) => {
  console.log('init')
  const { t } = useTranslation()
  const [memberFilters, setMemberFilters] = useState<{ name?: string; orgName?: string }>({
    name: '',
    orgName: ''
  })

  const {
    data: memberData,
    loading: memberLoading,
    pagination: memberPagination,
    search: searchMember,
  } = useTable({
    apiParams: {
      current: 1,
      size: 10,
      name: undefined,
      orgName: undefined,
      rule: undefined,
    },
    apiFn: (params: UserTagMemberPageQO) => userTagPageMemberPost(params),
    unInitData: true,
  })

  const memberColumns: TableColumn<UserTagMemberPageVO>[] = useMemo(() => ([
    {
      key: 'index',
      title: t('userTag.member.index'),
      dataIndex: 'index',
      width: 100,
      align: 'left',
      render: (_value, _record, index) => {
        const base = ((memberPagination.current || 1) - 1) * (memberPagination.pageSize || 10)
        return base + (index ?? 0) + 1
      }
    },
    { key: 'name', title: t('userTag.member.name'), dataIndex: 'name', align: 'left', width: 240 },
    { key: 'sourceUserId', title: t('userTag.member.jobNumber'), dataIndex: 'sourceUserId', align: 'left', width: 240 },
    {
      key: 'orgNameChain',
      title: t('userTag.member.org'),
      dataIndex: 'orgNameChain',
      align: 'left',
      render: (value) => value?.length ? value.join(' / ') : '-'
    }
  ]), [memberPagination.current, memberPagination.pageSize])

  const triggerMemberSearch = async (
    customRule?: any,
    customFilters?: { name?: string; orgName?: string },
  ) => {

    const isValid = await trigger('rule'); // 校验 rule 这个字段
    if (!isValid) {
      console.warn(t('userTag.ruleValidationFailed'));
      return; // 校验失败，拦截请求
    }

    const targetRule = customRule ?? getRule();
    if (!targetRule || targetRule.length === 0) return;

    const targetFilters = customFilters ?? memberFilters;

    searchMember({
      name: targetFilters.name?.trim() || undefined,
      orgName: targetFilters.orgName?.trim() || undefined,
      rule: targetRule,
    });
  }

  const handleMemberSearch = () => {
    triggerMemberSearch()
  }

  const handleMemberReset = () => {
    const clearedFilters = { name: '', orgName: '' }
    setMemberFilters(clearedFilters)
    triggerMemberSearch(undefined, clearedFilters)
  }

  const hasInitedRef = useRef(false)
  useEffect(() => {
    // 如果已经初始化过了，或者 initialRule 还没数据，则不执行
    if (hasInitedRef.current || !initialRule || initialRule.length === 0) return

    // 执行第一次自动查询
    hasInitedRef.current = true
    setTimeout(() => {
      triggerMemberSearch(initialRule)
    }, 200);
  }, [initialRule]) // 只有当初始值从 undefined 变成有值时执行一次

  return (
    <div className='rounded-md flex flex-col gap-4 mb-4'>
      <div className='flex flex-wrap items-center justify-between'>
        <div className='flex flex-wrap items-center gap-6'>
          <div className='w-[220px]'>
            <Input
              placeholder={t('userTag.member.namePlaceholder')}
              value={memberFilters.name ?? ''}
              onChange={(e) => setMemberFilters((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>
          <div className='w-[220px]'>
            <Input
              placeholder={t('userTag.member.orgPlaceholder')}
              value={memberFilters.orgName ?? ''}
              onChange={(e) => setMemberFilters((prev) => ({ ...prev, orgName: e.target.value }))}
            />
          </div>
        </div>
        <div className='flex items-center gap-2'>
          <Button type='button' size='sm' variant='outline' onClick={handleMemberReset}>
            {t('userTag.member.reset')}
          </Button>
          <Button type='button' size='sm' onClick={handleMemberSearch}>
            {t('userTag.member.search')}
          </Button>
        </div>
      </div>
      <Table
        data={memberData}
        columns={memberColumns}
        loading={memberLoading}
        pagination={memberPagination}
        rowKey="sourceUserId"
      />
    </div>
  )
})

export default MemberList
