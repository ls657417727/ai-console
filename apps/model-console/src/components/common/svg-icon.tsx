import { forwardRef, useMemo, type SVGProps } from 'react'

type SvgIconProps = SVGProps<SVGSVGElement> & {
  size?: string | number
  color?: string
  prefix?: string
  name: string
}

/**
 * @Svg组件
 * @props  color   图标颜色
 * @props  name 图标名称--文件名称
 * @props  size  图标大小
 * @props  prefix 前缀 默认icon
 */

const SvgIcon = forwardRef<SVGSVGElement, SvgIconProps>(function SvgIcon(
  { color, name, size = 16, prefix = 'icon-', className, ...rest },
  ref
) {
  const symbolId = useMemo(() => `#${prefix}${name}`, [prefix, name])
  return (
    <svg
      ref={ref}
      className={className}
      aria-hidden='true'
      width={size}
      height={size}
      fill={color}
      {...rest}
    >
      <use href={symbolId} fill={color} />
    </svg>
  )
})

export default SvgIcon
