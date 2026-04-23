import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";

type AssistantShareDrawerProps = {
  open: boolean;
  shareLink: string;
  assistantName?: string;
  onCopy: () => void;
  onOpenChange: (open: boolean) => void;
};

export default function AssistantShareDrawer({
  open,
  shareLink,
  assistantName,
  onCopy,
  onOpenChange,
}: AssistantShareDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="rounded-t-3xl px-4 pb-6">
        <DrawerHeader className="px-0 text-left">
          <DrawerTitle className="text-center text-base font-semibold">
            分享
          </DrawerTitle>
        </DrawerHeader>

        <div className="space-y-3">
          <div className="rounded-2xl border border-[#E8ECF3] bg-[#F8FAFF] px-4 py-3">
            <div className="text-sm leading-6 text-text-primary">
              我体验了【{assistantName || "这个智能体"}】很赞，你也试试吧！
            </div>
            <div className="text-sm font-medium">分享链接</div>
            <div className="mt-2 break-all text-sm leading-6 text-text-regular">
              {shareLink}
            </div>
          </div>
        </div>

        <Button
          className="mt-6 h-12 w-full rounded-[60px] text-base font-semibold"
          onClick={onCopy}
          type="button"
        >
          复制链接
        </Button>
      </DrawerContent>
    </Drawer>
  );
}
