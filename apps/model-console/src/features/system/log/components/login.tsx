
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
import { loginLogPageGet, type LoginLogPageGetParams } from "@/servers";
import { useDataOptions } from "../data";
import UserInfoTable from "@/components/common/user-info-table";
import Tag from "@gce/ui/custom/tag";
import StatusCircle from "@gce/ui/custom/status-circle";
// type: system user
export default function LoginLog() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();
  const { loginResults, systemUserTypes, } = useDataOptions()
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { columns, pagination, searchParams, reset, data: datalist, total, loading, setSearchParams, setData, setPage, search, reload } = useTable({
    apiParams: {
      username: undefined,
      systemUserType: undefined,
      startTime: undefined,
      endTime: undefined,
    },
    apiFn: (params: LoginLogPageGetParams) => {
      if (params.startTime) {
        const dateRange = params.startTime;
        params.startTime = dateRange?.[0] || undefined
        params.endTime = dateRange?.[1] || undefined
      }
      return loginLogPageGet(params)
    },
    columns: [
      { key: 'username', title: t('page.system.innerUser.loginUser'), dataIndex: 'username',render(value, record, index) {
        return <UserInfoTable username={record?.username} name={record?.name} sourceUserId={record?.sourceUserId}></UserInfoTable>
      }, },
      {
        key: 'systemUserType', title: t('page.system.log.login.userType'), dataIndex: 'systemUserType', render(value) {
          // return systemUserTypes.find((item) => item.value === String(value))?.label || '-'

          const result = () => {
            const _value:string = systemUserTypes.find((item) => item.value === String(value))?.label || '-'
            // const type = value == '0'? 'success':value == '1'?'warning':'info'
            if(!isNotEmpty(value)) return '-'
            return <Tag type={'primary'}>  {_value}</Tag>
          }
          return result()
        }
      },
      { key: 'loginTime', title: t('page.system.log.login.loginTime'), dataIndex: 'loginTime', width: '150px' },
      { key: 'ip', title: t('page.system.log.operate.userIp'), dataIndex: 'ip' },
      { key: 'userAgent', title: t('page.system.log.operate.browser'), dataIndex: 'userAgent', width: '230px' },
      {
        key: 'result', title: t('page.system.log.login.loginResult'), dataIndex: 'result', render(value) {
          const result = () => {
            const _value:string = loginResults.find((item) => item.value === String(value))?.label || '-'
            const type = value == '0'? 'success':value == '1'?'error':'info'
            if(!isNotEmpty(value)) return '-'
            // return <Tag type={type as any}>  {_value}</Tag>
            return <StatusCircle type={type}>{_value}</StatusCircle>
          }
          return result()
        }
      },
    ]
  });

  const searchOptions: TableFormSearchConfig<LoginLogPageGetParams> = {
    searchFields: [
      { label: t('page.system.log.login.loginUsername'), key: 'keyword', type: 'input',placeholder:t('page.system.log.login.pleaseUsernameOrNameOrStudentId') },
      { label: t('page.system.log.login.userType'), key: 'systemUserType', type: 'select', options: systemUserTypes },
      {
        label: t('page.system.log.login.loginTime'), key: 'startTime', type: 'dateRange', showTime: false, valueFormat: "YYYY-MM-DD HH:mm:ss", itemWidth: '240px'
      }
    ]
  }
  return <TableLayout
    // title={t('page.system.log.login.title')}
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
