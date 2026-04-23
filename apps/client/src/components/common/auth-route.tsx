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
  path: string | string[];
  /**无权限的行为，禁用or隐藏。disable：用于表格中的按钮启停开关 */
  action?: 'disable' | 'hidden'

}
/**有权限返回子元素，没权限返回 null,null */
const AuthRoute = ({
  children,
  path = '',
  action = 'hidden',
}: AuthButtonProps): ReactNode | null => {
  const { hasPermission } = useAuthRoute(path)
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
export const useAuthRoute = (code: string | string[]) => {
  const { allowedPaths } = useAuth()
  const location = useLocation();
  const pathname = location.pathname || '';
  //当前路由按钮权限
  const curRouteBtnPermissins: string[] = [];
  const allButtonCodes = allowedPaths;
  // 统一转为数组处理
  const requiredCodes = Array.isArray(code) ? code : [code];

  // 检查是否有任意一个所需权限存在于当前路由的权限列表中
  const hasPermission = requiredCodes.some((perm) => {
    return allButtonCodes.includes(perm)
  }
  );

  return {
    curRouteBtnPermissins,
    requiredCodes,
    hasPermission

  }
}
/**通过path校验全新 */
export default AuthRoute;
