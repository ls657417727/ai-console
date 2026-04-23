import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { userTagTypeListGet } from "@/servers";
import TagTab from "@/components/common/tag-tab";

type Props = {
  value?: string;
  onChange?: (val?: string) => void;
};

/**
 * 标签分类业务组件 - 负责获取数据并调用通用渲染组件
 */
export default function TagTypeList({ value, onChange }: Props) {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ["userTagTypeList"],
    queryFn: () => userTagTypeListGet(),
    gcTime: 0,
  });

  const tags = useMemo(() => data?.data?.content ?? [], [data]);

  if (isLoading && !tags.length) return null;
  if (tags.length === 0) return null;

  return (
    <TagTab
      options={tags}
      value={value}
      onChange={(val) => onChange?.(val as string)}
      // 自定义字段名映射：API 返回的是 id 和 name
      fieldNames={{
        label: "name",
        value: "id",
      }}
    />
  );
}
