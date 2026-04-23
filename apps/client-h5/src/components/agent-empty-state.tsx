import emptyIcon from "@/assets/imgs/agentSquare/empty.svg"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@/components/ui/empty"

type AgentEmptyStateProps = {
  description: string
}

export function AgentEmptyState({ description }: AgentEmptyStateProps) {
  return (
    <Empty className="">
      <EmptyHeader className="max-w-none gap-4">
        <EmptyMedia className="mb-0">
          <img
            alt=""
            aria-hidden="true"
            className="h-auto w-[250px] max-w-full"
            src={emptyIcon}
          />
        </EmptyMedia>
        <div className="space-y-1">
          <EmptyDescription className="text-[14px] leading-6 text-[#8a92a0]">
            {description}
          </EmptyDescription>
        </div>
      </EmptyHeader>
    </Empty>
  )
}
