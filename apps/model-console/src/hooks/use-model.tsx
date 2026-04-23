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
  model.modelName?.trim() || String(model.id ?? '');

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
      const serverNameCount = servers.reduce<Map<string, number>>((acc, server) => {
        const name = server.name?.trim() ?? "";
        if (!name) return acc;
        acc.set(name, (acc.get(name) ?? 0) + 1);
        return acc;
      }, new Map<string, number>());

      servers.forEach((server: LLMServerWithModelsInfo, serverIndex) => {
        const serverValue = String(server.id ?? "");
        const rawServerLabel = server.name?.trim() || "";
        const serverIdentity = server.id !== undefined ? String(server.id) : String(serverIndex + 1);
        const hasDuplicateServerName = rawServerLabel !== "" && (serverNameCount.get(rawServerLabel) ?? 0) > 1;
        const serverLabel = hasDuplicateServerName
          ? `${rawServerLabel} (ID:${serverIdentity})`
          : (rawServerLabel || `ID:${serverIdentity}`);
        const serverEmbItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverLlmItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverAsrItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const serverTtsItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };
        const rerankItem: ModelGroupOption = { value: serverValue, label: serverLabel, children: [] };

        const enabledModels = server.models?.filter((item) => item.status === 0) ?? [];
        const modelNameCount = enabledModels.reduce<Map<string, number>>((acc, model) => {
          const name = getModelLabel(model);
          acc.set(name, (acc.get(name) ?? 0) + 1);
          return acc;
        }, new Map<string, number>());

        enabledModels.forEach((model) => {
          const modelLabel = getModelLabel(model);
          const modelIdentity = String(model.id ?? "");
          const hasDuplicateModelName = (modelNameCount.get(modelLabel) ?? 0) > 1;
          const item: ModelLeafOption = {
            value: modelIdentity,
            label: hasDuplicateModelName && modelIdentity
              ? `${modelLabel} (ID:${modelIdentity})`
              : modelLabel,
          };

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
