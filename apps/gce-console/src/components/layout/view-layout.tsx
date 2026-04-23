import { ScrollArea } from '@gce/ui'

type Props = {
  header?: React.ReactNode;
  scrollable?: boolean;
  children: React.ReactNode;
}

export function ViewLayout({ header, scrollable = true, children }: Props) {
  const content = scrollable
    ? <div className="mx-auto w-full max-w-[1400px]">{children}</div>
    : <div className="mx-auto flex h-full w-full max-w-[1400px] flex-col">{children}</div>

  return (
    <div className="flex flex-1 min-h-0 flex-col overflow-hidden px-4 py-3 box-border" data-layout="fixed">
      {header ? (
        <div className="shrink-0">
          <div className="mx-auto w-full">{header}</div>
        </div>
      ) : null}
      {scrollable ? (
        <ScrollArea type='always' className="min-h-0 flex-1 box-border pl-1 pr-4">
          {content}
        </ScrollArea>
      ) : (
        <div className="min-h-0 flex-1 overflow-hidden box-border pl-1 pr-4">
          {content}
        </div>
      )}
    </div>
  )
}
