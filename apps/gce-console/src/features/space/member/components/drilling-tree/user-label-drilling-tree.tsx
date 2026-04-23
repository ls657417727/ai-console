
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
// import { pageTypeContext, type pageTypeContextType } from "./context";
import DrillingTree from "@/components/drilling-tree";
import { userTagListMemberPost, userTagPageGet } from "@/servers";
import spaceMemberSysUserLabelPng from '@/assets/imgs/spaceMemberSysUserLabel.png'
import './member-dialog.scss'
import { cn } from "@/lib/utils";
type Props = {
  selectedData?: string[];
  className?: string;
  height?: number;
  /**禁用的数据 */
  disabledData?: string[];
  /**是否开启已选标签成员预览 */
  enableMemberPreview?: boolean;
  onChange?: (...rest: any[]) => void
}
const UserLabelDrillingTree = ({
  onChange,
  selectedData = [],
  disabledData = [],
  className = '',
  height = 220,
  enableMemberPreview = false,
}: Props) => {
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
        current: 1,
        size: 1000,
      },
      httpFn(params: any) {
        return userTagPageGet(params)
      }
    }
  }, [])

  const itemCellRender = (props: any) => {
    const { data, path, userSvg } = props || {}
    return (
      <div className="flex items-center gap-2 py-1 cursor-default">
        <img width='32px' height='32px' src={spaceMemberSysUserLabelPng}></img>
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
        <img width='32px' height='32px' src={spaceMemberSysUserLabelPng}></img>
        <span className="text-text-regular flex-1 truncate" title={data.name}>
          {data.name}
        </span>
      </div>
    )
  }
  const userDialogItemCellRender = (props: any) => {
    const { data, userSvg } = props || {}
    const orgPath = Array.isArray(data?.orgNameChain) && data.orgNameChain.length
      ? data.orgNameChain.join('/')
      : '-'
    return (
      <div className="flex items-center gap-3 py-1 cursor-default w-full">
        <img width='32px' height='32px' src={userSvg}></img>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="text-text-regular truncate" title={data?.name || data?.sourceUserId}>
            {data?.name || data?.sourceUserId || '-'}
          </span>
          <span className="text-text-secondary text-xs truncate" title={orgPath}>
            {orgPath}
          </span>
        </div>
      </div>
    )
  }
  const selectedOrgDialogUserRequest = useMemo(() => {
    if (!enableMemberPreview) {
      return undefined
    }
    return async (node: any) => {
      const userTagId = String(node?.data?.id || node?.key || '')
      if (!userTagId) {
        return []
      }
      try {
        const res = await userTagListMemberPost({ userTagId })
        const list = res?.data?.content || []
        return list.map((member, index) => {
          const sourceUserId = member?.sourceUserId || ''
          const name = member?.name || sourceUserId || '-'
          const key = sourceUserId || `${name}-${index}`
          return {
            id: key,
            key,
            label: name,
            showId: sourceUserId,
            children: [],
            data: {
              ...member,
              name,
              sourceUserId,
              orgNameChain: Array.isArray(member?.orgNameChain) ? member.orgNameChain : [],
            },
          }
        })
      } catch {
        return []
      }
    }
  }, [enableMemberPreview])
  // const [themeText] = useState({
  //   selectBox: {
  //     placeholder3: t('page.space.pleaseInputLabelName1'),
  //     title3:t('page.space.selectLabel')
  //   },
  //   selectOrgBox: {
  //     title:t('page.space.hasSelectLabel'),
  //     placeholder: t('page.space.pleaseInputLabelName1'), // 人员
  //   }
  // })
  const themeText = useMemo(() => {
    return {
      selectBox: {
        placeholder3: t('page.space.pleaseInputLabelName1'),
        title3: t('page.space.selectLabel')
      },
      selectOrgBox: {
        title: t('page.space.hasSelectLabel'),
        placeholder: t('page.space.pleaseInputLabelName1'), // 人员
        dialogUnit: t('components.drillingTree.person'),
      }
    }
  }, [t])
  return (
    <DrillingTree
      className={cn('member-dialog-custeom-drillingtree', className)}
      checkStrictly={false}

      itemSize={50}
      height={height}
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
      userItemCellRender={userDialogItemCellRender}
      selectedOrgDialogUserRequest={selectedOrgDialogUserRequest}
      themeText={themeText}
    />
  );
}

export default UserLabelDrillingTree;
