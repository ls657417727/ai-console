import { cn, isNotEmpty } from "@/lib/utils"
import {
  Card as CardShadui,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gce/ui"
type Props = {
  children?: React.ReactNode,
  title?: React.ReactNode,
  extraRender?: React.ReactNode,
  /**header css类名 */
  headerClass?: string,
  /**内容 css类名 */
  contentClass?: string,
  /**card css类名 */
  className?: string
  /**titleClass */
  titleClass?: string
}
export default function Card({ children, title, className, contentClass, headerClass, titleClass,extraRender }: Props) {
  return <CardShadui className={cn("shadow-card", className)}>

    {
      title && <CardHeader className={cn("", headerClass)}>
        <CardTitle className="flex items-center">
          <span className={cn('',titleClass)}>{title}</span>
          {extraRender && extraRender }
        </CardTitle>
      </CardHeader>
    }
    <CardContent className={cn("p-4", contentClass)}>
      {children}
    </CardContent>
  </CardShadui>
}
