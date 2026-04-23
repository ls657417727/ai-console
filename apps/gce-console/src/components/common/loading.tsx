import { cn } from "@/lib/utils";
import { Spinner } from "@gce/ui";
import { CircleNotchIcon } from "@phosphor-icons/react";

export default function Loading({ loading, className }: { loading?: boolean; className?: string }) {
  if (!loading) return null;

  return (
    <div
      className={cn(
        "absolute inset-0 z-[50] flex items-center justify-center",
        className
      )}
    >
      <Spinner ></Spinner>
    </div>
  );
}

