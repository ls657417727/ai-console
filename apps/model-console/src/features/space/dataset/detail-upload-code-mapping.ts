import type { TFunction } from "i18next";
import {
  DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE,
  DATA_TYPE_LABEL_KEY,
  USAGE_TYPE_LABEL_KEY,
  type DataFormatValue,
  type DataTypeValue,
  type UsageTypeValue,
} from "./upload-options";

type MappingResult = {
  usageType?: UsageTypeValue;
  dataType?: DataTypeValue;
  dataFormat?: DataFormatValue;
  shouldShowDataFormat: boolean;
  canUpload: boolean;
};

function normalizeMappingText(value?: string | number | null) {
  if (value === undefined || value === null) return "";
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[\s/_-]+/g, "");
}

function appendMapValue<T extends string>(
  map: Map<string, T>,
  code: T,
  value?: string
) {
  const normalizedValue = normalizeMappingText(value);
  if (!normalizedValue) return;
  map.set(normalizedValue, code);
}

const USAGE_TYPE_ALIASES: Record<UsageTypeValue, string[]> = {
  "1": ["post-pretrain", "postpretrain", "后预训练"],
  "2": ["sft/rl", "sftrl", "监督微调", "强化学习"],
  "3": ["model evaluation", "modelevaluation", "模型评测"],
};

const DATA_TYPE_ALIASES: Record<DataTypeValue, string[]> = {
  "1": ["text chat", "text dialogue", "textdialogue", "文本对话"],
  "2": ["image understanding", "imageunderstanding", "图像理解"],
  "3": ["image classification", "imageclassification", "图像分类"],
  "4": ["text classification", "textclassification", "文本分类"],
};

const DATA_FORMAT_ALIASES: Partial<Record<DataFormatValue, string[]>> = {
  "1": ["alpaca"],
  "2": ["sharegpt", "share gpt"],
  "3": ["plain text", "plaintext", "纯文本"],
  "4": ["zip", "压缩包"],
};;

function findMappedCode<T extends string>(
  map: Map<string, T>,
  value?: string | number | null
) {
  if (!value) return undefined;
  return map.get(normalizeMappingText(value));
}

function buildUsageTypeMap(t: TFunction) {
  const usageTypeMap = new Map<string, UsageTypeValue>();
  (Object.keys(USAGE_TYPE_LABEL_KEY) as UsageTypeValue[]).forEach((code) => {
    appendMapValue(usageTypeMap, code, code);
    appendMapValue(usageTypeMap, code, t(USAGE_TYPE_LABEL_KEY[code]));
    USAGE_TYPE_ALIASES[code]?.forEach((alias) =>
      appendMapValue(usageTypeMap, code, alias)
    );
  });
  return usageTypeMap;
}

function buildDataTypeMap(t: TFunction) {
  const dataTypeMap = new Map<string, DataTypeValue>();
  (Object.keys(DATA_TYPE_LABEL_KEY) as DataTypeValue[]).forEach((code) => {
    appendMapValue(dataTypeMap, code, code);
    appendMapValue(dataTypeMap, code, t(DATA_TYPE_LABEL_KEY[code]));
    DATA_TYPE_ALIASES[code]?.forEach((alias) =>
      appendMapValue(dataTypeMap, code, alias)
    );
  });
  return dataTypeMap;
}

function buildDataFormatMap(t: TFunction) {
  const dataFormatLabelMap = new Map<DataFormatValue, string>();
  (Object.keys(DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE) as UsageTypeValue[]).forEach(
    (usageCode) => {
      const usageOptions = DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE[usageCode];
      (Object.keys(usageOptions) as DataTypeValue[]).forEach((dataTypeCode) => {
        usageOptions[dataTypeCode]?.forEach((item) => {
          if (!dataFormatLabelMap.has(item.value)) {
            dataFormatLabelMap.set(item.value, item.labelKey);
          }
        });
      });
    }
  );

  const dataFormatMap = new Map<string, DataFormatValue>();
  (Array.from(dataFormatLabelMap.keys()) as DataFormatValue[]).forEach((code) => {
    appendMapValue(dataFormatMap, code, code);
    appendMapValue(dataFormatMap, code, t(dataFormatLabelMap.get(code) || ""));
    DATA_FORMAT_ALIASES[code]?.forEach((alias) =>
      appendMapValue(dataFormatMap, code, alias)
    );
  });
  return dataFormatMap;
}

export function resolveDetailUploadCodeMapping(params: {
  usageType?: string | number;
  dataType?: string | number;
  dataFormat?: string | number;
  t: TFunction;
}): MappingResult {
  const { dataFormat, dataType, t, usageType } = params;
  const usageTypeMap = buildUsageTypeMap(t);
  const dataTypeMap = buildDataTypeMap(t);
  const dataFormatMap = buildDataFormatMap(t);

  const usageTypeCode =
    (usageType && USAGE_TYPE_LABEL_KEY[usageType as UsageTypeValue]
      ? (usageType as UsageTypeValue)
      : undefined) || findMappedCode(usageTypeMap, usageType);
  const dataTypeCode =
    (dataType && DATA_TYPE_LABEL_KEY[dataType as DataTypeValue]
      ? (dataType as DataTypeValue)
      : undefined) || findMappedCode(dataTypeMap, dataType);

  if (!usageTypeCode || !dataTypeCode) {
    return {
      usageType: usageTypeCode,
      dataType: dataTypeCode,
      shouldShowDataFormat: false,
      canUpload: false,
    };
  }

  const formatOptions =
    DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE[usageTypeCode][dataTypeCode] || [];
  const shouldShowDataFormat = formatOptions.length > 0;

  if (!shouldShowDataFormat) {
    return {
      usageType: usageTypeCode,
      dataType: dataTypeCode,
      shouldShowDataFormat,
      canUpload: true,
    };
  }

  const allowedFormatSet = new Set(formatOptions.map((item) => item.value));
  const matchedFormat =
    (dataFormat && allowedFormatSet.has(dataFormat as DataFormatValue)
      ? (dataFormat as DataFormatValue)
      : undefined) || findMappedCode(dataFormatMap, dataFormat);
  const mappedFormat = matchedFormat && allowedFormatSet.has(matchedFormat)
    ? matchedFormat
    : undefined;

  return {
    usageType: usageTypeCode,
    dataType: dataTypeCode,
    dataFormat: mappedFormat,
    shouldShowDataFormat,
    canUpload: !!mappedFormat,
  };
}
