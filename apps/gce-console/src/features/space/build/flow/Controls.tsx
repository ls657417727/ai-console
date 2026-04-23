import { FileIcon, Maximize, ZoomIn, ZoomOut } from "lucide-react";
import { forwardRef } from "react";

import { Button } from "@gce/ui";
import { cn } from "@/lib/utils";
import {
  Panel,
  type PanelProps,
  useReactFlow,
} from "@xyflow/react";

export const Controls = forwardRef<
  HTMLDivElement,
  Omit<PanelProps, "children"> & { onCreateNote: () => void }
>(({ className, onCreateNote, ...props }, ref) => {
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  return (
    <Panel
      ref={ref}
      className={cn(
        "left-52 selelct-none flex gap-1 rounded-sm border border-border bg-background-main-content p-1 text-foreground shadow-sm",
        className,
      )}
      {...props}
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={() => zoomIn({ duration: 300 })}
      >
        <ZoomIn className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => zoomOut({ duration: 300 })}
      >
        <ZoomOut className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => fitView({ duration: 300 })}
      >
        <Maximize className="size-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onCreateNote}
      >
        <span>+</span>
        <FileIcon className="size-5 ml-0.5" />
      </Button>
    </Panel>
  );
});

Controls.displayName = "Controls";
