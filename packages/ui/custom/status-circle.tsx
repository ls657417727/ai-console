import React, { useMemo } from 'react';

interface StatusCircleProps {
  color?: string; // 支持十六进制或 CSS 变量
  title?: string;
  size?: number | string;
  shadow?: boolean;
  type?: 'info' | 'success' | 'warning' | 'error' | 'default' | 'primary';
  children?: React.ReactNode;
  className?: string;
}

export default function StatusCircle({
  color,
  title,
  size = 8,
  shadow = true,
  type = 'default',
  children,
  className = ''
}: StatusCircleProps) {

  // 1. 根据 type 映射到 CSS 变量名
  // 请确保你的 theme.css 中定义了对应的变量，例如 --success, --error
  const finalColor = useMemo(() => {
    if (color) return color;
    if (!type || type === 'default') return '#909399';
    return `var(--${type})`;
  }, [type, color]);

  // 2. 计算圆圈样式
  const circleStyle = useMemo(() => {
    const pixelSize = typeof size === 'number' ? `${size}px` : size;

    return {
      backgroundColor: finalColor,
      width: pixelSize,
      height: pixelSize,
      borderRadius: '50%',
      /**
       * 技巧：由于 CSS 变量无法像 JS 字符串那样简单拼接 '9a' 透明度
       * 我们直接使用变量，或者在 theme.css 里定义阴影颜色。
       * 如果 finalColor 是 var(--success)，大多数现代浏览器支持用 color-mix 处理透明度
       */
      boxShadow: shadow
        ? `0 0 6px color-mix(in srgb, ${finalColor}, transparent 40%)`
        : 'none',
    } as React.CSSProperties;
  }, [size, finalColor, shadow]);

  return (
    <div className={`flex items-center ${className}`}>
      {/* 圆点 */}
      <div className="inline-block shrink-0" style={circleStyle} />

      {/* 内容 */}
      {(title || children) && (
        <div className="ml-[10px] font-medium text-[var(--text-primary)] flex-1 flex items-center">
          {title && <span>{title}</span>}
          {children}
        </div>
      )}
    </div>
  );
};
