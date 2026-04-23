import modelIcon from "@/assets/imgs/model-icon.png";
import { formatDate } from "@/lib/utils";
import type { DatasetPageVO } from "@/servers";
import { Button, Checkbox } from "@gce/ui";
import Tag from "@gce/ui/custom/tag";
import { useTranslation } from "react-i18next";
import {
  getDatasetDataFormatLabel,
  getDatasetDataTypeLabel,
} from "../../space/dataset/upload-options";

type BuiltinDatasetManageItem = DatasetPageVO & {
  publishStatus?: string | number;
};

type BuiltinDatasetManageCardProps = {
  item: BuiltinDatasetManageItem;
  checked: boolean;
  publishing: boolean;
  onCheckedChange: (checked: boolean) => void;
  onPublish: (item: BuiltinDatasetManageItem) => void;
  onViewDetail: (datasetId?: string) => void;
};

function BuiltinDatasetManageCard({
  item,
  checked,
  publishing,
  onCheckedChange,
  onPublish,
  onViewDetail,
}: BuiltinDatasetManageCardProps) {
  const { t } = useTranslation();
  const datasetId = item.id;
  const updateTimeText = item.updateTime ? formatDate(item.updateTime) || "-" : "-";
  const isPublished = String(item.publishStatus ?? "") === "1";
  const publishStatusText = isPublished
    ? t("page.space.dataset.detail.publishStatusMap.published")
    : t("page.space.dataset.detail.publishStatusMap.unpublished");

  return (
    <div
      className="group relative flex flex-col gap-3 rounded-[8px] border bg-background p-4 transition-all cursor-pointer hover:border-[#5252FF] hover:shadow-[0_2px_12px_rgba(27,77,187,0.16)] hover:bg-[linear-gradient(257deg,#E3F0FF_0%,#F6FAFF_24.07%,#FFF_100%)]"
      onClick={() => onViewDetail(datasetId)}
    >
      <div
        className="absolute right-3 top-3 z-10"
        onClick={(event) => event.stopPropagation()}
      >
        <Checkbox
          checked={checked}
          onCheckedChange={(nextChecked) => onCheckedChange(Boolean(nextChecked))}
        ></Checkbox>
      </div>

      <div className="flex items-center gap-2 pr-8">
        <img src={modelIcon} className="size-10" />
        <div className="line-clamp-1 text-[16px] font-medium text-text-primary">
          {item.name || "-"}
        </div>
      </div>

      <div className="line-clamp-2 min-h-[40px] text-[13px] text-text-regular">
        {item.description || t("common.noDesc")}
      </div>

      <div className="flex items-center justify-between gap-2 rounded-sm bg-area p-2">
        <div className="flex-1 flex flex-col items-center text-center">
          <div className="text-[12px] text-text-regular">
            {t("page.space.dataset.card.dataType")}
          </div>
          <div className="text-[13px] font-medium text-text-primary">
            {getDatasetDataTypeLabel(item.dataType, t) || "-"}
          </div>
        </div>
        <div className="w-[1px] h-6 bg-[#E1E3EF]"></div>
        <div className="flex-1 flex flex-col items-center text-center">
          <div className="text-[12px] text-text-regular">
            {t("page.space.dataset.card.dataFormat")}
          </div>
          <div className="text-[13px] font-medium text-text-primary">
            {getDatasetDataFormatLabel(item.dataFormat, t) || "-"}
          </div>
        </div>
        <div className="w-[1px] h-6 bg-[#E1E3EF]"></div>
        <div className="flex-1 flex flex-col items-center text-center">
          <div className="text-[12px] text-text-regular">
            {t("page.space.dataset.card.quantity")}
          </div>
          <div className="text-[13px] font-medium text-text-primary">
            {item.file_size_bytes ?? "-"}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[12px] text-text-regular">
        <span>
          {t("page.space.dataset.card.updatedAt", {
            time: updateTimeText,
          })}
        </span>
        {isPublished ? (
          <Tag type="success">{publishStatusText}</Tag>
        ) : (
          <Button
            size="sm"
            disabled={publishing || !datasetId}
            onClick={(event) => {
              event.stopPropagation();
              onPublish(item);
            }}
          >
            {t("page.space.dataset.detail.actions.publish")}
          </Button>
        )}
      </div>
    </div>
  );
}

export default BuiltinDatasetManageCard;
