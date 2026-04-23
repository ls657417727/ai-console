import { useMemo } from "react";
import SmartTruncateMiddle from "./truncate-middle-array";
type Props = {
  path?: string[];
  label: string;
  id: string;
  itemSize?: number;
  noPath?: boolean;
  keyword?: string;
}
export const Card = ({ path, label, id, noPath, keyword, itemSize }: Props) => {
  const _keyword = useMemo(() => keyword, [keyword]);
  return <>
    <div className="org">
      <div className="item-text-con" style={{ height: itemSize + 'px' }}>
        <div style={{ display: 'inherit' }}>
          <span className="path-label truncate" style={{ maxWidth: '100%' }} title={label}> {label} </span>
        </div>
        {((noPath && _keyword) || !noPath) && <div style={{ display: 'inherit' }}>
          <SmartTruncateMiddle
            className="path-name w-full"
            path={path || []}
          />
          {/* <span className="path-name truncate w-full" title={path?.join('/')}> {path?.join('/')} </span> */}
        </div >}
      </div >
    </div >
  </>
}
