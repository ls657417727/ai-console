import createChatImage from "@/assets/imgs/agent/create-chat.png";
import { cn } from "@/lib/utils";

type CreateChatButtonProps = {
  className?: string;
  /**设置名称，默认为创建新对话 */
  content?: string;
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
};

export default function CreateChatButton({
  className,
  disabled = false,
  onClick,
  type = "button",
  content = '',
}: CreateChatButtonProps) {
  return (
    <button
      aria-label="create-chat"
      className={cn(
        "inline-flex active:scale-95 items-center gap-2 rounded-[60px] border-white border px-4 py-2 bg-[#EDF1FF] shadow-[0_4px_16px_0_rgba(19,70,182,0.12)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60",
        className,
      )}
      disabled={disabled}
      onClick={onClick}
      type={type}
    >
      <img
        alt="create-chat"
        className="block size-8"
        src={createChatImage}
      />
      <span className="text-primary font-[600] text-base">{content || '创建新对话'}</span>
    </button>
  );
}
