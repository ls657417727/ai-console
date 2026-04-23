import SvgIcon from "./svg-icon";

export default function LoadingIcon(props: { size?: number; color?: string;className?:string }) {
  return (
    <SvgIcon name="loading" size={32} {...props}></SvgIcon>
  )
}
