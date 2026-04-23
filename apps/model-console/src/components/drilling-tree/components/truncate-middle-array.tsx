// components/SmartTruncateMiddle.tsx
import { memo, useEffect, useRef, useState, type CSSProperties } from 'react';
import { debounce } from 'lodash-es';
import { cn } from '@/lib/utils';

interface Props {
  path: string[];
  maxLength?: number; // 最终显示的最大字符数（含 ...）
  className?: string;
  // props?: any
  style?: CSSProperties
}
/**处理数组数据显示中间溢出 ，原理递归判断溢出，直到最后一个*/
function SmartTruncateMiddle({
  path,
  maxLength = 30,
  className = '',
  style = undefined
}: Props) {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [count, setCount] = useState(1);
  const [stop, setStop] = useState(false);
  const [display, setDisPlay] = useState(false);
  const checkOverflow = () => {
    const element = measureRef.current;
    if (element) {
      const isOverflow = element.scrollWidth > element.clientWidth;
      setIsOverflowing(isOverflow);
      if (isOverflow) {
        truncateMiddle(path)
      }
      !isOverflow && setStop(true);
      return isOverflow
    }
    return false
  }
  const value = path.join('/')
  const [displayText, setDisplayText] = useState(value)

  // 如果溢出，才做中间截断
  // 中间截断逻辑
  function truncateMiddle(str: string[]): any {
    setStop(false);

    if (str.length === 0) return '';
    if (str.length === 1) return str[0];
    const lastStr = str[str.length - 1]
    if (str.length - 1 - count <= 0) { //最后一个分界线
      setDisplayText(lastStr)
      return lastStr
    }
    const _delArr = [...str].slice(0, str.length - 1 - count)
    const resultStr = _delArr.join('/') + '...' + lastStr
    // console.log('resultStr', resultStr
    setCount(count + 1)
    setDisplayText(resultStr)
    return resultStr
  }
  useEffect(() => {
    checkOverflow()
  }, [displayText])

  // useEffect(() => {
  //   console.log('path',path)
  // },[path])
  return (
    <>
      {/* {stop && <span
        // ref={measureRef}
        style={style}
        className={`inline-block overflow-hidden whitespace-nowrap  ${className}`}
        title={value} // 鼠标悬停显示完整文本（可选）
      >
        {displayText}
      </span>} */}
      {/* 测量溢出 */}
      {<span
        ref={measureRef}
        className={cn(`inline-block overflow-hidden absolute top-[30px]  w-[calc(100%+50px)]! opacity-0 ${className}`, stop && 'opacity-100')}
        style={{
          // position: 'absolute',
          visibility: stop ? 'visible' : 'hidden',
          whiteSpace: 'nowrap',
          // pointerEvents: 'none',
        }}
        title={value}
      >
        {displayText}
      </span>}

    </>
  );
}

export default memo(SmartTruncateMiddle)

