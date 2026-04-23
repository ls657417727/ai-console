import modelIcon from "@/assets/imgs/model-icon.png";
import { formatDate } from "@/lib/utils";
import type { DatasetPageVO } from "@/servers";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@gce/ui";
import { CaretRightIcon } from "@phosphor-icons/react";
import { useTranslation } from "react-i18next";
import {
  getDatasetDataFormatLabel,
  getDatasetDataTypeLabel,
} from "./upload-options";

type BuiltinDatasetUseMenuItem<TUseRoute extends string = string> = {
  label: string;
  to: TUseRoute;
};

type BuiltinDatasetCardProps<TUseRoute extends string = string> = {
  item: DatasetPageVO;
  datasetUseMenuItems: BuiltinDatasetUseMenuItem<TUseRoute>[];
  onViewDetail?: (datasetId?: string) => void;
  onGotoUse: (to: TUseRoute, datasetId?: string) => void;
};

function BuiltinDatasetCard<TUseRoute extends string = string>({
  item,
  datasetUseMenuItems,
  onViewDetail,
  onGotoUse,
}: BuiltinDatasetCardProps<TUseRoute>) {
  const { t } = useTranslation();
  const updateTimeText = item.updateTime ? formatDate(item.updateTime) || "-" : "-";
  const datasetId = item.id;

  return (
    <div
      className="group flex flex-col gap-3 rounded-[8px] border bg-background p-4 hover:border-[#5252FF] transition-all cursor-pointer hover:shadow-[0_2px_12px_rgba(27,77,187,0.16)] hover:bg-[linear-gradient(257deg,#E3F0FF_0%,#F6FAFF_24.07%,#FFF_100%)]"
      onClick={() => onViewDetail && onViewDetail(datasetId)}
    >
      <div className="flex items-center gap-2">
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={!datasetId}
              className="flex items-center gap-1 group-hover:text-[#5252FF] transition-all group-hover:scale-110 disabled:pointer-events-none disabled:opacity-50"
              onClick={(event) => event.stopPropagation()}
            >
              <span>{t("page.space.dataset.actions.gotoUse")}</span>
              <CaretRightIcon size={13} weight="bold"></CaretRightIcon>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            {datasetUseMenuItems.map((menuItem) => (
              <DropdownMenuItem
                key={menuItem.to}
                disabled={!datasetId}
                onClick={(event) => {
                  event.stopPropagation();
                  onGotoUse(menuItem.to, datasetId);
                }}
              >
                {menuItem.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export default BuiltinDatasetCard;
