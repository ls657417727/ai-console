

// 表格的更多操作

import { cn } from "@/lib/utils";
import { Button, Popover, PopoverContent, PopoverTrigger } from "@gce/ui";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import AuthButton from "../common/auth-button";
type Item = {
  /**名称 */
  label: string;
  /**code */
  className?: string;
  /**按钮权限码 */
  code?: string | string[];
  /**默认hidden隐藏 */
  action?: 'disable' | 'hidden';
  /**是否显示显示按钮，默认显示 true,需与权限码code 交集 */
  isShow?: boolean;
  /**点击事件 */
  onClick?: (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => void
}
export type Props = {
  renderList?: Item[];
  count?: number
}
/**表格操作更多按钮 */
export default function MoreOperate({ renderList = [] }: Props) {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const openPopover = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const closePopover = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      closeTimerRef.current = null;
    }, 120);
  };

  useEffect(() => {
    return () => {
      clearCloseTimer();
    };
  }, []);

  const renderBtns = renderList.length > 0 ? renderList.map((item, index) => {
    const { isShow = true } = item || {}
    const code = item.code || '';
    const btn = <Button key={item.label + index} className={cn('p-0 h-5 mb-[1px]', item.className || '')} variant={'link'} onClick={(e) => item?.onClick?.(e)}>{item.label}</Button>
    // 先屏蔽，因为父组件TableOperateButtonGroup使用它判断权限了的
    if (code) {
      // 先屏蔽，因为父组件TableOperateButtonGroup使用它判断权限了的
      // const { hasPermission } = useAuthButton(code) //判断code权限
      return <AuthButton code={item.code || ''} action={item.action || 'hidden'}>
        {btn}
      </AuthButton>
    }
    return isShow ? btn : null
  }) :
    null
  const empty = (renderBtns || [])?.filter(Boolean).length === 0;//渲染的列表为空不渲染该组件
  if (empty) {
    return null;
  }
  return <Popover open={open} onOpenChange={(nextOpen) => {
    clearCloseTimer();
    setOpen(nextOpen);
  }}>
    <PopoverTrigger asChild >
      <Button
        size='icon'
        className="bg-transparent hover:bg-transparent hover:text-primary/80"
        onMouseEnter={openPopover}
        onMouseLeave={closePopover}
        onClick={(e) => e.stopPropagation()}
      >
        <ChevronDown size={16} className="text-primary relative top-[2px]"></ChevronDown>
      </Button>
    </PopoverTrigger>

    <PopoverContent
      className="w-[auto] px-3 py-2"
      onMouseEnter={openPopover}
      onMouseLeave={closePopover}
    >
      <div className="flex flex-col gap-2">
        {renderBtns}
      </div>
    </PopoverContent>
  </Popover>
}
