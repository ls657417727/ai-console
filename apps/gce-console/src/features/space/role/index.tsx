import SpaceRoleComp from './components/index'
import { PageTypeProvider } from './components/context'
export default function SpaceRole() {
  const spaceId = JSON.parse(localStorage.getItem('active_space_id') || 'null'); //获取空间id
  return <PageTypeProvider type='spaceRole' spaceId={spaceId}>
    <SpaceRoleComp></SpaceRoleComp>
  </PageTypeProvider>
}
