import type { ReactNode } from "react";
import TooltipComp from "./tooltip";
import SvgIcon from "./svg-icon";
import { QuestionMarkCircledIcon } from "@radix-ui/react-icons";
type Props = {
  content?: ReactNode | string;
  children?: ReactNode;
}
/**
 * 提示问题信息组件
 * @param param0
 * @returns
 */
export default function QuestionTips({ content='', children = null }: Props) {
  if(!content && !children) {
    return <QuestionMarkCircledIcon></QuestionMarkCircledIcon>
  }
  return <TooltipComp content={content}>
    {children || <QuestionMarkCircledIcon></QuestionMarkCircledIcon>}
  </TooltipComp>
}
