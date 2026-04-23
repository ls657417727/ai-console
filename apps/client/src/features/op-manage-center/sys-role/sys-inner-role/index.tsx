import SystemInnerRole from '../components/index'
import { PageTypeProvider } from '../components/context'
export default function index() {
  return <PageTypeProvider type='system'>
    <SystemInnerRole></SystemInnerRole>
  </PageTypeProvider>
}
