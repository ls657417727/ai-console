import { Label } from "@gce/ui";
import {
  configGetAssistantLlmGet,
  configGetWorkflowLlmGet,
  type AssistantLLMConfig,
  type WorkflowLLMConfig,
} from "@/servers";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Cascader from "@gce/ui/custom/cascader";
import { useModel } from "@/hooks/use-model";
import type { NodeParamWithValue, ValidateRegistrar } from "./types";

type ModelItemProps = {
  agent?: boolean;
  data: NodeParamWithValue<number | null>;
  onChange: (value: number | null) => void;
  onValidate: ValidateRegistrar;
};

export default function ModelItem({ agent = false, data, onChange, onValidate }: ModelItemProps) {
  const { t } = useTranslation('flow');

  const { llmOptions, isLoading } = useModel(agent ? 'assistant' : 'llm');
  const [modelId, setModelId] = useState<string | null>(null); // set initial state as null

  useEffect(() => {
    let cancelled = false;

    const applyFallback = () => {
      if (llmOptions && llmOptions.length > 0 && !data.value) {
        const id = String(llmOptions[0]?.children[0]?.value);
        setModelId(id);
        onChange(Number(id));
      } else if (data.value) {
        setModelId(String(data.value));
      }
    };

    const syncDefaultModel = async () => {
      if (data.value) {
        setModelId(String(data.value));
        return;
      }

      if (agent) {
        const { data: config, error } = await configGetAssistantLlmGet();
        if (cancelled) return;
        if (!error) {
          const assistantConfig = config as AssistantLLMConfig | undefined;
          const defaultModelId = assistantConfig?.llmList?.find(item => item.default)?.modelId;
          if (defaultModelId) {
            setModelId(String(defaultModelId));
            onChange(Number(defaultModelId));
            return;
          }
        }
        applyFallback();
        return;
      }

      const { data: config, error } = await configGetWorkflowLlmGet();
      if (cancelled) return;
      if (!error) {
        const workflowConfig = config as WorkflowLLMConfig | undefined;
        if (workflowConfig?.modelId !== undefined) {
          const id = String(workflowConfig.modelId);
          const exists = llmOptions.some((option) =>
            option.children?.some((child) => String(child.value) === id)
          );
          if (exists) {
            setModelId(id);
            onChange(Number(workflowConfig.modelId));
            return;
          }
        }
      }
      applyFallback();
    };

    if (llmOptions && llmOptions.length > 0) {
      syncDefaultModel();
    }

    return () => {
      cancelled = true;
    };
  }, [agent, data.value, llmOptions, onChange]);

  const defaultValue = useMemo<Array<{ value: string; label: string }>>(() => {
    if (!modelId || !llmOptions || llmOptions.length === 0) return [];

    let _defaultValue: Array<{ value: string; label: string }> = [];
    llmOptions.some(option => {
      const model = option.children.find(el => String(el.value) === modelId);
      if (model) {
        _defaultValue = [
          { value: String(option.value), label: option.label },
          { value: String(model.value), label: model.label }
        ];
        return true;
      }
      return false;
    });

    if (_defaultValue.length === 0) {
      onChange(null); // handle missing model gracefully
    }

    return _defaultValue;
  }, [modelId, llmOptions]);

  const [error, setError] = useState(false);

  useEffect(() => {
    onValidate(() => {
      if (!data.value) {
        setError(true)
        return data.label + ' ' + t('required')
      }
      setError(false)
      return false
    })

    return () => onValidate(() => false);
  }, [data.value])

  return (
    <div className='node-item mb-4'>
      <Label className="flex items-center atai-label mb-2">
        {data.required && <span className="text-red-500">*</span>}
        {data.label}
      </Label>
      <Cascader
        error={error}
        placeholder={data.placeholder}
        defaultValue={defaultValue}
        options={llmOptions}
        onChange={(vals, selectedOptions) => {
          const selectedValue = selectedOptions[selectedOptions.length - 1]?.value ?? vals[vals.length - 1]
          if (selectedValue === undefined) {
            onChange(null)
            return
          }
          onChange(Number(selectedValue))
        }}
      />
    </div>
  );
}
