import { useMemo } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { cn } from '@/lib/utils'

interface QRCodeProps {
  value: string
  size?: number
  color?: string
  bgColor?: string
  icon?: string
  iconSize?: number
  className?: string
}

export default function QRCode({
  value,
  size = 256,
  color = '#000000',
  bgColor = '#FFFFFF',
  icon,
  iconSize = 40,
  className,
}: QRCodeProps) {
  const imageSettings = useMemo(() => {
    if (!icon) return undefined
    return {
      src: icon,
      width: iconSize,
      height: iconSize,
      excavate: true,
    }
  }, [icon, iconSize])

  return (
    <div className={cn('relative inline-block', className)}>
      <QRCodeSVG
        value={value}
        size={size}
        fgColor={color}
        bgColor={bgColor}
        level={icon ? 'H' : 'M'}
        includeMargin={false}
        imageSettings={imageSettings}
      />
    </div>
  )
}
