import { createFileRoute, } from '@tanstack/react-router'
import { lazyRouteComponent } from '@/lib/lazy-route-component'

const component = lazyRouteComponent(() =>
  import('@/features/agent-square').then((mod) => ({ default: mod.default } ))
)

export const Route = createFileRoute('/_authenticated/agent-square/')({
  component,
  staticData: {
    keepAlive:true
  },
})
