
import { useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
// import { pageTypeContext, type pageTypeContextType } from "./context";
import DrillingTree from "@/components/drilling-tree";
import { orgOrgTreeGet, roleListGet } from "@/servers";
import SystemMemberSysRolePng from '@/assets/imgs/spaceMemberSysRole.png'
import './member-dialog.scss'
import { cn } from "@/lib/utils";
type Props = {
  selectedData?: string[];
  className?: string;
  /**禁用的数据 */
  disabledData?: string[];
  onChange?: (...rest: any[]) => void
}
const SysRoleDrillingTree = ({ onChange, selectedData = [], disabledData = [], className = '' }: Props) => {
  // pageType渲染的页面类型
  // const { spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const { t } = useTranslation()
  const onOrgCheckChange = (...rest: string[][]) => {
    onChange?.(rest[0])
  }

  // 自定义树型请求
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data.content',
      params: {
        queryType: '2' //系统角色
      },
      httpFn(params: any) {
        return roleListGet(params)
      }
    }
  }, [])

  const itemCellRender = (props: any) => {
    const { data, path, userSvg } = props || {}
    return (
      <div className="flex items-center gap-2 py-1 cursor-default">
        <img width='32px' height='32px' src={SystemMemberSysRolePng}></img>
        <span className="text-text-regular flex-1 truncate" title={data.name}>
          {data.name}
        </span>
      </div>
    )
  }
  const orgItemCellRender = (props: any) => {
    const { data, path, userSvg } = props || {}
    return (
      <div className="flex items-center gap-2 py-1 cursor-default">
        <img width='32px' height='32px' src={SystemMemberSysRolePng}></img>
        <span className="text-text-regular flex-1 truncate" title={data.name}>
          {data.name}
        </span>
      </div>
    )
  }
  // const [themeText] = useState({
  //   selectBox: {
  //     placeholder3:t('page.space.pleaseInputSysRoleName'),
  //     title3:t('page.space.selectRole')
  //   },
  //   selectOrgBox: {
  //     title:t('page.space.hasSelectRole'),
  //     placeholder: t('page.space.pleaseInputSysRoleName'), // 人员
  //   }
  // })
  const themeText = useMemo(() => {
    return {
      selectBox: {
        placeholder3: t('page.space.pleaseInputSysRoleName'),
        title3: t('page.space.selectRole')
      },
      selectOrgBox: {
        title: t('page.space.hasSelectRole'),
        placeholder: t('page.space.pleaseInputSysRoleName'), // 人员
      }
    }
  }, [t])
  return (
    <DrillingTree
      className={cn('member-dialog-custeom-drillingtree', className)}
      checkStrictly={false}
      itemSize={50}
      height={220}
      fields={{
        value: 'id',
        label: 'name',
        showValue: 'id',
        children: 'children',
        virtualOrg: (item) => item.physical === false ? t('components.drillingTree.xu') : ''
      }}
      treeRequest={drillingTreeRequest}
      isOrgFn={node => {
        return true
      }}
      disabledFn={(node) => disabledData.includes(node.id)}
      selectedData={selectedData}
      onChange={onOrgCheckChange}
      mode={3}
      itemCellRender={itemCellRender}
      orgItemCellRender={orgItemCellRender}
      themeText={themeText}
    />
  );
}

export default SysRoleDrillingTree;
