import { useMemo } from "react";
import imgUrl from '../icon/org.svg'
import SmartTruncateMiddle from "./truncate-middle-array";
type Props = {
  path?: string[];
  label: string;
  id: string;
  itemSize?: number;
  noPath?: boolean;
  keyword?: string;
}
export const OrgCard = ({ path, label, id, noPath, keyword, itemSize }: Props) => {
  const _keyword = useMemo(() => keyword, [keyword]);
  return <>
    <div className="org">
      <img src={imgUrl} height={(itemSize || 40) - 8} width={(itemSize || 40) - 8} />
      <div className="item-text-con" style={{ height: itemSize + 'px' }}>
        <div style={{ display: 'inherit' }}>
          <span className="path-label truncate" style={{ maxWidth: '100%' }} title={label}> {label} </span>
        </div>
        {((noPath && _keyword) || !noPath) && <div style={{ display: 'inherit' }}>
          <SmartTruncateMiddle className="path-name truncate w-full" path={path || []}>

          </SmartTruncateMiddle>
          {/* <span className="path-name truncate w-full" title={path?.join('/')}> {path?.join('/')} </span> */}
        </div>}
      </div>
    </div >
  </>
}
