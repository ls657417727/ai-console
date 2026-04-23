import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@gce/ui";

export interface GEmptyProps {
  title?: string;
  description?: string;
  icon?: {
    icon: React.ComponentType
  };
  className?: string;
}
export function GEmpty({ title, description, icon, className = '' }: GEmptyProps) {
  return (
    <Empty className={className}>
      <EmptyHeader>
        {icon && (
          <icon.icon />
        )}
        <EmptyTitle className="text-sm text-gray-400">{title}</EmptyTitle>
        {description && <EmptyDescription>{description}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}
