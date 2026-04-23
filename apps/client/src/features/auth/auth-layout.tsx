type AuthLayoutProps = {
  children: React.ReactNode
}
import bgPng2 from '@/assets/imgs/login_2.png'
import bgPng1 from '@/assets/imgs/login_1.png'
import logo from '@/assets/imgs/logo.png'
import { cn } from '@gce/ui'
export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div style={{
      background: `url(${bgPng2})`,
    }} className={cn(
      "bg-cover! h-full flex flex-col overflow-hidden relative",

    )}>
      <div className='absolute mt-5 ml-4 md:mt-8'>
        <img src={logo} className='h-12' alt='' />
      </div>
      <div className='mt-2 flex flex-1 items-center justify-center px-4 pb-6 md:mt-8 md:gap-[160px] md:px-0 md:pb-0'>
        <div className='hidden h-[591px] min-w-[390px] md:block'>
          <img src={bgPng1} className='w-full h-full object-cover' alt="" />
        </div>
        <div className='flex w-full max-w-[440px] flex-col justify-center space-y-2 py-4 sm:py-6 md:w-[480px] md:max-w-none md:py-8 md:p-8'>
          {children}
        </div>
      </div>

    </div>
  )
}
