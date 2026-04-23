import { Badge, Input, Label } from "@gce/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next"; // 引入国际化
import type { NodeParamProps } from "./types";

type HistoryNumValue = number;

type HistoryNumProps = NodeParamProps<HistoryNumValue>;

export default function HistoryNumItem({ data, onChange }: HistoryNumProps) {
  const { t } = useTranslation('flow'); // 使用国际化
  const [value, setValue] = useState<HistoryNumValue>(data.value);

  return (
    <div className="flex items-center mb-4 nodrag -nopan">
      <Label className="atai-label">{t('recent')}</Label> {/* 最近 */}
      <Input
        type="number"
        min={0}
        boxClassName="w-20 mx-1"
        className="h-5"
        value={value}
        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
          ['-', 'e', '+'].includes(e.key) && e.preventDefault();
        }}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
          const num = Number(e.target.value);
          if (num >= 0) {
            onChange(num);
            setValue(num);
          }
        }}
      />
      <Label className="atai-label">{t('chatRecords')}</Label> {/* 条聊天记录 */}
      <Badge variant="outline" className="bg-[#E6ECF6] text-[#2B53A0] ml-auto">
        {data.key}
      </Badge>
    </div>
  );
}
