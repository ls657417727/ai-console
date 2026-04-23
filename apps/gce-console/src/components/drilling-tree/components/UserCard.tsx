import { useConfirm } from "@/hooks/use-confirm";
import { useEffect, useMemo } from "react";
import Tag from '@gce/ui/custom/tag'
import imgUrl from '../icon/user.svg'
import { useTranslation } from "react-i18next";
import SmartTruncateMiddle from "./truncate-middle-array";
type Props = {
  itemSize: number;
  path: string[];
  label: string;
  id: string;
  parents?: { path: string[]; label: string; id: string }[];
  tags?: { type: 'primary' | 'success' | 'warning' | 'danger'; text: string }[];

  noPath?: boolean;
  keyword?: string;
}
export const UserCard = ({ path, label, id, noPath, keyword, itemSize, parents, tags }: Props) => {
  const { t } = useTranslation()
  const { confirm } = useConfirm()

  const _keyword = useMemo(() => keyword, [keyword]);
  const open = () => {
    const list = (
      <div>
        {parents?.map((item, index) => (
          <div>
            {index + 1}. {item?.path?.join('/')}
          </div>
        ))}
      </div>
    );
    // ElMessageBox.alert(list, '其他所在组织');
    confirm({
      title: t('components.drillingTree.otherOrgByAll'),
      desc: list,
    })
    // ElMessageBox.alert(props.parents?.map((item) => item?.path?.join('/')).join('\n'), '所在组织');
  };

  const styleCss = parents && parents?.length > 1 ? { maxWidth: 'calc(100% - 50px)' } : { width: '100%' }
  return <>
    <div className="user cursor-default">
      <img src={imgUrl} height={(itemSize || 40) - 8} width={(itemSize || 40) - 8} />
      <div className="item-text-con" style={{ height: itemSize + 'px' }}>
        <div style={{ display: 'inherit', alignItems: 'center', gap: '8px' }}>
          <div className="path-label" style={{}} >
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 truncate" title={label}>{label}</div>
              <div className="path-name" style={{ maxWidth: '80px' }} title={id}>
                {`${id || ''}`?.length > 13 ? `${id || ''}`.slice(0, 10) + '...' : id}
              </div>
            </div>

          </div>

          {(tags || []).map((tag, index) => {

            return <Tag type={tag.type} size="small" key={index}>{tag?.text} </Tag>
          })}
        </div>
        {(noPath && _keyword) || !noPath &&
          <div style={{ display: 'inherit' }}>
            {/* <span
              className="path-name truncate"
              style={{ paddingRight: '8px', ...styleCss }}
              title={path?.join('/')}>
              {path?.join('/')}
            </span> */}
            <SmartTruncateMiddle
              className="path-name w-full"
              style={{ paddingRight: '8px', ...styleCss }}
              path={path || []}
            />
            {parents && parents?.length > 1 && <div onClick={(e) => { e.stopPropagation(); open() }} className="path-detail">{t('components.drillingTree.otherOrg')}</div>}
          </div>}

      </div >
    </div >
  </>
}
