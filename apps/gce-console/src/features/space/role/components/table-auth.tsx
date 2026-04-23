
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Plus } from "lucide-react";
import { pageTypeContext, type pageTypeContextType } from "./context";
import { Button, Label, Switch } from "@gce/ui";
import { spaceSpaceGetSpaceResourcesGet, sysRolesDeletePost, sysRolesPageGet, type RolePageDetail, type RolePageGetParams, type RolePageVO } from "@/servers";
import AuthButton from "@/components/common/auth-button";
import { cloneDeep } from "lodash-es";
import { Checkbox } from "@gce/ui";
import { is } from "date-fns/locale";
type Item = {
  dataId: number;
  roleTypes: number[];
}
type Props = {
  resourceType: number;
  checked: boolean;
  selectDatas: Item[];
  /**角色id */
  roleId?:number;
  onChange?: (allVal: boolean, enableVal: Item[]) => void
}
/**
 *
 * @param param0
 * MENU = 1  # 菜单  废弃
    ASSISTANT = 2  # 助手授权
    SKILL = 3  # 技能授权
    WORK_FLOW = 4  # 工作流授权
    KNOWLEDGE = 5  # 知识库授权
    TOOL = 6  # 工具授权
    DATABASE = 7  # 数据库授权
    PROMPT = 8 # 提示词授权
 * @returns
 */
export default function SpaceRoleTableAuth({ roleId,checked, selectDatas, resourceType, onChange }: Props) {
  const { t } = useTranslation();
  // pageType渲染的页面类型
  const { pageType, togglepageType, spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'systemSpaceRole';
  const getTitle = () => {
    const title: Record<number, string> = {
      2: t('page.space.role.ApplicationAuth'),
      3: t('page.space.skillAuthorization'),
      4: t('page.space.workflowAuthorization'),
      5: t('page.space.knowledgeAuthorization'),
      6: t('page.space.toolAuthorization'),
      7: t('page.space.databaseAuth'),
      8: t('page.space.promptAuthorization'),
    }
    return title[resourceType] || ''
  }
  const getColTitle = () => {
    const title: Record<number, string> = {
      2: t('page.space.role.applicationName'),
      3: t('page.space.role.skillName'),
      4: t('page.space.role.workflowName'),
      5: t('page.space.role.knowledgeBaseName'),
      6: t('page.space.role.toolName'),
      7: t('page.space.role.databaseName'),
      8: t('page.space.role.promptName'),
    }
    return title[resourceType] || ''
  }
  const getAuthCodes = () => {
    const codes: Record<number, number[]> = {
      /**分别为：查看、使用、复制、编辑 */
      // 2: [4, 5, 6, 7],
      2: [32,33,34,35],
      3: [8, 9, 10, 11],
      4: [12, 13, 14, 15],
      5: [16, 17, 18, 19],
      6: [20, 21, 22, 23],
      7: [24, 25, 26, 27],
      8: [40, 41, 42, 43]
    }
    return codes[resourceType] || []
  }
  const renderSwitch = (value: any, record: any, key: string) => {
    const index = key === 'show' ? 0 : key === 'use' ? 1 : key === 'copy' ? 2 : 3;
    const code = getAuthCodes()[index]; //绑定的code
    if (!code) return '-'
    //设置值
    const setValue = (val: boolean) => {
      const _selectDatas = cloneDeep(selectDatas)
      const item = _selectDatas.find((item) => item.dataId === record.dataId)
      if (item) {
        // 去重
        item.roleTypes = val ? [...new Set([...item.roleTypes, code])] : [...new Set(item.roleTypes.filter((item) => item !== code))]
      } else {
        _selectDatas.push({
          dataId: record.dataId,
          roleTypes: val ? [code] : []
        })
      }

      onChange?.(checked, _selectDatas.filter((item) => item.roleTypes?.length > 0))
    }
    // 获取值
    const getValue = () => {
      if (checked) return true
      const find = selectDatas.find((item) => item.dataId === record.dataId)
      if (find) {
        return find.roleTypes.includes(code)
      }
      return false

    }
    return <Switch checked={getValue() ? true : false} disabled={checked} onCheckedChange={setValue}></Switch>
  }
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      resource_type: resourceType,
      space_id: spaceId ? Number(spaceId) : 0,
      // role_id:roleId ?? undefined
    },
    apiFn: spaceSpaceGetSpaceResourcesGet,
    columns: [
      { key: 'name', title: getColTitle(), dataIndex: 'name', align: 'left', width: '260px' },

      { key: 'createIdName', title: t('common.creator'), dataIndex: 'createIdName' },
      {
        key: 'show', title: t('page.space.role.viewPermission'), dataIndex: 'show' as any, render(value, record, index) {
          return renderSwitch(value, record, 'show')
        },
      },
      {
        key: 'use', title: t('page.space.role.usePermission'), dataIndex: 'use' as any, render(value, record, index) {
          return renderSwitch(value, record, 'use')
        },
      },
      {
        key: 'copy', title: t('page.space.role.copyPermission'), dataIndex: 'copy' as any, render(value, record, index) {
          return renderSwitch(value, record, 'copy')
        },
      },
      {
        key: 'edit', title: t('page.space.role.editPermission'), dataIndex: 'edit' as any, render(value, record, index) {
          return renderSwitch(value, record, 'edit')
        },
      },
      // { key: 'createdTime', title: t('common.createTime'), dataIndex: 'createdTime', width: '180px' },
    ]
  });

  const searchOptions: TableFormSearchConfig<RolePageGetParams> = {
    searchFields: [{ label: getColTitle(), key: 'name', type: 'input', },]
  }

  const { toast, message } = useToast();
  console.log(selectDatas)
  return <div className="max-h-[500px] pt-2 overflow-hidden flex-col flex gap-[16px]"
  >
    <div className="text-[18px] font-500 flex items-center gap-4">{getTitle()}
      <div className="flex items-center gap-1">
        <Checkbox id="knowledgeRoleAll" checked={checked} onCheckedChange={(val) => onChange?.(val as boolean, selectDatas)}></Checkbox>
        <Label className="text-text-regular cursor-pointer" htmlFor="knowledgeRoleAll">{t('page.space.role.isAllType')}</Label>
      </div>
    </div>
    <SearchForm options={searchOptions} onChange={setSearchParams as any} onSearch={search as any} onReset={reset}></SearchForm>

    <Table loading={loading} data={datalist} rowSelection={null}
      pagination={pagination}
      columns={columns}
    ></Table>
  </div>
}
