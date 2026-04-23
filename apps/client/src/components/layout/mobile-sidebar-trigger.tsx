import { SidebarTrigger } from '@gce/ui'

type MobileSidebarTriggerProps = {
  visible?: boolean
}

export function MobileSidebarTrigger({
  visible = true,
}: MobileSidebarTriggerProps) {
  if (!visible) return null

  return (
    <div className='md:hidden relative top-[-8px]'>
      <SidebarTrigger
        variant='outline'
        className='size-9 rounded-xl border-border/70 bg-background/92 shadow-sm backdrop-blur'
      />
    </div>
  )
}
