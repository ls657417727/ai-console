import SpaceRoleComp from '@/features/space/role/components'
import { PageTypeProvider } from '@/features/space/role/components/context'
export default function InnerSpaceRole() {
  return <PageTypeProvider type='systemSpaceRole'>
    <SpaceRoleComp></SpaceRoleComp>
  </PageTypeProvider>
}
