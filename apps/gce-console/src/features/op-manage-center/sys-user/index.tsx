import User from './components/index'
import { PageTypeProvider } from './components/context'
export default function SysUser() {
  return <PageTypeProvider type='user'>
    <User></User>
  </PageTypeProvider>
}
