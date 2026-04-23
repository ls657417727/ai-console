import { cn } from '@/lib/utils';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
  Button,
} from '@gce/ui'
import { Link, useLocation, useMatch, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
/**示例
 * [
          {
            name: '菜单管理',
            to: '/menu',
          },
          {
            name: '菜单排序',
            to: '/menu/sort',
          },
        ]
 *
 */
type Item = {
  name?: string;
  to?: string;
}
type Props = {
  className?: string | undefined;
  list: Item[];
  /**显示返回按钮 true */
  showBack?: boolean;
  /**显示面包xue  true*/
  showBreadcrumb?: boolean;
  /**显示首页 false*/
  showHome?: boolean;
  /**返回的url */
  backUrl?: string;
  /**返回事件,不传入默认返回上一个历史记录,backUrl为空执行改回调 */
  onBack?: (...args: any[]) => void
}
export default function BreadcrumbComp({ list = [], showBack = true, backUrl, showBreadcrumb = true, showHome = false, onBack = undefined, className }: Props) {
  const navigate = useNavigate()
  const location = useLocation();
  const { t } = useTranslation()
  const handleBack = () => {
    if (backUrl) {
      navigate({
        to: backUrl
      })
      return
    }
    if (onBack) {
      onBack?.()
    } else {
      if (window.history.state && window.history.state.idx > 0) {
        window.history.back()
      } else {
        navigate({
          to: '/'
        })
      }
    }
  }
  return (
    <div className={cn('flex gap-6 items-center', className)}>
      {showBack && <Button className='bg-layout h-8 w-8 rounded-md' variant={'outline'} size={'icon'} onClick={handleBack}>
        <ArrowLeft></ArrowLeft>
      </Button>}
      {showBreadcrumb && <Breadcrumb>
        <BreadcrumbList className='gap-1! items-center'>
          {showHome && <>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link className='hover:text-primary' to="/">
                  {t('common.homePage')}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
          </>}
          {list.map((item, index) => {
            return <div key={item.name} className='flex items-center'>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  {(location.pathname === item.to || index === list.length - 1) ?
                    <span className='hover:text-primary text-primary'>{item.name}</span>
                    :
                    <Link className='hover:text-primary text-text-regular' to={item.to}>{item.name}</Link>
                  }
                </BreadcrumbLink>
              </BreadcrumbItem>
              {index !== list.length - 1 && <BreadcrumbSeparator />}
            </div>
          })}
        </BreadcrumbList>
      </Breadcrumb>}
    </div>

  )
}
