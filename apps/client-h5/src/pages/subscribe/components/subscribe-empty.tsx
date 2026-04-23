
import EmptyComp from '@/components/common/empty-comp'

type SubscribeEmptyProps = {
  title: string
  description: string
}

export default function SubscribeEmpty({
  title,
  description,
}: SubscribeEmptyProps) {
  return (
    <EmptyComp title={title} description={description}></EmptyComp>
  )
}
