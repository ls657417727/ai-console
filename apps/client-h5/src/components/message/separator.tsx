import { cn } from "@/lib/utils";

export default function Separator({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center py-3 text-xs text-muted-foreground", className)}>
      <span className="px-3 py-1 rounded-full bg-muted/60">{text}</span>
    </div>
  );
}
