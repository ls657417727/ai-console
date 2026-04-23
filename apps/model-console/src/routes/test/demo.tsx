import SystemUserDrillingTree from '@/features/space/member/components/drilling-tree/system-user-drilling-tree'
import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

export const Route = createFileRoute('/test/demo')({
  component: RouteComponent,
})

function RouteComponent() {
  const [select, setSelect] = useState<string[]>(['admin'])

  return <div className='w-[700px]'>
    <SystemUserDrillingTree selectedData={select} disabledData={['admin']} height={700} onChange={(val) => { setSelect(val) }}></SystemUserDrillingTree>
  </div>
}
