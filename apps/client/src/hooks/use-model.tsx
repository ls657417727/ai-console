import {
  llmAssistantLlmListGet,
  llmGetAllLlmGet,
  type LLMModelInfo,
  type LLMServerWithModelsInfo,
  type SimpleResponseListLLMServerWithModelsInfo,
} from "@/servers";
import type { RequestResult } from "@/servers/request/request";
import { useQuery } from "@tanstack/react-query";

type UseModelType = "llm" | "assistant";

type ModelLeafOption = {
  value: string;
  label: string;
};

type ModelGroupOption = {
  value: string;
  label: string;
  children: ModelLeafOption[];
};

type ModelOptions = {
  llmOptions: ModelGroupOption[];
  embeddings: ModelGroupOption[];
  asrModel: ModelGroupOption[];
  ttsModel: ModelGroupOption[];
  rerank: ModelGroupOption[];
};

const getModelLabel = (model: LLMModelInfo): string =>
  model.modelName ?? '';

const normalizeModelTypes = (model: LLMModelInfo): string[] => {
  const raw =
    model.modelType ?? [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  return [];
};

const defaultModelOptions: ModelOptions = {
  llmOptions: [],
  embeddings: [],
  asrModel: [],
  ttsModel: [],
  rerank: [],
};

export function useModel(type: UseModelType = "llm") {
  const { data, isLoading, refetch } = useQuery<
    RequestResult<SimpleResponseListLLMServerWithModelsInfo>,
    Error,
    ModelOptions
  >({
    queryKey: [type === 'llm' ? "QueryModelsKey" : "QueryAssistantModelsKey", type],
    queryFn: () => type === 'llm' ? llmGetAllLlmGet() : llmAssistantLlmListGet(),
    select: (result) => {
      const llmOptions: ModelGroupOption[] = [];
      const embeddings: ModelGroupOption[] = [];
      const asrModel: ModelGroupOption[] = [];
      const ttsModel: ModelGroupOption[] = [];
      const rerank: ModelGroupOption[] = [];

      const servers = result.data ?? [];
      servers.forEach((server: LLMServerWithModelsInfo) => {
        const serverValue = String(server.id ?? "");
        const serverLabel = server.name ?? '';
        const serverEmbItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverLlmItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverAsrItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverTtsItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const rerankItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };

        server.models?.filter(item => item.status === 0).forEach((model) => {
          const normalizedModel = model
          const item: ModelLeafOption = {
            value: String(model.id ?? ""),
            label: getModelLabel(normalizedModel),
          };
          // if (!normalizedModel.online) return;

          const modelTypes = normalizeModelTypes(model);
          if (modelTypes.includes('asr')) {
            serverAsrItem.children.push(item);
          } else if (modelTypes.includes('tts')) {
            serverTtsItem.children.push(item);
          } else if (modelTypes.includes('embedding')) {
            serverEmbItem.children.push(item);
          } else if (modelTypes.includes('llm')) {
            serverLlmItem.children.push(item);
          } else {
            rerankItem.children.push(item);
          }
        });

        if (serverLlmItem.children.length) llmOptions.push(serverLlmItem);
        if (serverEmbItem.children.length) embeddings.push(serverEmbItem);
        if (serverAsrItem.children.length) asrModel.push(serverAsrItem);
        if (serverTtsItem.children.length) ttsModel.push(serverTtsItem);
        if (rerankItem.children.length) rerank.push(rerankItem);
      });

      return { llmOptions, embeddings, asrModel, ttsModel, rerank };
    },
  });

  const {
    llmOptions = [],
    embeddings = [],
    asrModel = [],
    ttsModel = [],
    rerank = []
  } = data ?? defaultModelOptions;
  return {
    llmOptions,
    embeddings,
    asrModel,
    ttsModel,
    isLoading,
    rerank,
    refetch
  }
}
