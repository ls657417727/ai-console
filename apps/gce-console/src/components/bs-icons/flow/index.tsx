import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export const AssistantIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="assistant" {...props} ></SvgIcon>
});

export const SkillIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="skill" {...props} ></SvgIcon>
});

export const FlowIcon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="flow" {...props} ></SvgIcon>
});

export const Skill2Icon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="skill2" {...props} ></SvgIcon>
});

export const Flow2Icon = forwardRef<
  SVGSVGElement & { className: any },
  React.PropsWithChildren<{ className?: string }>
>((props, ref) => {
  return <SvgIcon ref={ref} name="flow2" {...props} ></SvgIcon>
});

