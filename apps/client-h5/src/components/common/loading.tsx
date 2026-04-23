import { cn } from "@/lib/utils";
import { Spinner } from "../ui/spinner";

export function LoadingView() {
  return <div className="relative flex items-center justify-center">
        <div className="absolute h-12 w-12 animate-pulse rounded-full bg-primary/20 blur-xl" />
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
        <div className="absolute h-6 w-6 animate-[spin_2s_linear_infinite_reverse] rounded-full border-2 border-dotted border-primary/40 border-b-transparent" />
        <div className="absolute h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
      </div>
}

export default function Loading({
  loading,
  className = ''
}: {
  loading?: boolean;
  className?: string;
}) {
  if (!loading) return null;

  return (
     <Spinner className={className}></Spinner>
    // <div
    //   className={cn(
    //     "absolute inset-0 z-50 flex items-center justify-center bg-background/20 backdrop-blur-[1px]",
    //     className
    //   )}
    // >
    //   <div className="relative flex items-center justify-center">
    //     <div className="absolute h-12 w-12 animate-pulse rounded-full bg-primary/20 blur-xl" />
    //     <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
    //     <div className="absolute h-6 w-6 animate-[spin_2s_linear_infinite_reverse] rounded-full border-2 border-dotted border-primary/40 border-b-transparent" />
    //     <div className="absolute h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
    //   </div>
    // </div>
  );
}
