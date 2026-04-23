

import { Button } from "@gce/ui";
import AuthButton, { useAuthButton } from "../common/auth-button";
import MoreOperate, { type Props } from "./more-operate";
import { cn } from "@/lib/utils";

/**三个（包含）以上的按钮使用该组件渲染按钮 */ //动态分配按钮
export default function TableOpButtonGroup({ renderList = [], count = 2 }: Props) {

  // 过滤无权限的按钮，没配置code也展示
  const renderButtons = renderList.filter((item, index) => {
    const { isShow = true, action = 'hidden' } = item || {};
    if (item.code) {
      const { hasPermission } = useAuthButton(item.code)
      if (hasPermission && isShow) {
        return true
      }
      if (action === 'disable') {
        return true //显示按钮
      }
      return false
    } else {
      return isShow ? true : false
    }
  })
  //显示的按钮
  const showBtns = renderButtons.slice(0, count).map((item, index) => {
    const btn = (
      <Button
        key={index}
        variant={'link'}
        className={cn('', item.className)}
        onClick={(e) => item?.onClick?.(e)}
      >
        {item.label}
      </Button>
    )
    if (item.code) {
      return (
        <AuthButton key={index} code={item.code || ''} action={item.action || 'hidden'}>
          {btn}
        </AuthButton>
      )
    }
    return btn;
  });
  // 下拉的按钮
  const moreBtns = renderButtons.slice(count);

  return <div className="flex items-center flex-wrap">
    <div className="flex items-center gap-2">
      {showBtns}
    </div>
    <MoreOperate renderList={moreBtns}></MoreOperate>
  </div>
}
