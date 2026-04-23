import EmptyComp from "@/components/common/empty-comp";
import Loading from "@/components/common/loading";
import AutoPagination from "@/components/pagination/auto-pagination";
import SearchForm, {
  type TableFormSearchConfig,
} from "@/components/table/table-form-search";
import { TableLayout } from "@/components/table/table-layout";
import { useConfirm } from "@/hooks/use-confirm";
import { useTable } from "@/hooks/use-table";
import { useToast } from "@/hooks/use-toast";
import {
  datasetBuiltinPageGet,
  datasetDeleteBuiltinPost,
  datasetPublishPost,
  type DatasetPageVO,
} from "@/servers";
import { useNavigate } from "@tanstack/react-router";
import { Button, ScrollArea } from "@gce/ui";
import { Plus } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import BuiltinDatasetManageCard from "./manage-dataset-card";

type DatasetSearchParams = {
  datasetName?: string;
  dataType?: string;
  usageType?: string;
  publishStatus?: string;
};

type BuiltinDatasetManageItem = DatasetPageVO & {
  publishStatus?: string | number;
};

const PAGE_SIZE = 10;

export default function BuiltinDatasetManagePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { confirm } = useConfirm();
  const { message } = useToast();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [publishingDatasetId, setPublishingDatasetId] = useState("");

  const dataTypeOptions = useMemo(
    () => [
      { value: "1", label: t("page.space.dataset.options.dataType.textChat") },
      {
        value: "2",
        label: t("page.space.dataset.options.dataType.imageUnderstanding"),
      },
      {
        value: "3",
        label: t("page.space.dataset.options.dataType.imageClassification"),
      },
      {
        value: "4",
        label: t("page.space.dataset.options.dataType.textClassification"),
      },
    ],
    [t]
  );

  const usageTypeOptions = useMemo(
    () => [
      {
        value: "1",
        label: t("page.space.dataset.options.usageType.postPretrain"),
      },
      { value: "2", label: t("page.space.dataset.options.usageType.sftRl") },
      {
        value: "3",
        label: t("page.space.dataset.options.usageType.modelEval"),
      },
    ],
    [t]
  );

  const publishStatusOptions = useMemo(
    () => [
      {
        value: "0",
        label: t("page.space.dataset.detail.publishStatusMap.unpublished"),
      },
      {
        value: "1",
        label: t("page.space.dataset.detail.publishStatusMap.published"),
      },
    ],
    [t]
  );

  const searchOptions = useMemo<TableFormSearchConfig<DatasetSearchParams>>(
    () => ({
      searchFields: [
        {
          label: t("page.space.dataset.search.datasetName"),
          key: "datasetName",
          type: "input",
        },
        {
          label: t("page.space.dataset.search.dataType"),
          key: "dataType",
          type: "select",
          options: dataTypeOptions,
        },
        {
          label: t("page.space.dataset.search.usageType"),
          key: "usageType",
          type: "select",
          options: usageTypeOptions,
        },
        {
          label: t("page.space.dataset.detail.publishStatus"),
          key: "publishStatus",
          type: "select",
          options: publishStatusOptions,
        },
      ],
    }),
    [dataTypeOptions, publishStatusOptions, t, usageTypeOptions]
  );

  const builtinTable = useTable({
    pageSize: PAGE_SIZE,
    apiParams: {
      datasetType: "1",
      datasetName: undefined,
      dataType: undefined,
      usageType: undefined,
      publishStatus: undefined,
      current: 1,
      size: PAGE_SIZE,
    },
    apiFn: datasetBuiltinPageGet,
  });

  const cardData = useMemo(
    () => builtinTable.data as BuiltinDatasetManageItem[],
    [builtinTable.data]
  );

  const clearSelectedIds = useCallback(() => {
    setSelectedIds([]);
  }, []);

  const handleCreateDataset = useCallback(() => {
    navigate({
      to: "/builtin-dataset/create",
      search: { tabType: "builtin" },
    });
  }, [navigate]);

  const handleViewDetail = useCallback(
    (id?: string) => {
      if (!id) return;
      navigate({
        to: "/builtin-dataset/detail",
        search: { id, tabType: "builtin" },
      });
    },
    [navigate]
  );

  const handleSelectChange = useCallback(
    (datasetId: string | undefined, checked: boolean) => {
      if (!datasetId) return;
      setSelectedIds((prev) => {
        if (checked) {
          if (prev.includes(datasetId)) return prev;
          return [...prev, datasetId];
        }
        return prev.filter((id) => id !== datasetId);
      });
    },
    []
  );

  const handleBatchDelete = useCallback(() => {
    const validIds = selectedIds.filter(Boolean);
    if (!validIds.length) {
      message({
        variant: "warning",
        description: "请先勾选要删除的数据集",
      });
      return;
    }

    confirm({
      desc: `确认删除已选中的 ${validIds.length} 个数据集吗？`,
      async onOk() {
        const deletePayload = {
          datasetIds: validIds,
        } as unknown as Parameters<typeof datasetDeleteBuiltinPost>[0];
        const { error } = await datasetDeleteBuiltinPost(deletePayload);
        if (!error) {
          message({
            description: t("page.space.dataset.deleteSuccess"),
            variant: "success",
          });
          clearSelectedIds();
          await builtinTable.reload();
        }
      },
    });
  }, [builtinTable, clearSelectedIds, confirm, message, selectedIds, t]);

  const handlePublish = useCallback(
    (item: BuiltinDatasetManageItem) => {
      const datasetId = item.id;
      const versionId = item.latestVersionId;
      if (!datasetId) return;
      if (!versionId) {
        message({
          variant: "warning",
          description: t("page.space.dataset.detail.messages.publishNeedVersion"),
        });
        return;
      }

      confirm({
        desc: "确认发布该数据集吗？",
        async onOk() {
          setPublishingDatasetId(datasetId);
          const { error } = await datasetPublishPost({
            datasetId,
            versionId,
          });
          setPublishingDatasetId("");
          if (!error) {
            message({
              variant: "success",
              description: t("page.space.dataset.detail.messages.publishSuccess"),
            });
            await builtinTable.reload();
          }
        },
      });
    },
    [builtinTable, confirm, message, t]
  );

  const pagination = useMemo(
    () => ({
      ...builtinTable.pagination,
      onChange: (page: number, size: number) => {
        clearSelectedIds();
        builtinTable.pagination.onChange(page, size);
      },
    }),
    [builtinTable.pagination, clearSelectedIds]
  );

  return (
    <TableLayout
      className="h-full"
      title={<span>{`${t("page.space.dataset.tabs.builtin")}管理`}</span>}
      tableSearchRender={
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={handleBatchDelete}
            >
              批量删除
            </Button>
            <Button variant="default" onClick={handleCreateDataset}>
              <Plus size={14}></Plus>
              {t("page.space.dataset.actions.create")}
            </Button>
          </div>
          <SearchForm
            onChange={
              builtinTable.setSearchParams as unknown as (
                params: DatasetSearchParams
              ) => void
            }
            options={searchOptions}
            onSearch={(params: DatasetSearchParams) => {
              clearSelectedIds();
              builtinTable.search({
                ...params,
                datasetType: "1",
              });
            }}
            onReset={() => {
              clearSelectedIds();
              builtinTable.reset();
            }}
          />
        </div>
      }
    >
      <div className="flex h-full flex-col gap-4 overflow-hidden">
        <div className="relative flex-1 min-h-0">
          <ScrollArea type="always" className="min-h-0 h-full box-border pl-1 pr-4">
            {cardData.length ? (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(360px,1fr))] gap-4">
                {cardData.map((item) => {
                  const datasetId = item.id;
                  const checked = datasetId ? selectedIds.includes(datasetId) : false;
                  return (
                    <BuiltinDatasetManageCard
                      key={item.id || `${item.name}-${item.updateTime}`}
                      item={item}
                      checked={checked}
                      publishing={publishingDatasetId === datasetId}
                      onCheckedChange={(nextChecked) =>
                        handleSelectChange(datasetId, nextChecked)
                      }
                      onPublish={handlePublish}
                      onViewDetail={handleViewDetail}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyComp loading={builtinTable.loading}></EmptyComp>
            )}
          </ScrollArea>
          <Loading loading={builtinTable.loading}></Loading>
        </div>
        <AutoPagination
          className="justify-end"
          page={builtinTable.pagination.current}
          showJumpInput={false}
          {...pagination}
        ></AutoPagination>
      </div>
    </TableLayout>
  );
}
