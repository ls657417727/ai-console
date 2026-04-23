import { User2, User2Icon } from "lucide-react";
import LineClampTooltip from "./line-clamp-tooltip";



type Props = {
  /**用户名 */
  username?: string;
  /**姓名 */
  name?: string;
  /**学工号/id */
  sourceUserId?: string;
}
export default function UserInfoTable({
  username = '',
  name = '',
  sourceUserId = ''
}) {
  const first = () => {
    return <div className="w-full flex gap-2 items-center">
      {/* <User2 ></User2> */}
      <Avatar name={name}></Avatar>
      <div className="flex-1 overflow-hidden">
        <LineClampTooltip className="">
          {name || '-'} <span className="ml-[1px] text-text-regular">({username || '-'})</span>
        </LineClampTooltip>
        <LineClampTooltip className="text-text-regular text-xs">
          {sourceUserId}
        </LineClampTooltip>
      </div>
    </div>
  }
  const second = () => {
    return <div className="w-full flex gap-2 items-center">
      <Avatar name={name}></Avatar>
      <div className="flex-1 overflow-hidden">
        <LineClampTooltip className="">
          {name || '-'}
        </LineClampTooltip>
        <LineClampTooltip className="text-text-regular text-xs">
          {sourceUserId}
        </LineClampTooltip>
      </div>
    </div>
  }
  const third = () => {
    return <div className="w-full flex gap-2 items-center">
      {/* <User2Icon></User2Icon> */}
      <Avatar name={username || name || sourceUserId}></Avatar>

      <div className="flex-1 overflow-hidden">
        <LineClampTooltip className="">
          {username || name || sourceUserId || '-'}
        </LineClampTooltip>
      </div>
    </div>
  }
  if (username && name && sourceUserId) {
    return first()
  } else if (name && sourceUserId) {
    return second()
  } else if (username) {
    return third()
  } else if (name) {
    return third()
  } else if (sourceUserId) {
    return third()
  } else {
    return '-'
  }
}



function Avatar({ name = '' }) {
  const render = name ? name.slice(0, 1).toUpperCase() : ''
  return <div className="w-8 h-8 text-center px-[9px] py-[6px] rounded-[30px] overflow-hidden bg-[#E8EFFD] dark:bg-layout">
    <span className="font-[500] text-primary">{render}</span>
  </div>
}
