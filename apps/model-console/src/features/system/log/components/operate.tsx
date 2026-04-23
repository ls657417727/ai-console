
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
import { operateLogPageGet, type OperateLogPageGetParams } from "@/servers";
import { useDataOptions } from "../data";
import UserInfoTable from "@/components/common/user-info-table";
import Tag from "@gce/ui/custom/tag";
import { cn } from "@/lib/utils";
import LineClampTooltip from "@/components/common/line-clamp-tooltip";
// type: system user
export default function OperateLog() {
  const { t } = useTranslation();
  const { confirm } = useConfirm()
  const navigate = useNavigate()
  const { toast, message } = useToast();
  const { operateTypes } = useDataOptions()
  const [rowChecks, setRowChecks] = useState<string[]>([])
  const { columns, pagination, searchParams, reset, data: datalist, total, loading, setSearchParams, setData, setPage, search, reload } = useTable({
    apiParams: {
      module: undefined,
      userNickname: undefined,
      typeEnum: undefined,
      operateStatus: undefined,
      startTime: undefined,
      endTime: undefined,
    },
    apiFn: (params: OperateLogPageGetParams) => {
      if (params.startTime) {
        const dateRange = params.startTime;
        params.startTime = dateRange?.[0] || undefined;
        params.endTime = dateRange?.[1] || undefined;
      }
      return operateLogPageGet(params)
    },
    columns: [
      {
        key: 'userNickname', title: t('page.system.log.operate.operateUser'), dataIndex: 'name', render(value, record, index) {
          return <UserInfoTable username={record?.username} sourceUserId={record?.sourceUserId} name={record?.name} />
        },
      },
      // { key: 'sourceUserId', title: t('page.system.innerUser.workId'), dataIndex: 'sourceUserId' },
      // { key: 'userId', title: t('page.system.log.operate.userId'), dataIndex: 'userId' },
      { key: 'name', title: t('page.system.log.operate.opName'), dataIndex: 'name' },

      { key: 'module', title: t('page.system.log.operate.opModule'), dataIndex: 'module' },
      { key: 'content', title: t('page.system.log.operate.opContent'), dataIndex: 'content' },
      {
        key: 'type', title: t('page.system.log.operate.opType'), dataIndex: 'typeName', render(value, record, index) {
          const result = () => {
            // const arr = ['POST','GET']
            // const _value: string = arr.find((item) => item.value === String(value))?.label || '-'
            // const type = value == '0' ? 'success' : value == '1' ? 'warning' : 'info'
            // if (!isNotEmpty(value)) return '-'
            return <Tag type='primary'>  {value}</Tag>
          }
          return result()
        },
      },
      { key: 'createTime', title: t('page.system.log.operate.opTime'), dataIndex: 'createTime', width: '150px' },
      { key: 'duration', title: t('page.system.log.operate.runTime'), dataIndex: 'duration', width: '150px' },
      {
        key: 'respCode', title: t('page.system.log.operate.resultCode'), dataIndex: 'respCode', width: '150px', render(value, record, index) {
          if (!isNotEmpty(value)) return '-'
          return <span className={cn('', value !== 0 && 'text-warning')}> {value} </span>
        },
      },
      {
        key: 'respMessage', title: t('page.system.log.operate.resultTip'), dataIndex: 'respMessage', width: '150px', render(value, record, index) {
          if (!isNotEmpty(value)) return '-'
          return <LineClampTooltip lines={2} className={cn(value === '请求成功' && 'text-success', value !== '请求成功' && 'text-warning')}> {value} </LineClampTooltip>
        },
      },
      { key: 'ip', title: t('page.system.log.operate.userIp'), dataIndex: 'userIp' },
      { key: 'userAgent', title: t('page.system.log.operate.browser'), dataIndex: 'userAgent', width: '230px' },
    ]
  });

  const searchOptions: TableFormSearchConfig<OperateLogPageGetParams> = {
    searchFields: [
      { label: t('page.system.log.operate.operateUser'), key: 'keyword', type: 'input', placeholder: t('page.system.log.login.pleaseUsernameOrNameOrStudentId') },
      { label: t('page.system.log.operate.opType'), key: 'typeEnum', type: 'select', options: operateTypes },
      // {
      //   label: '操作状态', key: 'operateStatus', type: 'select', options: [
      //     { label: '成功', value: 'true' },
      //     { label: '失败', value: 'false' }
      //   ]
      // },
      {
        label: t('page.system.log.operate.opTime'), key: 'startTime', type: 'dateRange', showTime: false, valueFormat: "YYYY-MM-DD HH:mm:ss", itemWidth: '240px'
      }
    ]
  }
  return <TableLayout
    // title={t('page.system.log.operate.title')}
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
