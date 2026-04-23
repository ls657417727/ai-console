import SystemRoleComp from './components/index'
import { PageTypeProvider } from './components/context'
export default function SystemRole() {
  return <PageTypeProvider type='role'>
    <SystemRoleComp></SystemRoleComp>
  </PageTypeProvider>
}
