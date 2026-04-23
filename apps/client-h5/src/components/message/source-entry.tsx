import { Info } from "lucide-react";
import { useTranslation } from "react-i18next";

const enum SourceType {
  NONE = 0,
  FILE = 1,
  NO_PERMISSION = 2,
  LINK = 3,
  HAS_QA = 4,
}

type SourceEntryExtra = {
  doc?: Array<{ url: string; title: string }>;
  url?: string;
  qa?: string;
  [key: string]: unknown;
};

type SourceEntryProps = {
  extra?: string | SourceEntryExtra | null;
  end?: boolean;
  source?: number;
  className?: string;
  onSource?: () => void;
};

const parseExtra = (extra?: string | SourceEntryExtra | null): SourceEntryExtra | null => {
  if (!extra) return null;
  if (typeof extra !== "string") return extra;

  try {
    return JSON.parse(extra) as SourceEntryExtra;
  } catch {
    return null;
  }
};

export default function SourceEntry({
  extra,
  end,
  source,
  className = "",
  onSource,
}: SourceEntryProps) {
  const { t } = useTranslation();

  if (source === SourceType.NONE || !end) {
    return <div className={className} />;
  }

  const extraObj = parseExtra(extra);

  if (source === SourceType.FILE) {
    return (
      <button
        className={`rounded-full border border-border px-2 py-0.5 text-xs ${className}`}
        onClick={onSource}
        type="button"
      >
        {t("chat.source", { defaultValue: "来源" })}
      </button>
    );
  }

  if (source === SourceType.NO_PERMISSION) {
    return (
      <p className={`flex items-center gap-1 text-xs text-gray-400 ${className}`}>
        <Info className="h-3.5 w-3.5 text-red-300" />
        {t("chat.noAccess", { defaultValue: "暂无权限" })}
      </p>
    );
  }

  if (source === SourceType.LINK) {
    return (
      <div className={`flex flex-col gap-1 text-xs text-blue-500 ${className}`}>
        {extraObj?.doc?.map((item) => (
          <a href={item.url} key={item.url} rel="noreferrer" target="_blank">
            {item.title}
          </a>
        ))}
      </div>
    );
  }

  if (source === SourceType.HAS_QA && extraObj?.url) {
    return (
      <a
        className={`text-xs text-blue-500 ${className}`}
        href={extraObj.url}
        rel="noreferrer"
        target="_blank"
      >
        {extraObj.qa}
      </a>
    );
  }

  return null;
}
