import * as React from "react";

import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea"> & {
    showCount?: boolean;
  }
>(({ className, showCount = false, ...props }, ref) => {
  const initialLength = React.useMemo(() => {
    const baseValue = props.value ?? props.defaultValue ?? "";
    return String(baseValue).length;
  }, [props.defaultValue, props.value]);
  const [inputLength, setInputLength] = React.useState(initialLength);

  React.useEffect(() => {
    if (props.value === undefined) return;
    setInputLength(String(props.value ?? "").length);
  }, [props.value]);

  const handleChange: React.ChangeEventHandler<HTMLTextAreaElement> = (event) => {
    setInputLength(event.target.value.length);
    props.onChange?.(event);
  };

  const countText = typeof props.maxLength === "number" ? `${inputLength}/${props.maxLength}` : `${inputLength}`;

  if (!showCount) {
    return (
      <textarea
        className={cn(
          "hover:border-primary border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 rounded-sm border bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:ring-2 aria-invalid:ring-2 md:text-sm flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }

  return (
    <div className="w-full group relative" data-show-count={showCount || undefined}>
      <textarea
        className={cn(
          "hover:border-primary border-input dark:bg-input/30 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:aria-invalid:border-destructive/50 disabled:bg-input/50 dark:disabled:bg-input/80 rounded-sm border bg-transparent px-2.5 py-2 text-base transition-colors focus-visible:ring-2 aria-invalid:ring-2 md:text-sm flex field-sizing-content min-h-16 w-full outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50",
          showCount ? "pb-6" : "",
          className
        )}
        ref={ref}
        {...props}
        onChange={handleChange}
      />
      {showCount && (
        <span className="pointer-events-none absolute bottom-2 right-2 select-none text-xs leading-none text-muted-foreground tabular-nums">
          {countText}
        </span>
      )}
    </div>
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
