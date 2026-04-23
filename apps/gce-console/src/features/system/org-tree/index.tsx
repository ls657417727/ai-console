import { TableLayout } from "@/components/table/table-layout";
import Tree from "@/components/tree";
import { useTable } from "@/hooks/use-table";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import TableFormSearch, { type TableFormSearchConfig } from "@/components/table/table-form-search";
import { Input, Switch } from "@gce/ui";
import { useEffect, useRef, useState } from "react";
import { memberDistinctCountPost, memberPagePost, memberByIdSingleInfoGet, orgOrgTreeGet, type MemberIdentityPageQO, type MemberIdentityPageVO, type OrgTreeVO, orgOrgLeaderGet, type OrgLeaderVO } from "@/servers";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import orgTreeTotalPng from '@/assets/imgs/org-tree-total.png'
import orgTreePersonPng from '@/assets/imgs/org-tree-total-person.png'
import orgTreeFuPng from '@/assets/imgs/org-tree-fuzeren.png'
import { Eye, EyeOff } from "lucide-react";
import { record } from "zod";
import UserInfoTable from "@/components/common/user-info-table";
import LineClampTooltip from "@/components/common/line-clamp-tooltip";
export default function OrgTree() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [orgIds, setOrgIds] = useState<string[]>([])
  const [containsSubOrg, setContainsSubOrg] = useState(false);
  const initSearch = {
    containsSubOrg: false,
    orgId: '',
    name: undefined,
    gender: undefined,
    sourceUserId: undefined,
    mainOrgName: undefined,
    mobile: undefined,
    email: undefined,
    position: undefined,
    rank: undefined,
    idCardNum: undefined
  }
  const { columns, data, total, pagination, searchParams, setSearchParams, setData, setPage, loading, search, reset } = useTable({
    unInitData: true,
    apiParams: {
      ...initSearch
    },
    apiFn: (params: MemberIdentityPageQO) => {
      params.orgId = orgIds[0] || '';
      params.containsSubOrg = containsSubOrg ?? false;
      // params.gender = Number(params.gender || 0)
      return memberPagePost(params)
    },
    columns: [
      {
        key: 'name', title: t('page.system.innerUser.name'), dataIndex: 'name', width: '180px', render(value, record, index) {
          return <UserInfoTable name={record?.name} sourceUserId={record?.sourceUserId}></UserInfoTable>
        },
      },
      // { key: 'name', title: t('page.system.innerUser.name'), dataIndex: 'name', width: '120px' },
      // { key: 'source_user_id', title: t('page.system.innerUser.workId'), dataIndex: 'sourceUserId' },
      {
        key: 'gender', title: t('page.system.innerUser.sex'), dataIndex: 'gender', render(value) {
          return value === 1 ? t('page.system.innerUser.man') : value === 2 ? t('page.system.innerUser.woman') : t('common.unkown')
        }
      },
      { key: 'main_org_name', title: t('page.orgTree.mainOrgName'), dataIndex: 'mainOrgName' },
      {
        key: 'phone', title: t('page.system.innerUser.mobile'), dataIndex: 'mobile', width: '150px', render(value, record: any, index) {
          if (!value) return '-'
          const off = <span className="cursor-pointer" onClick={() => { handleEncrypShow(false, record, 'isShowMobile') }}><EyeOff size={14}></EyeOff></span>
          const on = <span className="cursor-pointer" onClick={() => { handleEncrypShow(true, record, 'isShowMobile') }}><Eye size={14}></Eye></span>
          const hidden = <span className="flex items-center gap-2">  <span className="flex-1 truncate">{value}</span> {on}</span>
          const display = <span className="flex items-center gap-2"> <span className="flex-1 truncate">{record['_mobile']}</span>{off}</span>
          return record?.['isShowMobile'] ? display : hidden
        }
      },
      { key: 'email', title: t('page.system.innerUser.email'), dataIndex: 'email', width: '140px' },

      { key: 'position', title: t('page.system.innerUser.position'), dataIndex: 'position' },
      { key: 'job_grade', title: t('page.system.innerUser.positionLevel'), dataIndex: 'rank' },
      {
        key: 'idNumber', title: t('page.system.innerUser.idNumber'), dataIndex: 'idCardNum', width: '180px', render(value, record: any, index) {
          if (!value) return '-'
          const off = <span className="cursor-pointer" onClick={() => { handleEncrypShow(false, record, 'isShowIdCardNum') }}><EyeOff size={14}></EyeOff></span>
          const on = <span className="cursor-pointer" onClick={() => { handleEncrypShow(true, record, 'isShowIdCardNum') }}><Eye size={14}></Eye></span>
          const hidden = <span className="flex items-center gap-2">
            <span className="flex-1 truncate">{value}</span> {on}</span>
          const display = <span className="flex items-center gap-2"><span className="flex-1 truncate">{record['_idCardNum']}</span> {off}</span>
          return record?.['isShowIdCardNum'] ? display : hidden
        }
      },
      // { key: 'creator', title: t('common.creator'), dataIndex: 'creator' },
      // { key: 'createTime', title: t('common.createTime'), dataIndex: 'createTime' },
    ]
  })
  const [treeData, setTreeData] = useState<OrgTreeVO[]>([])
  const [expanded, setExpanded] = useState<string[]>([])
  const [searchTree, setSearchTree] = useState('')
  const searchOptions: TableFormSearchConfig<MemberIdentityPageVO> = {
    searchFields: [
      { label: t('page.system.innerUser.username'), key: 'name', type: 'input' },
      { label: t('page.system.innerUser.studendId'), key: 'sourceUserId', type: 'input' },
      {
        label: t('page.system.innerUser.sex'), key: 'gender', type: 'select', options: [
          { label: t('page.system.innerUser.man'), value: 1 },
          { label: t('page.system.innerUser.woman'), value: 2 },
          { label: t('common.unkown'), value: 0 },
          // {label:t('model.unknown'),value:0},
        ]
      },
      { label: t('page.orgTree.mainOrgName'), key: 'mainOrgName', type: 'input' },
      { label: t('page.system.innerUser.mobile'), key: 'mobile', type: 'input' },
      { label: t('page.system.innerUser.email'), key: 'email', type: 'input' },
      { label: t('page.system.innerUser.position'), key: 'position', type: 'input' },
      { label: t('page.system.innerUser.positionLevel'), key: 'rank', type: 'input' },
      { label: t('page.system.innerUser.idNumber'), key: 'idCardNum', type: 'input' },
    ]
  }
  const handleEncrypShow = async (flag: boolean, record: any, key = '') => {
    if (flag) {
      if (!record['_mobile'] && !record['_idCardNum']) {
        const { error, data } = await memberByIdSingleInfoGet(record['memberId']);
        if (!error) {
          record['_mobile'] = data?.mobile || '';
          record['_idCardNum'] = data?.idCardNum || '';
          record[key] = true;
        }
      } else {
        record[key] = true;
      }

    } else {
      record[key] = undefined;
    }
    setData((prev) => {
      const findItem = prev.find((item) => item.memberId === record['memberId']);
      if (findItem) {
        Object.assign(findItem, record);
      }
      return [...prev]
    })
  }
  const handleSwitchChange = (val: boolean) => {
    setContainsSubOrg(val ? true : false)
    search({ containsSubOrg: val ? true : false, orgId: orgIds[0] })
  }
  const handleSelectTree = (val: any[]) => {
    setOrgIds(val)
  }
  useEffect(() => {
    if (orgIds.length > 0) {
      search({ orgId: orgIds[0], containsSubOrg: searchParams?.containsSubOrg || false })
      getOrgLeader();
    }
  }, [orgIds])
  const getTreeList = async () => {

    const { error, data } = await orgOrgTreeGet()
    if (!error) {
      const list = data ? [data] : []
      setTreeData(list)
      list.length > 0 && setOrgIds([list[0].id as string])
      list.length > 0 && setExpanded([list[0].id as string])
    }
  }
  const onExpand = (val: any[]) => {
    setExpanded(val)
  }
  const [totalPerson, setTotalPerson] = useState(0);
  const hasMounted = useRef(false);
  const getTotalPersonStatistics = async (params = {}) => {
    const { error, data } = await memberDistinctCountPost({
      ...searchParams,
      ...params,
      orgId: orgIds[0] || '',
      containsSubOrg: containsSubOrg ?? false,
      current: undefined,
      size: undefined,
    })
    if (!error) {
      setTotalPerson(data?.result || 0)
    }
  }
  const [orgLeader, setOrgLeader] = useState<OrgLeaderVO[]>([])
  const getOrgLeader = async () => {
    const { error, data } = await orgOrgLeaderGet({ orgId: orgIds[0] || '' })
    if (!error) {
      setOrgLeader(data?.content || [])
    }
  }
  useEffect(() => {
    getTreeList()

  }, [])

  useEffect(() => {
    if (hasMounted.current) {
      // 监听data，在调取统计接口
      getTotalPersonStatistics()
    } else {
      hasMounted.current = true;//挂载
    }
  }, [orgIds, containsSubOrg])
  return <>
    <TableLayout className="h-full" loading={loading} title={t('page.orgTree.title')} description="">
      <div className="flex-1 flex gap-6  h-full">
        <div className="h-full min-w-[200px] w-[260px] bg-layout max-w-[500px] flex flex-col gap-3 p-3 resize-x overflow-auto">
          <Input value={searchTree} placeholder={t('common.pleaseInput')} onChange={(e) => setSearchTree(e.target.value || '')}></Input>
          <Tree
            searchValue={searchTree}
            selectable
            checkable={false}
            fieldNames={{
              'title': 'name',
              'key': 'id',
              'children': 'children'
            }}
            className="flex-1 overflow-auto"
            defaultCheckedKeys={[]}
            selectedKeys={orgIds}
            treeData={treeData}
            defaultExpandedAll={false}
            expandedKeys={expanded}
            onExpand={onExpand}
            onSelect={handleSelectTree}>
          </Tree>
        </div>

        <div className="flex-1 flex flex-col gap-4 overflow-auto">
          <div className="flex gap-4 items-center">
            <div className="flex-1 px-3 py-2 flex items-center justify-between bg-[linear-gradient(90deg,#E8EFFD_0%,#CEDEFF_100%)] dark:bg-[linear-gradient(90deg,#666_0%,var(--layout)_100%)]">
              <div>
                <div className="text-[#5279CE] dark:text-text-primary font-[400] mb-1">{t('page.orgTree.total')}</div>
                <div className="text-[#5279CE] dark:text-text-primary font-[700]">{total}</div>
              </div>
              <div>
                <img src={orgTreeTotalPng} alt="" />
              </div>
            </div>
            <div className="flex-1 px-3 py-2 flex items-center justify-between bg-[linear-gradient(90deg,#EDEDFF_0%,#D0D0FF_100%)] dark:bg-[linear-gradient(90deg,#666_0%,var(--layout)_100%)]">
              <div>
                <div className="text-[#5279CE] dark:text-text-primary font-[400] mb-1">{t('page.orgTree.totalPerson')}</div>
                <div className="text-[#5279CE] dark:text-text-primary font-[700]">{totalPerson}</div>
              </div>
              <div>
                <img src={orgTreePersonPng} alt="" />
              </div>
            </div>
            {/* 不需要 */}
            <div className="flex-1 px-3 py-2 flex  items-center justify-between bg-[linear-gradient(90deg,#EEFCFF_0%,#CAEAF0_100%)] dark:bg-[linear-gradient(90deg,#666_0%,var(--layout)_100%)]">
              <div className="flex-1 overflow-hidden">
                <div className="text-[#5279CE] dark:text-text-primary font-[400] mb-1">{t('page.orgTree.orgManagor')}</div>
                <LineClampTooltip className="text-[#5279CE] dark:text-text-primary font-[700]">{orgLeader.map(item => item.name).join('/') || '-'}</LineClampTooltip>
              </div>
              <div>
                <img src={orgTreeFuPng} alt="" />
              </div>
            </div>
          </div>
          <TableFormSearch options={searchOptions} onChange={setSearchParams as any} onSearch={
            (val) => {
              search(val as any);
              getTotalPersonStatistics(val)
            }
          } onReset={
            () => {
              reset();
              getTotalPersonStatistics(initSearch)
            }
          }></TableFormSearch>
          <div className="flex items-center">
            <Switch checked={containsSubOrg} onCheckedChange={handleSwitchChange}></Switch>
            <span className={cn("text-text-regular ml-1",)}>{t('page.orgTree.contails_sub_org')}</span>
          </div>
          <div className="overflow-hidden">
            <Table boxClassName="" rowKey="memberId" data={data} columns={columns} pagination={pagination}></Table>
          </div>
        </div>
      </div>
    </TableLayout>
  </>
}
