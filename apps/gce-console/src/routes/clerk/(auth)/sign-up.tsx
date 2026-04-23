import { createFileRoute } from '@tanstack/react-router'
import { SignUp } from '@clerk/clerk-react'
import { Skeleton } from '@gce/ui'

export const Route = createFileRoute('/clerk/(auth)/sign-up')({
  component: () => (
    <SignUp fallback={<Skeleton className='h-[30rem] w-[25rem]' />} />
  ),
})
