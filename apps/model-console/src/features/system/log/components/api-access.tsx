
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Button, downloadBlob, isNotEmpty } from "@gce/ui";
import { Plus } from "lucide-react";
import { apiAccessLogPageGet, loginLogPageGet, type ApiAccessLogPageGetParams } from "@/servers";
import { useDataOptions } from "../data";
import Tag from "@gce/ui/custom/tag";
import UserInfoTable from "@/components/common/user-info-table";
// import { loginResults, systemUserTypes, useDataOptions, userTypes } from "./data";
// type: system user
export default function ApiAccessLog() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();
  const { userTypes } = useDataOptions()
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { columns, pagination, searchParams, reset, data: datalist, total, loading, setSearchParams, setData, setPage, search, reload } = useTable({
    apiParams: {
      applicationName: undefined,
      userId: undefined,
      beginTime: undefined,
      requestUrl: undefined,
    },
    apiFn: (params: ApiAccessLogPageGetParams) => {
      // if (params.startTime) {
      //   const dateRange = params.startTime;
      //   params.startTime = dateRange?.[0] || undefined
      //   params.endTime = dateRange?.[1] || undefined
      // }
      return apiAccessLogPageGet(params)
    },
    columns: [
      {
        key: 'userId', title: t('page.system.log.operate.userId'), dataIndex: 'userId', render(value, record, index) {
          return <UserInfoTable sourceUserId={record?.sourceUserId} name={record?.userId} username={record?.username}/>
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
      { key: 'ip', title: t('page.system.log.operate.userIp'), dataIndex: 'userIp' },
      { key: 'beginTime', title: t('common.startTime'), dataIndex: 'beginTime' },
      { key: 'endTime', title: t('common.endTime'), dataIndex: 'endTime' },
      { key: 'duration', title: t('page.system.log.operate.runTime'), dataIndex: 'duration' },
      { key: 'respCode', title: t('page.system.log.operate.resultCode'), dataIndex: 'respCode' },
      { key: 'respMessage', title: t('page.system.log.operate.resultTip'), dataIndex: 'respMessage' },
      { key: 'userAgent', title: t('page.system.log.operate.browser'), dataIndex: 'userAgent', width: '230px' },
    ]
  });

  const searchOptions: TableFormSearchConfig<ApiAccessLogPageGetParams> = {
    searchFields: [
      { label: t('page.system.log.operate.userId'), key: 'keyword', type: 'input', placeholder: t('page.system.log.login.pleaseUsernameOrNameOrStudentId') },
      { label: t('page.system.log.login.userType'), key: 'userType', type: 'select', options: userTypes },
      {
        label: t('page.system.log.apiAccess.accessTime'), key: 'beginTime', type: 'dateRange', showTime: false, valueFormat: "YYYY-MM-DD HH:mm:ss", itemWidth: '240px'
      },
      { label: t('page.system.log.apiAccess.requestUrl'), key: 'requestUrl', type: 'input', },
      { label: t('page.label.appName'), key: 'applicationName', type: 'input', },

    ]
  }
  return <TableLayout
    // title={t('page.system.log.apiAccess.title')}
      className="px-0"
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
