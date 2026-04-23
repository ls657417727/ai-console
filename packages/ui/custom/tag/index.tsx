// components/Tag.tsx
import type { FC, ReactNode, MouseEvent } from 'react';
import { cn as classNames } from '@/lib/utils';
import './Tag.css';
import { X } from 'lucide-react';

//  更新类型定义
/**error和danger颜色一致 */
export type TagType = 'primary' | 'success' | 'warning' | 'danger' | 'error' | 'info' | 'default';
export type TagSize = 'medium' | 'small' | 'mini' | 'large';
export type TagTheme = 'plain' | 'round' | 'ghost' | '';

interface TagProps {
  /* 类型 */
  type?: TagType; // 默认为 primary（见下方 defaultProps）
  /**大小 */
  size?: TagSize;
  /**主题 */
  theme?: TagTheme;
  /**theme为null时，背景颜色 */
  color?: string;
  /**可关闭 */
  closable?: boolean;
  /**关闭事件 */
  onClose?: (e: MouseEvent) => void;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
}

const Tag: FC<TagProps> = ({
  type = 'default', // ✅ 默认为 'primary'
  size = 'small', //UI 尺寸默认small
  theme = '',
  color,
  closable = false,
  onClose,
  onClick,
  children,
  className,
}) => {
  const handleClose = (e: MouseEvent) => {
    e.stopPropagation();
    onClose?.(e);
  };

  const customStyle = color && !theme ? { backgroundColor: color } : {};
  const textColor = color && theme === 'plain' ? { color } : {};
  const tagType = type === 'error' ? 'danger' : type;
  const classes = classNames(
    'react-tag',
    `react-tag--${tagType}`,
    `react-tag--${size}`,
    {
      'react-tag--plain': theme === 'plain',
      'react-tag--round': theme === 'round',
      'react-tag--ghost': theme === 'ghost',
      'react-tag--closable': closable,
    },
    className
  );

  return (
    <span
      className={classes}
      style={{ ...customStyle, ...textColor }}
      onClick={onClick}
    >
      <span className="react-tag__content">{children}</span>
      {closable && (
        <span
          className="react-tag__close"
          onClick={handleClose}
        >
          <X className="h-3 w-3 relative top-[1px]"></X>
        </span>
      )}
    </span>
  );
};

export default Tag;
