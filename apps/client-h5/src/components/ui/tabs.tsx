import * as React from "react";

import { cn } from "@/lib/utils";

type TabsContextValue = {
  baseId: string;
  onValueChange?: (value: string) => void;
  value?: string;
};

const TabsContext = React.createContext<TabsContextValue | null>(null);

function useTabsContext(componentName: string): TabsContextValue {
  const context = React.useContext(TabsContext);

  if (!context) {
    throw new Error(`${componentName} must be used within <Tabs>.`);
  }

  return context;
}

type TabsProps = React.ComponentPropsWithoutRef<"div"> & {
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  value?: string;
};

const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(
  ({ children, defaultValue, onValueChange, value, ...props }, ref) => {
    const baseId = React.useId();
    const [internalValue, setInternalValue] = React.useState(defaultValue);
    const currentValue = value ?? internalValue;

    const handleValueChange = (nextValue: string) => {
      if (value === undefined) {
        setInternalValue(nextValue);
      }

      onValueChange?.(nextValue);
    };

    return (
      <TabsContext.Provider
        value={{
          baseId,
          onValueChange: handleValueChange,
          value: currentValue,
        }}
      >
        <div ref={ref} {...props}>
          {children}
        </div>
      </TabsContext.Provider>
    );
  },
);
Tabs.displayName = "Tabs";

const TabsList = React.forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<"div">
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground",
      className,
    )}
    role="tablist"
    {...props}
  />
));
TabsList.displayName = "TabsList";

type TabsTriggerProps = React.ComponentPropsWithoutRef<"button"> & {
  value: string;
};

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, onClick, value, ...props }, ref) => {
    const context = useTabsContext("TabsTrigger");
    const isActive = context.value === value;

    return (
      <button
        aria-controls={`${context.baseId}-content-${value}`}
        aria-selected={isActive}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        data-state={isActive ? "active" : "inactive"}
        id={`${context.baseId}-trigger-${value}`}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) {
            context.onValueChange?.(value);
          }
        }}
        ref={ref}
        role="tab"
        type="button"
        {...props}
      />
    );
  },
);
TabsTrigger.displayName = "TabsTrigger";

type TabsContentProps = React.ComponentPropsWithoutRef<"div"> & {
  forceMount?: boolean;
  value: string;
};

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, forceMount, value, ...props }, ref) => {
    const context = useTabsContext("TabsContent");
    const isActive = context.value === value;

    if (!forceMount && !isActive) {
      return null;
    }

    return (
      <div
        aria-labelledby={`${context.baseId}-trigger-${value}`}
        className={cn(
          "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          className,
        )}
        data-state={isActive ? "active" : "inactive"}
        hidden={!isActive}
        id={`${context.baseId}-content-${value}`}
        ref={ref}
        role="tabpanel"
        tabIndex={0}
        {...props}
      />
    );
  },
);
TabsContent.displayName = "TabsContent";

export { Tabs, TabsContent, TabsList, TabsTrigger };
