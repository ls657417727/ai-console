
import { useTable } from "@/hooks/use-table";
import { useTranslation } from "react-i18next";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { isNotEmpty } from "@gce/ui";
import { apiErrorLogPageGet, type ApiErrorLogPageGetParams } from "@/servers";
import { useDataOptions } from "../data";
import UserInfoTable from "@/components/common/user-info-table";
import Tag from "@gce/ui/custom/tag";
export default function ApiErrorLog() {
  const { t } = useTranslation();
  const { userTypes } = useDataOptions()
  const { columns, pagination, searchParams, reset, data: datalist, total, loading, setSearchParams, setData, setPage, search, reload } = useTable({
    apiParams: {
      applicationName: undefined,
      userId: undefined,
      requestUrl: undefined,
      exceptionTime: undefined
    },
    apiFn: (params: ApiErrorLogPageGetParams) => {
      return apiErrorLogPageGet(params)
    },
    columns: [
      {
        key: 'userId', title: t('page.system.log.operate.userId'), dataIndex: 'userId', render(value, record, index) {
          return <UserInfoTable sourceUserId={record?.sourceUserId} username={record?.username} name={record?.name} />
        },
      },
      {
        key: 'userType', title: t('page.system.log.login.userType'), dataIndex: 'userType', render(value) {
          if (!isNotEmpty(value)) return '-'
          return <Tag type='primary'>{userTypes.find((item) => item.value === String(value))?.label || '-'}</Tag>
        }
      },

      { key: 'applicationName', title: t('page.label.appName'), dataIndex: 'applicationName', width: '150px' },
      {
        key: 'requestMethod', title: t('page.system.log.apiAccess.requestMethod'), dataIndex: 'requestMethod', render(value, record, index) {
          let type = 'default'
          if (value === 'POST') {
            type = 'primary'
          }
          if (value === 'DELETE') {
            type = 'danger'
          }
          if (value === 'GET') {
            type = 'success'
          }
          if (value === 'PUT') {
            type = 'warning'
          }
          return <Tag type={type as 'success'}>{value}</Tag>
        },
      },
      { key: 'requestUrl', title: t('page.system.log.apiAccess.requestUrl'), dataIndex: 'requestUrl' },
      { key: 'requestParams', title: t('page.system.log.apiAccess.requestParams'), dataIndex: 'requestParams' },
      { key: 'exceptionTime', title: t('page.system.log.apiError.exceptionTime'), dataIndex: 'exceptionTime' },
      { key: 'exceptionName', title: t('page.system.log.apiError.exceptionName'), dataIndex: 'exceptionName' },
      { key: 'exceptionMessage', title: t('page.system.log.apiError.exceptionMessage'), dataIndex: 'exceptionMessage' },
      { key: 'exceptionRootCauseMessage', title: t('page.system.log.apiError.exceptionRootCauseMessage'), dataIndex: 'exceptionRootCauseMessage' },
      { key: 'exceptionStackTrace', title: t('page.system.log.apiError.exceptionStackTrace'), dataIndex: 'exceptionStackTrace' },
      { key: 'exceptionClassName', title: t('page.system.log.apiError.exceptionClassName'), dataIndex: 'exceptionClassName' },
      { key: 'exceptionFileName', title: t('page.system.log.apiError.exceptionFileName'), dataIndex: 'exceptionFileName' },
      { key: 'exceptionMethodName', title: t('page.system.log.apiError.exceptionMethodName'), dataIndex: 'exceptionMethodName' },
      { key: 'exceptionLineNumber', title: t('page.system.log.apiError.exceptionLineNumber'), dataIndex: 'exceptionLineNumber' },
      { key: 'processStatusEnum', title: t('page.system.log.apiError.processStatusEnum'), dataIndex: 'processStatusEnum' },
      { key: 'ip', title: t('page.system.log.operate.userIp'), dataIndex: 'userIp' },

      { key: 'userAgent', title: t('page.system.log.operate.browser'), dataIndex: 'userAgent', width: '230px' },
    ]
  });

  const searchOptions: TableFormSearchConfig<ApiErrorLogPageGetParams> = {
    searchFields: [
      { label: t('page.system.log.operate.userId'), key: 'keyword', type: 'input', placeholder: t('page.system.log.login.pleaseUsernameOrNameOrStudentId') },
      { label: t('page.system.log.login.userType'), key: 'userType', type: 'select', options: userTypes },
      {
        label: t('page.system.log.apiError.exceptionTime'), key: 'exceptionTime', type: 'dateRange', showTime: false, valueFormat: "YYYY-MM-DD HH:mm:ss", itemWidth: '240px'
      },
      { label: t('page.system.log.apiAccess.requestUrl'), key: 'requestUrl', type: 'input', },
      { label: t('page.label.appName'), key: 'applicationName', type: 'input', },

    ]
  }
  return <TableLayout
    className="p-0"
    description=""
    tableSearchRender={
      <SearchForm options={searchOptions} onChange={setSearchParams} onSearch={search} onReset={reset}></SearchForm>
    }
  >
    <Table loading={loading} data={datalist}
      pagination={pagination}
      columns={columns}
      rowSelection={null}
    ></Table>
  </TableLayout>
}
