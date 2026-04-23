// components/AuthButton.tsx
import { useAuth } from '@/context/auth-provider';
import { cn } from '@/lib/utils';
import { useLocation } from '@tanstack/react-router';
import React, { Children, cloneElement, isValidElement, type ButtonHTMLAttributes, type FC, type ReactNode } from 'react';

interface AuthButtonProps {
  children: ReactNode;
  /**
   * 需要的权限（满足其一即可）
   */
  code: string | string[];
  /**无权限的行为，禁用or隐藏。disable：用于表格中的按钮启停开关 */
  action?: 'disable' | 'hidden'
  /**是否通过所有按钮code判断，默认false */
  allCode?: boolean;
}
/**有权限返回子元素，没权限返回 null,null */
const AuthButton = ({
  children,
  code = '',
  action = 'hidden',
  allCode = false,
}: AuthButtonProps): ReactNode | null => {
  const { curRouteBtnPermissins, hasPermission, requiredCodes } = useAuthButton(code, allCode)
  const returnValue = <>
    {children}
  </>
  if (hasPermission) {
    return returnValue
  }
  // 无权限
  if (action === 'hidden') {
    return null
  }
  //禁用行为显示禁用操作
  if (action === 'disable') {
    const cloneChildren: any = React.Children.map(children, (child) => {
      if (isValidElement(child)) {
        return cloneElement(child, {
          disabled: true,
          className: cn(
            (child.props as any)?.className,
            ""
          ),
        } as any);
      }
      // 如果不是有效元素（如文本、数字、null），原样返回
      return child;
    })
    return cloneChildren
  }
  // if (curRouteBtnPermissins.length === 0) return null;
  // if (!code || (typeof code === 'string' && code.trim() === '')) {
  //   return null;
  // }
  return null
};
/**验证权限 */
export const useAuthButton = (code: string | string[], flag = false) => {
  const { buttonPermissions = {} } = useAuth()
  const location = useLocation();
  const pathname = location.pathname || '';
  //当前路由按钮权限
  const curRouteBtnPermissins: string[] = [];
  const allButtonCodes = flag ? Object.values(buttonPermissions).flat() : [];
  (buttonPermissions?.[pathname] || []).forEach((item) => {
    // 确保 item 是字符串（防御性编程）
    if (typeof item !== 'string') return;
    // 移除所有空格并 trim
    const cleaned = item.replaceAll(' ', '').trim();
    // 跳过空字符串
    if (!cleaned) return;
    if (cleaned.includes(';')) {
      const perms = cleaned
        .split(';')
        .map(p => p.trim()) // 再次 trim（防分号后有空格，如 "a; b"）
        .filter(p => p);    // 过滤空字符串
      curRouteBtnPermissins.push(...perms);
    } else {
      curRouteBtnPermissins.push(cleaned);
    }
  });
  // 统一转为数组处理
  const requiredCodes = Array.isArray(code) ? code : [code];

  // 检查是否有任意一个所需权限存在于当前路由的权限列表中
  const hasPermission = requiredCodes.some((perm) => {
    return curRouteBtnPermissins.includes(perm) || allButtonCodes.includes(perm)
  }
  );

  return {
    curRouteBtnPermissins,
    requiredCodes,
    hasPermission

  }
}
export default AuthButton;
