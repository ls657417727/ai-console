import { useEffect, useState } from 'react'
import { useNavigate, useSearch } from '@tanstack/react-router'
import {
  databaseListGet,
  databaseTableCreatePost,
  type DatabaseListGetParams,
} from '@/servers'
import type { TableHeadSchema } from '@/servers/api/atai-agent-platform/ataiAgentPlatform.schemas'
import { Card, CardContent, CardHeader, CardTitle } from '@gce/ui'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/context/auth-provider'
import { useToast } from '@/hooks/use-toast'
import BreadcrumbComp from '@/components/breadcrumb'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import { ViewLayout } from '@/components/layout/view-layout'
import TableStructureEditor from './table-structure-editor'
import { cacheDatabaseDetail, readCachedDatabaseDetail } from './utils'

type TableStructureValue = {
  name: string
  description: string
  head: TableHeadSchema[]
}

export default function DatabaseTableAddPage() {
  const navigate = useNavigate()
  const search = useSearch({
    from: '/_authenticated/space/resource/database-add/',
  })
  const { activeSpace } = useAuth()
  const { toast } = useToast()
  const { t } = useTranslation('space')

  const dbId = Number(search?.dbId)
  const [dbName, setDbName] = useState<string>('')

  if (!activeSpace) return <SelectSpacePlaceholder />

  const fetchDatabaseDetail = async () => {
    if (!activeSpace?.id || !dbId) return
    const cached = readCachedDatabaseDetail(dbId)
    if (cached) {
      setDbName(cached.name)
      return
    }
    const query: DatabaseListGetParams = {
      space_id: activeSpace.id,
      page: 1,
      size: 2000,
    }
    const { data, error } = await databaseListGet(query)
    if (error) return
    const match = data?.content?.find((item) => item.db_id === dbId)
    if (match) {
      setDbName(match.name)
      cacheDatabaseDetail(match)
    }
  }

  useEffect(() => {
    if (!dbId) {
      toast.error(t('dbIdMissing'))
      navigate({ to: '/space/resource', search: { type: 'database' } })
      return
    }
    fetchDatabaseDetail()
  }, [dbId, activeSpace?.id])

  const handleBack = (withRefresh = true) => {
    navigate({
      to: '/space/resource/database',
      search: {
        id: String(dbId),
        refresh: withRefresh ? String(Date.now()) : undefined,
      },
    })
  }

  const handleSave = async (payload: TableStructureValue) => {
    if (!dbId) {
      toast.error(t('dbIdMissing'))
      return false
    }
    const { error } = await databaseTableCreatePost({
      table: {
        dbId,
        ...payload,
      },
      space_id: activeSpace.id as number,
    })
    if (!error) {
      toast.success(t('createSuccess'))
      handleBack(true)
      return true
    }
    return false
  }

  const detailLink = dbId
    ? `/space/resource/database?id=${dbId}`
    : '/space/resource/database'

  return (
    <ViewLayout
      header={
        <BreadcrumbComp
          list={[
            { name: t('resourceLibrary'), to: '/space/resource?type=database' },
            { name: dbName || t('databaseDetail'), to: detailLink },
            { name: t('addDatabaseTable'), to: '/space/resource/database-add' },
          ]}
          className='mb-4'
          backUrl={detailLink}
        />
      }
    >
      <div className='flex min-h-0 flex-1 pb-16'>
        <Card className='h-full w-full shadow-none'>
          <CardHeader>
            <CardTitle>{t('addDatabaseTable')}</CardTitle>
            <div className='text-muted-foreground mt-1 text-sm'>
              {t('databaseBelonging', { name: dbName || '-' })}
            </div>
          </CardHeader>
          <CardContent>
            <TableStructureEditor
              mode='create'
              actionBarMode='always'
              onSave={handleSave}
              onCancel={() => handleBack(true)}
            />
          </CardContent>
        </Card>
      </div>
    </ViewLayout>
  )
}
