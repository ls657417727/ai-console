import EmptyComp from "@/components/common/empty-comp";
import Loading from "@/components/common/loading";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import AutoPagination from "@/components/pagination/auto-pagination";
import Table from "@/components/table";
import SearchForm, {
  type TableFormSearchConfig,
} from "@/components/table/table-form-search";
import { TableLayout } from "@/components/table/table-layout";
import type { TableColumn } from "@/components/table/type";
import { useAuth } from "@/context/auth-provider";
import { useConfirm } from "@/hooks/use-confirm";
import { useTable } from "@/hooks/use-table";
import { useToast } from "@/hooks/use-toast";
import {
  datasetBuiltinPageGet,
  datasetDelPost,
  datasetPageGet,
  type DatasetPageVO,
} from "@/servers";
import { useLocation, useNavigate, useSearch } from "@tanstack/react-router";
import {
  Button,
  ScrollArea,
  Tabs,
  TabsList,
  TabsTrigger,
} from "@gce/ui";
import Tag from "@gce/ui/custom/tag";
import { Plus } from "lucide-react";
import { useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  getDatasetDataFormatLabel,
  getDatasetDataTypeLabel,
  getDatasetSourceTypeLabel,
  getDatasetUsageTypeLabel,
} from "./upload-options";
import BuiltinDatasetCard from "./builtin-dataset-card";
import {
  BUILTIN_CREATE_PERMISSION,
  resolveRouteButtonPermissions,
} from "./permission";

type DatasetTab = "mine" | "builtin";
type DatasetTagType = "primary" | "success" | "warning" | "info" | "default";
const DATASET_TAG_COLOR_POOL: DatasetTagType[] = [
  "primary",
  "success",
  "warning",
  "info",
];

const getRealTabType = (type: string): DatasetTab => {
  const list: DatasetTab[] = ["mine", "builtin"];
  return list.includes(type as DatasetTab) ? (type as DatasetTab) : "mine";
};

const normalizeTagText = (value: unknown) => String(value ?? "").trim();

const pickTagTypeByText = (text: string): DatasetTagType => {
  const normalizedText = text.trim().toLowerCase();
  if (!normalizedText) return "default";
  if (/^\d+$/.test(normalizedText)) {
    const numericIndex = Number(normalizedText);
    if (numericIndex > 0) {
      return DATASET_TAG_COLOR_POOL[
        (numericIndex - 1) % DATASET_TAG_COLOR_POOL.length
      ]!;
    }
  }
  let hash = 0;
  for (const char of normalizedText) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return DATASET_TAG_COLOR_POOL[hash % DATASET_TAG_COLOR_POOL.length]!;
};

const getSourceTypeTagType = (value: unknown): DatasetTagType => {
  const text = normalizeTagText(value);
  if (!text) return "default";
  if (text === "1" || text.includes("手动")) return "primary";
  if (text === "2" || text.includes("开源")) return "success";
  if (text === "3" || text.includes("校内")) return "warning";
  return "default";
};

const getDataTypeTagType = (value: unknown): DatasetTagType => {
  const text = normalizeTagText(value);
  if (!text) return "default";
  if (text === "1" || text.includes("文本")) return "primary";
  if (text === "2" || text.includes("文生图")) return "success";
  if (text === "3" || text.includes("图像")) return "warning";
  if (text === "4" || text.includes("分类")) return "warning";
  return "default";
};

const getDataFormatTagType = (value: unknown): DatasetTagType => {
  const text = normalizeTagText(value).toLowerCase();
  if (!text) return "default";
  if (text.includes("json") || text.includes("alpaca") || text.includes("sharegpt")) return "primary";
  if (text.includes("csv") || text.includes("tsv") || text.includes("excel") || text.includes("xlsx")) return "success";
  if (text.includes("mmlu") || text.includes("qa") || text.includes("问答") || text.includes("txt")) return "warning";
  if (text.includes("parquet") || text.includes("arrow") || text.includes("feather")) return "info";
  if (text.includes("png") || text.includes("jpg") || text.includes("jpeg") || text.includes("webp") || text.includes("image") || text.includes("图片")) return "success";
  return pickTagTypeByText(text);
};

const getUsageTypeTagType = (value: unknown): DatasetTagType => {
  const text = normalizeTagText(value).toLowerCase();
  if (!text) return "default";
  if (text === "1" || text.includes("post") || text.includes("pretrain") || text.includes("预训练")) return "warning";
  if (text === "2" || text.includes("sft") || text.includes("rl") || text.includes("对齐")) return "success";
  if (text === "3" || text.includes("eval") || text.includes("评测") || text.includes("测评")) return "primary";
  return pickTagTypeByText(text);
};

const renderTagWithType = (value: unknown, type: DatasetTagType) => {
  const text = normalizeTagText(value);
  if (!text) return "-";
  return <Tag type={type}>{text}</Tag>;
};

type DatasetSearchParams = {
  datasetName?: string;
  dataType?: string;
  usageType?: string;
};

const PAGE_SIZE = 10;

type DatasetUseTargetRoute =
  | "/space/model-evaluation/create"
  | "/space/model-fine-tuning/create"
  | "/space/model-distillation/create"
  | "/space/model-reasoning/create";

type DatasetUseMenuItem = {
  label: string;
  to: DatasetUseTargetRoute;
};

function DataSetPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { tabType } = useSearch({
    from: "/_authenticated/space/dataset/",
  });
  const { confirm } = useConfirm();
  const { message } = useToast();
  const { activeSpace, buttonPermissions = {} } = useAuth();
  const spaceId = activeSpace?.id ?? "";
  const activeTab = getRealTabType(tabType || "mine");
  const currentRoutePermissions = useMemo(
    () =>
      resolveRouteButtonPermissions(
        buttonPermissions,
        location.pathname,
        "/space/dataset"
      ),
    [buttonPermissions, location.pathname]
  );
  const hasBuiltinCreatePermission = currentRoutePermissions.includes(
    BUILTIN_CREATE_PERMISSION
  );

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
      ],
    }),
    [dataTypeOptions, t, usageTypeOptions]
  );

  const mineTable = useTable({
    pageSize: PAGE_SIZE,
    apiParams: {
      spaceId,
      datasetType: '0',
      datasetName: undefined,
      dataType: undefined,
      usageType: undefined,
      current: 1,
      size: PAGE_SIZE,
    },
    apiFn: datasetPageGet,
  });

  const builtinTable = useTable({
    pageSize: PAGE_SIZE,
    apiParams: {
      datasetType: '1',
      datasetName: undefined,
      dataType: undefined,
      usageType: undefined,
      current: 1,
      size: PAGE_SIZE,
      publishStatus: '1'
    },
    apiFn: datasetBuiltinPageGet,
  });

  const currentTable = activeTab === "mine" ? mineTable : builtinTable;

  const handleTabChange = (value: string) => {
    navigate({
      to: "/space/dataset",
      replace: true,
      search: {
        tabType: value,
      },
    });
  };

  const handleCreateDataset = useCallback(
    (targetTabType: DatasetTab) => {
      navigate({
        to: "/space/dataset/create",
        search: { tabType: targetTabType },
      });
    },
    [navigate]
  );

  const datasetUseMenuItems = useMemo<DatasetUseMenuItem[]>(
    () => [
      {
        label: t("page.space.modelEvaluation.list.createTask"),
        to: "/space/model-evaluation/create",
      },
      {
        label: t("page.modelFineTuning.actions.createTask"),
        to: "/space/model-fine-tuning/create",
      },
      {
        label: t("page.modelDistillation.actions.createTask"),
        to: "/space/model-distillation/create",
      },
      {
        label: "创建推理任务",
        to: "/space/model-reasoning/create",
      },
    ],
    [t]
  );

  const handleGotoUse = useCallback(
    (to: DatasetUseTargetRoute, datasetId?: string) => {
      if (!datasetId) return;
      navigate({
        to,
        search: { datasetId },
      });
    },
    [navigate]
  );

  const handleViewDetail = useCallback(
    (id?: string, targetTabType: DatasetTab = "mine") => {
      if (!id) return;
      navigate({
        to: "/space/dataset/detail",
        search: { id, tabType: targetTabType },
      });
    },
    [navigate]
  );

  const handleDelete = useCallback(
    (id?: string) => {
      if (!id) return;
      confirm({
        desc: t("page.space.dataset.confirmDelete"),
        async onOk() {
          const { error } = await datasetDelPost({
            spaceId,
            datasetIds: [id],
          });
          if (!error) {
            message({
              description: t("page.space.dataset.deleteSuccess"),
              variant: "success",
            });
            await mineTable.reload();
          }
        },
      });
    },
    [confirm, message, mineTable, spaceId, t]
  );

  const mineColumns = useMemo<TableColumn<DatasetPageVO>[]>(
    () => [
      {
        key: "name",
        title: t("page.space.dataset.columns.name"),
        dataIndex: "name",
        width: 180,
      },
      {
        key: "latestVersion",
        title: t("page.space.dataset.columns.latestVersion"),
        dataIndex: "latestVersion",
        width: 120,
      },
      {
        key: "quantity",
        title: t("page.space.dataset.columns.quantity"),
        dataIndex: "file_size_bytes",
        width: 120,
        render: (value) => value ?? "-",
      },
      {
        key: "sourceType",
        title: t("page.space.dataset.columns.sourceType"),
        dataIndex: "sourceType",
        width: 160,
        render: (value) =>
          renderTagWithType(
            getDatasetSourceTypeLabel(value),
            getSourceTypeTagType(value)
          ),
      },
      {
        key: "dataType",
        title: t("page.space.dataset.columns.dataType"),
        dataIndex: "dataType",
        width: 140,
        render: (value) =>
          renderTagWithType(getDatasetDataTypeLabel(value, t), getDataTypeTagType(value)),
      },
      {
        key: "dataFormat",
        title: t("page.space.dataset.columns.dataFormat"),
        dataIndex: "dataFormat",
        width: 130,
        render: (value) =>
          renderTagWithType(
            getDatasetDataFormatLabel(value, t),
            getDataFormatTagType(value)
          ),
      },
      {
        key: "usageType",
        title: t("page.space.dataset.columns.usageType"),
        dataIndex: "usageType",
        width: 130,
        render: (value) =>
          renderTagWithType(
            getDatasetUsageTypeLabel(value, t),
            getUsageTypeTagType(value)
          ),
      },
      {
        key: "createTime",
        title: t("page.space.dataset.columns.createTime"),
        dataIndex: "createTime",
        width: 180,
      },
      {
        key: "op",
        title: t("page.space.dataset.columns.op"),
        dataIndex: "op",
        width: 140,
        fixed: "right",
        render: (_value, record) => {
          const datasetId = record?.id;
          return (
            <div className="flex items-center gap-2 whitespace-nowrap">
              <Button
                variant="link"
                disabled={!datasetId}
                onClick={() => handleViewDetail(datasetId, "mine")}
              >
                {t("page.space.dataset.actions.detail")}
              </Button>
              <Button
                variant="link"
                disabled={!datasetId}
                onClick={() => handleDelete(datasetId)}
              >
                {t("page.space.dataset.actions.delete")}
              </Button>
            </div>
          );
        },
      },
    ],
    [handleDelete, handleViewDetail, t]
  );

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>;
  }

  return (
    <TableLayout
      className="h-full"
      title={
        <div className="flex items-center justify-between gap-4">
          <span>{t("page.space.dataset.title")}</span>
          <Tabs
            value={activeTab}
            onValueChange={(value) => handleTabChange(value)}
          >
            <TabsList>
              <TabsTrigger value="mine">
                {t("page.space.dataset.tabs.mine")}
              </TabsTrigger>
              <TabsTrigger value="builtin">
                {t("page.space.dataset.tabs.builtin")}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      }
      tableSearchRender={
        <div className="flex items-center justify-between gap-4">
          {activeTab === "mine" ? (
            <Button variant="default" onClick={() => handleCreateDataset("mine")}>
              <Plus size={14}></Plus>
              {t("page.space.dataset.actions.create")}
            </Button>
          ) : null}
          <SearchForm
            key={activeTab}
            onChange={currentTable.setSearchParams as any}
            options={searchOptions}
            onSearch={currentTable.search as any}
            onReset={currentTable.reset as any}
          />
        </div>
      }
    >
      {activeTab === "mine" ? (
        <Table
          rowSelection={null}
          loading={mineTable.loading}
          data={mineTable.data}
          columns={mineColumns}
          pagination={mineTable.pagination}
        ></Table>
      ) : (
        <div className="flex h-full flex-col gap-4 overflow-hidden">
          <div className="relative flex-1 min-h-0">
            <ScrollArea type='always' className="min-h-0 h-full box-border pl-1 pr-4">
              {builtinTable.data.length ? (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(360px,1fr))] gap-4">
                  {builtinTable.data.map((item) => (
                    <BuiltinDatasetCard
                      key={item.id || `${item.name}-${item.updateTime}`}
                      item={item}
                      datasetUseMenuItems={datasetUseMenuItems}
                      onGotoUse={handleGotoUse}
                    />
                  ))}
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
            {...builtinTable.pagination}
          ></AutoPagination>
        </div>
      )}
    </TableLayout>
  );
}

export default DataSetPage;
