import { useAuth } from '@/context/auth-provider'
import SelectSpacePlaceholder from '@/components/common/select-space-placeholder'
import DistillationTaskList from './components/distillation-task-list'

const ModelDistillationPage = () => {
  const { activeSpace } = useAuth()
  const spaceId = activeSpace?.id ?? ''

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>
  }

  return <DistillationTaskList spaceId={spaceId}></DistillationTaskList>
}

export default ModelDistillationPage
