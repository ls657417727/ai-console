import Card from "@/components/common/card";
import { cn } from "@/lib/utils";
import Loading from "../common/loading";
type Props = {
  //表格页面title
  title?: string | React.ReactNode;
  //表格页面描述
  description?: string;
  /**加载动画 */
  loading?: boolean;
  /**表格搜索组件 */
  tableSearchRender?: React.ReactNode
  /**表格操作按钮组件UI,最外层用 <></>包裹 */
  tableOperateBtnsRender?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}
export function TableLayout({ className, loading, tableSearchRender, tableOperateBtnsRender, children, title, description }: Props) {
  return <div className={cn('px-4 py-3 relative w-full flex-1 min-h-500px max-h-[calc(100vh-84px)] [.card-page]:max-h-[calc(100vh-60px)] flex flex-col gap-4 overflow-hidden box-border', className)}>
    {title && <div>
      <div className="text-[20px]">{title}</div>
      {description && <div className="text-sm text-text-regular truncate">{description}</div>}
    </div>
    }
    {tableSearchRender && tableSearchRender}
    <Card title={tableOperateBtnsRender ? true : null} className="flex-1 flex flex-col overflow-hidden shadow-none! border-none! gap-4 rounded-none"
      contentClass="relative flex-1 flex flex-col overflow-hidden p-0"
      headerClass="p-0 border-none! shadow-none!"
      extraRender={<span className="flex items-center gap-2 font-normal">
        {tableOperateBtnsRender && tableOperateBtnsRender}
      </span>}>
      <Loading loading={loading}></Loading>
      <div className="flex flex-col flex-1 overflow-hidden">
        {children}
      </div>
    </Card>
  </div>
}
