import { Search } from "lucide-react";
import { useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  MOBILE_HEADER_VISIBILITY_EVENT,
  type MobileHeaderVisibilityDetail,
} from "@/layout/mobile-header-events";

type SearchOverlayProps = {
  cancelText: string;
  open: boolean;
  onChange: (value: string) => void;
  onClose: () => void;
  onSubmit: () => void;
  placeholder: string;
  value: string;
};

export function SearchOverlay({
  cancelText,
  open,
  onChange,
  onClose,
  onSubmit,
  placeholder,
  value,
}: SearchOverlayProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);

    return () => {
      window.clearTimeout(timer);
    };
  }, [open]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent<MobileHeaderVisibilityDetail>(
        MOBILE_HEADER_VISIBILITY_EVENT,
        {
          detail: {
            hidden: open,
          },
        }
      )
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent<MobileHeaderVisibilityDetail>(
          MOBILE_HEADER_VISIBILITY_EVENT,
          {
            detail: {
              hidden: false,
            },
          }
        )
      );
    };
  }, [open]);

  return (
    <div
      className={cn(
        "fixed inset-x-0 top-0 z-40 bg-transparent px-4 pt-[calc(env(safe-area-inset-top)+0.7rem)] pb-3",
        open
          ? "translate-y-0"
          : "pointer-events-none hidden"
      )}
    >
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Input
            className="rounded-2 h-9 border-[0.5px] border-[#E1E3EF] !bg-white text-[15px] text-[#20242d] shadow-[0px_2px_16px_rgba(96,119,170,0.16)] placeholder:text-[#8a92a0] focus-visible:ring-0"
            enterKeyHint="search"
            onChange={(event) => {
              onChange(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onSubmit();
              }
            }}
            placeholder={placeholder}
            ref={inputRef}
            value={value}
          />
          <button
            aria-label={placeholder}
            className="absolute top-1/2 right-3 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[#20242d] transition active:scale-95"
            onClick={onSubmit}
            type="button"
          >
            <Search className="h-5 w-5" strokeWidth={2.2} />
          </button>
        </div>

        <button
          className="shrink-0 text-sm font-medium text-[#22262B]"
          onClick={onClose}
          type="button"
        >
          {cancelText}
        </button>
      </div>
    </div>
  );
}
