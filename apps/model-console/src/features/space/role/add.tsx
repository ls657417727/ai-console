import SpaceRoleOpPage from './components/role-operate-page'
import { PageTypeProvider } from './components/context'
import { useAuth } from '@/context/auth-provider'
export default function SpaceRole() {
  // const spaceId = JSON.parse(localStorage.getItem('active_space_id') || 'null'); //获取空间id
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''
  return <PageTypeProvider type='spaceRole' spaceId={spaceId}>
    <SpaceRoleOpPage></SpaceRoleOpPage>
  </PageTypeProvider>
}
