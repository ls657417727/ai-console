import SpaceRoleOpPage from '@/features/space/role/components/role-operate-page'
import { PageTypeProvider } from '@/features/space/role/components/context'
export default function SpaceRole() {
  return <PageTypeProvider type='systemSpaceRole'>
    <SpaceRoleOpPage></SpaceRoleOpPage>
  </PageTypeProvider>
}
