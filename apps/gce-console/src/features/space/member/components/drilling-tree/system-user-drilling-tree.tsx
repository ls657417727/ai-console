
import { useContext, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
// import { pageTypeContext, type pageTypeContextType } from "./context";
import DrillingTree from "@/components/drilling-tree";
import { orgOrgUserTreeGet, roleOrgUserTreeGet } from "@/servers";

import './member-dialog.scss'
import { cn } from "@/lib/utils";
type Props = {
  selectedData?: string[];
  className?: string;
  height?: number;
  /**禁用的数据 */
  disabledData?: string[];
  onChange?: (...rest: any[]) => void
}
const SystemUserDrillingTree = ({ onChange, selectedData = [], disabledData = [], className = '', height = undefined }: Props) => {
  // pageType渲染的页面类型
  // const { spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const { t } = useTranslation()
  const onOrgCheckChange = (...rest: string[][]) => {
    onChange?.(rest[0])
  }
  // 自定义树型请求
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        // return orgOrgUserTreeGet(params)
        return roleOrgUserTreeGet(params)
      }
    }
  }, [])

  const itemCellRender = (props: any) => {
    const { data, path, orgSvg, userSvg } = props || {}
    if (data.dataType === 1) {
      return (
        <div className="flex items-center gap-2 py-1">
          <img width='32px' height='32px' src={orgSvg}></img>
          <span className="text-text-regular  flex-1 truncate" title={data.name}>
            {data.name}
          </span>
        </div>
      )
    }
    return userItemCellRender(props)
  }
  const orgItemCellRender = (props: any) => {
    const { data, path, orgSvg, userSvg } = props || {}
    return <>
      <div className="flex items-center gap-2 py-1">
        <img width='32px' height='32px' src={orgSvg}></img>
        <span className="text-text-regular flex-1 truncate" title={data.name}>
          {data.name}
        </span>
      </div></>
  }
  const userItemCellRender = (props: any) => {
    const { data, path, orgSvg, userSvg } = props || {}
    // console.log('data',data)
    // const orgName = path.join('/')

    const orgName = path?.[path?.length - 1] || ''
    let type = '1';
    // 根据需求渲染
    if (data.name && data.username && data.sourceUserId) {
      type = '1'
    } else if (data.name && data.sourceUserId) {
      type = '2'
    } else {
      type = '3'
    }
    const first = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center cursor-default">
          <div className="flex-1 truncate">
            <span className="mr-1" title={data.name}>{data.name}</span>
            <span className="text-xs" title={data.username}>({data.username})</span>
          </div>
          <div className="text-[10px]" title={data.sourceUserId}>
            {(data.sourceUserId || '').length > 13 ? (data.sourceUserId || '').slice(0, 13) + '...' : data.sourceUserId}
          </div>
        </div>
      )
    }
    const second = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center cursor-default">
          <div className="flex-1 truncate" title={data.name}>
            <span>{data.name}</span>
          </div>
          <div className="text-[10px]">
            {(data.sourceUserId || '').length > 13 ? (data.sourceUserId || '').slice(0, 13) + '...' : data.sourceUserId}
          </div>
        </div>
      )
    }
    const third = () => {
      return (
        <div className="flex justify-between overflow-hidden items-center cursor-default">
          <div className="flex-1 truncate" title={data.username || data.name}>
            <span>{data.username || data.name}</span>
          </div>
        </div>
      )
    }
    return (
      <div className="flex overflow-hidden w-[calc(100%+65px)] flex-1 items-center gap-2 py-1 cursor-default">
        <img width='32px' height='32px' src={userSvg}></img>
        <div className="text-text-regular flex-1 overflow-hidden">
          <div className="mb-1 overflow-hidden">
            {type === '1' && first()}
            {type === '2' && second()}
            {type === '3' && third()}
          </div>
          <div className="text-[10px] truncate" title={orgName}>{orgName}</div>
        </div>

      </div>
    )
  }
  // const [themeText] = useState({
  //   selectBox: {
  //     placeholder4: t('components.drillingTree.placeHolderOrgorPerson'),
  //   },
  //   selectUserBox: {
  //     placeholder2: t('page.space.inputUserOrNameOrStudentId'), // 人员
  //   }
  // })
  const themeText = useMemo(() => {
    return {
      selectBox: {
        placeholder4: t('components.drillingTree.placeHolderOrgorPerson'),
      },
      selectUserBox: {
        placeholder2: t('page.space.inputUserOrNameOrStudentId'), // 人员
      }
    }
  }, [t])
  return (
    <DrillingTree
      className={cn('member-dialog-custeom-drillingtree', className)}
      checkStrictly={false}
      itemSize={50}
      height={height || 220}
      fields={{
        value: 'id',
        label: 'name',
        showValue: 'id',
        children: 'children',
        searchFields: ['username'],
        virtualOrg: (item) => item.physical === false ? t('components.drillingTree.xu') : ''
      }}
      cacheKey='cacheOrgAndUserTreeByCurSystem'
      treeRequest={drillingTreeRequest}
      isOrgFn={node => {
        return [1].includes(node?.dataType)
      }}
      disabledFn={(node) => disabledData.includes(node.id)}
      selectedData={selectedData}
      onChange={onOrgCheckChange}
      mode={4}
      itemCellRender={itemCellRender}
      orgItemCellRender={orgItemCellRender}
      userItemCellRender={userItemCellRender}
      themeText={themeText}
    />
  );
}

export default SystemUserDrillingTree;
