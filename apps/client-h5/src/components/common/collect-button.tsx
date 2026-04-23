import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import SvgIcon from "./svg-icon";

type CollectButtonProps = {
  collected?: boolean;
  disabled?: boolean;
  showLabel?: boolean;
  idleLabel?: string;
  collectedLabel?: string;
  ariaLabel?: string;
  className?: string;
  iconClassName?: string;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
};

export default function CollectButton({
  collected = false,
  disabled = false,
  showLabel = true,
  idleLabel = "收藏",
  collectedLabel = "已收藏",
  ariaLabel = "collect-conversation",
  className,
  iconClassName,
  onClick,
  type = "button",
}: CollectButtonProps) {
  const label = collected ? collectedLabel : idleLabel;

  return (
    <button
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded-full text-base text-foreground transition hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      {/* <Star
        className={cn(
          "size-5 ",
          collected && "fill-current text-warning",
          iconClassName,
        )}
      /> */}
      {collected ?
        <SvgIcon name="collected"
          className={cn(
            "size-5 text-warning",
            iconClassName,
          )}
        />
        :
        <SvgIcon name="collect"
          className={cn(
            "size-5 ",
            iconClassName,
          )}
        />
      }

      {showLabel ? label : null}
    </button>
  );
}
