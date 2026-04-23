import {
  type ChangeEvent,
  type ClipboardEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { Square } from "lucide-react";
import { cn, isAppleMobileDevice } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  HomeAssistantModel,
  HomeAttachmentDraft,
} from "@/pages/home/types";
import InputAttachmentList from "./input-attachment-list";
import InputAttachmentUpload from "./input-attachment-upload";
import InputVoiceButton from "./input-voice--button";
import SvgIcon from "../common/svg-icon";

type InputContainerProps = {
  disabled?: boolean;
  models: HomeAssistantModel[];
  interactionConfig?: string[];
  selectedModelId: number | null;
  inputValue: string;
  attachmentDrafts: HomeAttachmentDraft[];
  searchEnabled: boolean;
  knowledgeEnabled: boolean;
  deepThinkingEnabled: boolean;
  sending: boolean;
  stopDisabled?: boolean;
  showStop?: boolean;
  uploadingAttachments: boolean;
  canSend: boolean;
  placeholder?: string;
  highlightKey?: number;
  setInputValue: (value: string) => void;
  setSelectedModelId: (value: number | null) => void;
  setSearchEnabled: (value: boolean) => void;
  setKnowledgeEnabled: (value: boolean) => void;
  setDeepThinkingEnabled: (value: boolean) => void;
  addAttachmentFiles: (files: File[] | FileList) => void;
  removeAttachmentDraft: (draftId: string) => void;
  retryAttachmentDraft: (draftId: string) => void;
  clearAttachmentDrafts: () => void;
  sendMessage: () => void;
  stopGenerating: () => void;
};

const actionButtonClassName = (active: boolean) =>
  cn(
    "inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-3 py-2 text-sm transition disabled:opacity-60",
    active
      ? "border-[#C7D0FF] bg-[#EEF1FF] text-[#4F5FFF]"
      : "border-border bg-background text-foreground",
  );

export default function InputContainer({
  models,
  selectedModelId,
  inputValue,
  attachmentDrafts,
  disabled = false,
  searchEnabled,
  deepThinkingEnabled,
  sending,
  uploadingAttachments,
  canSend,
  placeholder,
  highlightKey = 0,
  interactionConfig = [
    'model',
    'deepThinking',
    'webSearch',
    'fileUpload',
    'multiTurn',
    'voiceInput',
  ],
  stopDisabled = false,
  showStop = true,

  setInputValue,
  setSelectedModelId,
  setSearchEnabled,
  setDeepThinkingEnabled,
  addAttachmentFiles,
  removeAttachmentDraft,
  retryAttachmentDraft,
  sendMessage,
  stopGenerating,
}: InputContainerProps) {
  const [isVoiceTranscribing, setIsVoiceTranscribing] = useState(false);
  const [highlightActive, setHighlightActive] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const useAppleInputFontFix = isAppleMobileDevice();
  const hasInputText = Boolean(inputValue.trim());
  const showStopAction = sending && showStop;
  const showUtilityActions = !sending && !hasInputText;
  const showSendAction =
    sending || hasInputText || attachmentDrafts.length > 0;
  const isShowTopButtons = ['deepThinking', 'webSearch', 'model'].some((item) => {
    return interactionConfig.includes(item)
  })
  useEffect(() => {
    if (!highlightKey || disabled) {
      setHighlightActive(false);
      return;
    }

    setHighlightActive(true);
    const timer = window.setTimeout(() => {
      setHighlightActive(false);
    }, 2500);

    return () => window.clearTimeout(timer);
  }, [disabled, highlightKey]);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";

    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = Number.parseFloat(computedStyle.lineHeight) || 20;
    const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
    const paddingBottom = Number.parseFloat(computedStyle.paddingBottom) || 0;
    const maxHeight = lineHeight * 3 + paddingTop + paddingBottom;
    const nextHeight = Math.min(textarea.scrollHeight, maxHeight);

    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY = textarea.scrollHeight > maxHeight ? "auto" : "hidden";
  }, [inputValue]);

  return (
    <div className="flex flex-col gap-4 mb-4">


      <InputAttachmentList
        addAttachmentFiles={addAttachmentFiles}
        attachmentDrafts={attachmentDrafts}
        disabled={sending || disabled}
        removeAttachmentDraft={removeAttachmentDraft}
        retryAttachmentDraft={retryAttachmentDraft}
      />
      {isShowTopButtons && <div className="no-scrollbar max-w-full overflow-x-auto">
        <div className="flex items-center gap-2">

          {interactionConfig.includes('model') && <div className="">
            <Select
              onValueChange={(value) => {
                const nextValue = Number(value);
                setSelectedModelId(Number.isFinite(nextValue) ? nextValue : null);
              }}
              value={selectedModelId ? String(selectedModelId) : ""}
            >
              <SelectTrigger className="rounded-lg max-w-[200px] h-[38px]! border border-border bg-background px-3 text-sm text-foreground shadow-none focus-visible:ring-0">
                {/* deepThinkingEnabled */true && <SvgIcon name="workspace-model" className="size-5" />}    <SelectValue placeholder="选择模型" />
              </SelectTrigger>
              <SelectContent
                align="start"
                avoidCollisions={false}
                position="popper"
                side="top"
                sideOffset={6}
              >
                {models.map((model) => (
                  <SelectItem key={model.modelId} value={String(model.modelId)}>
                    {model.modelName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>}
          {interactionConfig.includes('deepThinking') && <button
            className={actionButtonClassName(deepThinkingEnabled)}
            disabled={sending || disabled}
            onClick={() => setDeepThinkingEnabled(!deepThinkingEnabled)}
            type="button"
          >
            {/* <BrainCircuit className="size-4" /> */}
            <SvgIcon name="deep-seek" size={20} />
            深度思考
          </button>}

          {interactionConfig.includes('webSearch') && <button
            className={actionButtonClassName(searchEnabled)}
            disabled={sending || disabled}
            onClick={() => setSearchEnabled(!searchEnabled)}
            type="button"
          >
            <SvgIcon name="global" size={20} />
            联网
          </button>}

        </div>
      </div>}

      {(uploadingAttachments || !selectedModelId) && <div className="mt-3 flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {uploadingAttachments
            ? "附件上传中，请稍候发送"
            : !selectedModelId
              ? "请先选择模型"
              : ""}
        </div>
      </div>}


      <div
        className={cn(
          "flex gap-3 rounded-xl items-end transition-all border border-transparent px-4 py-2 shadow-[0_2px_16px_0_rgba(96,119,170,0.16)] focus-within:border-[#696AF7] focus-within:shadow-[0_2px_12px_0_rgba(27,77,187,0.16)]",
          highlightActive && "border-[#696AF7] shadow-[0_2px_12px_0_rgba(27,77,187,0.16)]",
        )}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          className={cn(
            "no-scrollbar min-h-6 flex-1 resize-none border-0 bg-transparent py-1.5 outline-none ring-0 focus:border-0 focus:outline-none focus:ring-0 focus-visible:ring-0",
            useAppleInputFontFix ? "text-base leading-6 md:text-sm md:leading-5" : "text-sm leading-5",
          )}
          onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
            setInputValue(event.target.value);
          }}
          disabled={disabled}
          onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (event.key !== "Enter") return;
            if (event.nativeEvent.isComposing) return;

            const shouldSend = event.ctrlKey || event.metaKey;
            if (!shouldSend) {
              return;
            }

            event.preventDefault();
            if (canSend) {
              sendMessage();
            }
          }}
          onPaste={(event: ClipboardEvent<HTMLTextAreaElement>) => {
            const files = Array.from(event.clipboardData.files || []);
            if (files.length) {
              interactionConfig.includes('fileUpload') && addAttachmentFiles(files);
            }
          }}
          placeholder={placeholder || "请输入您的问题"}
          value={inputValue}
        />
        <div className="flex items-center gap-2">
          {showUtilityActions ? (
            <>
              {interactionConfig.includes('voiceInput') && <InputVoiceButton
                disabled={sending || disabled}
                onTranscript={(text) => {
                  const base = inputValue.trim();
                  setInputValue(base ? `${base}\n${text}` : text);
                }}
                onTranscribingChange={setIsVoiceTranscribing}
              />}
              {!attachmentDrafts.length ?
                interactionConfig.includes('fileUpload') && <InputAttachmentUpload
                  addAttachmentFiles={addAttachmentFiles}
                  disabled={sending || disabled}
                />
                : null}
            </>
          ) : null}
          {showSendAction ? (
            <button
              className="inline-flex size-8 items-center justify-center rounded-full bg-gradient-to-r from-[#5C6CFF] to-[#657AFF] text-white shadow-[0_10px_20px_rgba(92,108,255,0.28)] transition disabled:cursor-not-allowed disabled:opacity-50"
              disabled={
                showStopAction
                  ? stopDisabled
                  : sending ||
                    disabled ||
                    !canSend ||
                    !selectedModelId ||
                    isVoiceTranscribing
              }
              onClick={() => {
                if (showStopAction) {
                  stopGenerating();
                  return;
                }
                sendMessage();
              }}
              type="button"
            >
              {showStopAction ? (
                <Square className="size-3 fill-current" />
              ) : (
                <SvgIcon name='send' size={32} className='!size-8' />
              )}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
