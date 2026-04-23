import SpaceRoleComp from './components/index'
import { PageTypeProvider } from './components/context'
import { useAuth } from '@/context/auth-provider';
export default function SpaceRole() {
  // const spaceId = localStorage.getItem('active_space_id') || undefined; //获取空间id
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id
  return <PageTypeProvider type='spaceRole' spaceId={spaceId}>
    <SpaceRoleComp></SpaceRoleComp>
  </PageTypeProvider>
}
