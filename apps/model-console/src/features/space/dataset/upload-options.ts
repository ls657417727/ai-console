import type { TFunction } from "i18next";

export type DataTypeValue = "1" | "2" | "3" | "4";
export type DataFormatValue = "1" | "2" | "3" | "4";
export type UsageTypeValue = "1" | "2" | "3";
export type SourceTypeValue = "1" | "2" | "3";

export type DatasetUploadedFile = {
  fileId: string;
  fileName: string;
  fileSizeBytes: number;
};

export const MAX_UPLOAD_FILE_SIZE = 500 * 1024 * 1024;
export const MAX_UPLOAD_FILE_COUNT = 5;

export const DATA_TYPE_LABEL_KEY: Record<DataTypeValue, string> = {
  "1": "page.space.dataset.options.dataType.textChat",
  "2": "page.space.dataset.options.dataType.imageUnderstanding",
  "3": "page.space.dataset.options.dataType.imageClassification",
  "4": "page.space.dataset.options.dataType.textClassification",
};

export const USAGE_TYPE_LABEL_KEY: Record<UsageTypeValue, string> = {
  "1": "page.space.dataset.options.usageType.postPretrain",
  "2": "page.space.dataset.options.usageType.sftRl",
  "3": "page.space.dataset.options.usageType.modelEval",
};

export const DATA_FORMAT_LABEL_KEY: Partial<Record<DataFormatValue, string>> = {
  "1": "page.space.dataset.options.dataFormat.alpaca",
  "2": "page.space.dataset.options.dataFormat.shareGpt",
  "3": "page.space.dataset.options.dataFormat.plainText",
  "4": "page.space.dataset.options.dataFormat.zip",
};;

export const SOURCE_TYPE_LABEL_TEXT: Record<SourceTypeValue, string> = {
  "1": "开源采集",
  "2": "校内采集",
  "3": "手动上传",
};

export const DATA_TYPE_OPTIONS_BY_USAGE: Record<UsageTypeValue, DataTypeValue[]> = {
  "1": ["1"],
  "2": ["1", "2", "3", "4"],
  "3": ["1"],
};

export const DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE: Record<
  UsageTypeValue,
  Partial<
    Record<
      DataTypeValue,
      Array<{
        value: DataFormatValue;
        labelKey: string;
      }>
    >
  >
> = {
  "1": {
    "1": [{ value: "3", labelKey: "page.space.dataset.options.dataFormat.plainText" }],
  },
  "2": {
    "1": [
      { value: "1", labelKey: "page.space.dataset.options.dataFormat.alpaca" },
      { value: "2", labelKey: "page.space.dataset.options.dataFormat.shareGpt" },
    ],
    "2": [{ value: "4", labelKey: "page.space.dataset.options.dataFormat.zip" }],
    "3": [{ value: "4", labelKey: "page.space.dataset.options.dataFormat.zip" }],
    "4": [
      { value: "1", labelKey: "page.space.dataset.options.dataFormat.alpaca" },
      { value: "2", labelKey: "page.space.dataset.options.dataFormat.shareGpt" },
    ],
  },
  "3": {
    "1": [{ value: "3", labelKey: "page.space.dataset.options.dataFormat.plainText" }],
  },
};;

export function normalizeFileType(fileType?: string | null) {
  if (!fileType) return "";
  return fileType.replace(/^\./, "").trim().toLowerCase();
}

export function formatFileSize(size?: number) {
  if (!Number.isFinite(size) || !size || size <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = size;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 100 || index === 0 ? 0 : 1)} ${units[index]}`;
}

function normalizeMetaValue(value?: string | number | null) {
  return String(value ?? "").trim();
}

function mapCodeToLabel<TCode extends string>(
  value: string | number | null | undefined,
  labelKeyMap: Partial<Record<TCode, string>>,
  t: TFunction
) {
  const normalized = normalizeMetaValue(value);
  if (!normalized) return "";
  const labelKey = labelKeyMap[normalized as TCode];
  return labelKey ? t(labelKey) : normalized;
}

export function getDatasetSourceTypeLabel(value?: string | number | null) {
  const normalized = normalizeMetaValue(value);
  if (!normalized) return "";
  return SOURCE_TYPE_LABEL_TEXT[normalized as SourceTypeValue] || normalized;
}

export function getDatasetUsageTypeLabel(
  value: string | number | null | undefined,
  t: TFunction
) {
  return mapCodeToLabel(value, USAGE_TYPE_LABEL_KEY, t);
}

export function getDatasetDataTypeLabel(
  value: string | number | null | undefined,
  t: TFunction
) {
  return mapCodeToLabel(value, DATA_TYPE_LABEL_KEY, t);
}

export function getDatasetDataFormatLabel(
  value: string | number | null | undefined,
  t: TFunction
) {
  return mapCodeToLabel(value, DATA_FORMAT_LABEL_KEY, t);
}
