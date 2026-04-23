import { useState } from "react";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { StandardMessage } from "../chat/types";
import {
  dispatchWorkflowOutputMessageEvent,
  parseWorkflowMessagePayload,
} from "./workflow-message-utils";

type WorkflowMessageChooseProps = {
  message: StandardMessage;
  type: "choose" | "input";
};

export default function WorkflowMessageChoose({
  message,
  type,
}: WorkflowMessageChooseProps) {
  const payload = parseWorkflowMessagePayload(message);
  const [selectedValue, setSelectedValue] = useState<string | number | "">(
    (payload?.hisValue as string | number | undefined) ?? "",
  );
  const [inputValue, setInputValue] = useState(
    typeof payload?.input_msg === "string" ? payload.input_msg : "",
  );
  const [inputSubmitted, setInputSubmitted] = useState(Boolean(selectedValue));
  const options = Array.isArray(payload?.options) ? payload.options : [];

  if (!payload?.key || !payload?.node_id) return null;

  if (type === "input") {
    return (
      <div className="mt-3 rounded-lg border border-border bg-background p-2">
        <Textarea
          className="min-h-[84px] border-0 bg-transparent px-0 py-0 shadow-none focus-visible:ring-0"
          disabled={inputSubmitted}
          onChange={(event) => {
            setInputValue(event.target.value);
          }}
          value={inputValue}
        />
        <div className="mt-2 flex justify-end">
          <Button
            className="h-8 rounded-md"
            disabled={inputSubmitted || !inputValue.trim()}
            onClick={() => {
              if (inputSubmitted || !inputValue.trim()) return;
              dispatchWorkflowOutputMessageEvent({
                payload,
                message,
                value: inputValue,
              });
              setInputSubmitted(true);
            }}
            type="button"
          >
            {inputSubmitted ? "已提交" : "确定"}
          </Button>
        </div>
      </div>
    );
  }

  if (!options.length) return null;

  return (
    <div className="mt-3 space-y-2">
      {options.map((option) => {
        const optionValue = (option.id ?? option.label) as string | number;
        const checked = selectedValue === optionValue;

        return (
          <button
            className="flex w-full items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-left text-sm text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-70"
            disabled={Boolean(selectedValue)}
            key={String(optionValue)}
            onClick={() => {
              if (selectedValue) return;
              dispatchWorkflowOutputMessageEvent({
                payload,
                message,
                value: optionValue,
              });
              setSelectedValue(optionValue);
            }}
            type="button"
          >
            <span className="break-all">
              {option.label ?? String(optionValue)}
            </span>
            {checked ? (
              <CheckCircle className="min-w-4 text-primary" size={18} />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
