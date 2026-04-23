import Loading from "@/components/common/loading";
import DialogComp from "@/components/common/dialog";
import TooltipComp from "@/components/common/tooltip";
import { ViewLayout } from "@/components/layout/view-layout";
import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import SubBack from "@/components/sub-back";
import { useAuth } from "@/context/auth-provider";
import { useConfirm } from "@/hooks/use-confirm";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/utils";
import {
  datasetCancelPublishPost,
  datasetByIdGet,
  datasetFileDelPost,
  datasetFileExportZipPost,
  datasetPublishPost,
  datasetTemplateDownloadGet,
  datasetUploadFileTypesGet,
  datasetVersionAddPost,
  datasetVersionDeleteBuiltinVersionPost,
  datasetVersionDeleteVersionPost,
  datasetVersionNextVersionNameGet,
  type DatasetDetailFileVO,
  type DatasetDetailVO,
  type DatasetDetailVersionVO,
} from "@/servers";
import { useLocation } from "@tanstack/react-router";
import { Button, ScrollArea, Spinner, downloadBlob } from "@gce/ui";
import { ArrowRightIcon, Ban, FileText, Loader2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { PlusIcon, TrashIcon } from "@phosphor-icons/react";
import modelIcon from "@/assets/imgs/model-icon.png";
import DatasetUploadPanel from "./dataset-upload-panel";
import { resolveDetailUploadCodeMapping } from "./detail-upload-code-mapping";
import {
  getDatasetDataTypeLabel,
  getDatasetSourceTypeLabel,
  getDatasetUsageTypeLabel,
  MAX_UPLOAD_FILE_COUNT,
  MAX_UPLOAD_FILE_SIZE,
  normalizeFileType,
} from "./upload-options";
import {
  generateDatasetFilePathId,
  useDatasetFileUpload,
} from "./use-dataset-file-upload";

function toDisplayValue(value?: string | number | null) {
  if (value === undefined || value === null || value === "") {
    return "-";
  }
  return String(value);
}

function formatTimeText(value?: string) {
  if (!value) return "-";
  return formatDate(value) || "-";
}

function formatFileNameWithMiddleEllipsis(fileName?: string | null, maxVisibleLength = 24) {
  const name = toDisplayValue(fileName);
  if (name === "-" || name.length <= maxVisibleLength) return name;

  const dotIndex = name.lastIndexOf(".");
  const extensionLength =
    dotIndex > 0 && dotIndex < name.length - 1 ? name.length - dotIndex : 0;
  const minPrefixLength = 4;
  const visibleSuffixBudget = Math.max(
    1,
    maxVisibleLength - 3 - minPrefixLength
  );
  const preferredSuffixLength = Math.max(12, extensionLength + 4);
  const suffixLength = Math.min(
    name.length - minPrefixLength,
    Math.max(1, Math.min(preferredSuffixLength, visibleSuffixBudget))
  );
  const prefixLength = Math.max(
    minPrefixLength,
    maxVisibleLength - 3 - suffixLength
  );

  return `${name.slice(0, prefixLength)}...${name.slice(-suffixLength)}`;
}

export default function DataSetDetailPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const searchParams = location.search as { id?: string; tabType?: string } | undefined;
  const datasetId =
    typeof searchParams?.id === "string" ? searchParams.id : undefined;
  const tabType =
    typeof searchParams?.tabType === "string" ? searchParams.tabType : undefined;
  const listRoute = location.pathname.includes("/builtin-dataset/")
    ? "/builtin-dataset"
    : "/space/dataset";
  const { activeSpace } = useAuth();
  const { confirm } = useConfirm();
  const { message } = useToast();
  const spaceId = activeSpace?.id ?? "";
  const backTabType = tabType === "builtin" ? "builtin" : "mine";

  const [detail, setDetail] = useState<DatasetDetailVO>();
  const [loading, setLoading] = useState(false);
  const [versionOperating, setVersionOperating] = useState(false);
  const [fileOperating, setFileOperating] = useState(false);
  const [publishOperating, setPublishOperating] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [selectedFileId, setSelectedFileId] = useState("");
  const [addVersionOpen, setAddVersionOpen] = useState(false);
  const [nextVersionName, setNextVersionName] = useState("");
  const [supportedFileTypes, setSupportedFileTypes] = useState<string[]>([]);
  const [fetchingSupportedTypes, setFetchingSupportedTypes] = useState(false);
  const [downloadingType, setDownloadingType] = useState("");
  const [uploadFilePathId, setUploadFilePathId] = useState(() =>
    generateDatasetFilePathId()
  );
  const tRef = useRef(t);
  const messageRef = useRef(message);

  useEffect(() => {
    tRef.current = t;
    messageRef.current = message;
  }, [message, t]);

  const versionList = useMemo(
    () => detail?.versionList ?? [],
    [detail?.versionList]
  );

  const selectedVersion = useMemo<DatasetDetailVersionVO | undefined>(
    () => versionList.find((item) => item.id === selectedVersionId),
    [selectedVersionId, versionList]
  );

  const fileList = useMemo(
    () => selectedVersion?.fileList ?? [],
    [selectedVersion?.fileList]
  );

  const selectedFile = useMemo<DatasetDetailFileVO | undefined>(
    () => fileList.find((item) => item.id === selectedFileId),
    [fileList, selectedFileId]
  );

  const detailUploadCodeMapping = useMemo(
    () =>
      resolveDetailUploadCodeMapping({
        usageType: detail?.usageType,
        dataType: detail?.dataType,
        dataFormat: detail?.dataFormat,
        t,
      }),
    [detail?.dataFormat, detail?.dataType, detail?.usageType, t]
  );

  const displaySourceType = useMemo(
    () => getDatasetSourceTypeLabel(detail?.sourceType),
    [detail?.sourceType]
  );
  const displayUsageType = useMemo(
    () => getDatasetUsageTypeLabel(detail?.usageType, t),
    [detail?.usageType, t]
  );
  const displayDataType = useMemo(
    () => getDatasetDataTypeLabel(detail?.dataType, t),
    [detail?.dataType, t]
  );
  const isBuiltinDataset = detail?.datasetType === 1;
  const isPublished = detail?.publishStatus === 1;
  const publishStatusText = useMemo(
    () =>
      isPublished
        ? t("page.space.dataset.detail.publishStatusMap.published")
        : t("page.space.dataset.detail.publishStatusMap.unpublished"),
    [isPublished, t]
  );

  const normalizedSupportedTypes = useMemo(() => {
    const normalized = supportedFileTypes
      .map((item) => normalizeFileType(item))
      .filter(Boolean);
    return Array.from(new Set(normalized));
  }, [supportedFileTypes]);

  const acceptedTypesText = useMemo(() => {
    if (fetchingSupportedTypes) {
      return t("page.space.dataset.create.upload.loadingTypes");
    }
    if (!normalizedSupportedTypes.length) return "-";
    return normalizedSupportedTypes.map((item) => `.${item}`).join(" / ");
  }, [fetchingSupportedTypes, normalizedSupportedTypes, t]);

  const fileInputAccept = useMemo(
    () => normalizedSupportedTypes.map((item) => `.${item}`).join(","),
    [normalizedSupportedTypes]
  );

  const handleDownloadTemplate = useCallback(
    async (fileType: string) => {
      if (
        !detailUploadCodeMapping.usageType ||
        !detailUploadCodeMapping.dataType ||
        (detailUploadCodeMapping.shouldShowDataFormat &&
          !detailUploadCodeMapping.dataFormat)
      ) {
        return;
      }

      setDownloadingType(fileType);
      const { data, error } = await datasetTemplateDownloadGet(
        {
          usageType: String(detailUploadCodeMapping.usageType),
          dataType: String(detailUploadCodeMapping.dataType),
          dataFormat: detailUploadCodeMapping.shouldShowDataFormat
            ? String(detailUploadCodeMapping.dataFormat)
            : undefined,
          fileType,
        },
        { responseType: "blob" }
      );
      setDownloadingType("");

      if (error || !data) {
        message({
          variant: "error",
          description: t("page.space.dataset.create.submitErrors.downloadFailed"),
        });
        return;
      }

      const blob = new Blob([data as BlobPart]);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `dataset_template.${fileType}`;
      link.click();
      URL.revokeObjectURL(url);
    },
    [
      detailUploadCodeMapping.dataFormat,
      detailUploadCodeMapping.dataType,
      detailUploadCodeMapping.shouldShowDataFormat,
      detailUploadCodeMapping.usageType,
      message,
      t,
    ]
  );

  const getUploadErrorMessage = useCallback(
    (error: unknown) => {
      const errorText =
        ((error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ||
          (error as { message?: string })?.message ||
          "") + "";
      const lowerCaseText = errorText.toLowerCase();
      if (errorText.includes("空间不足") || lowerCaseText.includes("storage")) {
        return t("page.space.dataset.detail.messages.storageInsufficient");
      }
      return t("page.space.dataset.detail.messages.uploadFailed");
    },
    [t]
  );

  const {
    uploadItems,
    hasUploadingFile,
    successFiles,
    uploadFiles,
    removeUploadItem,
    clearUploadItems,
  } = useDatasetFileUpload({
    maxFileCount: MAX_UPLOAD_FILE_COUNT,
    maxFileSize: MAX_UPLOAD_FILE_SIZE,
    filePathId: uploadFilePathId,
    acceptedFileTypes: normalizedSupportedTypes,
    beforeUpload: () =>
      detailUploadCodeMapping.canUpload
        ? undefined
        : t("page.space.dataset.detail.messages.uploadCodeMappingFailed"),
    onNotify: (variant, description) => {
      message({ variant, description });
    },
    messages: {
      maxCount: (count) =>
        t("page.space.dataset.detail.messages.maxFilesExceeded", { count }),
      fileTooLarge: (fileName) =>
        t("page.space.dataset.detail.messages.fileTooLarge", { name: fileName }),
      invalidFormat: () => t("page.space.dataset.detail.messages.invalidFormat"),
      uploadFailed: getUploadErrorMessage,
    },
  });

  const loadDetail = useCallback(async () => {
    if (!spaceId || !datasetId) return null;
    setLoading(true);
    try {
      const { data, error } = await datasetByIdGet(datasetId, {
        spaceId,
        dataSetId: datasetId,
        current: 1,
        size: 100,
      });
      if (error) throw error;
      setDetail(data);
      return data ?? null;
    } catch (_error) {
      messageRef.current({
        variant: "error",
        description: tRef.current("page.space.dataset.detail.messages.loadFailed"),
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [datasetId, spaceId]);

  useEffect(() => {
    if (!spaceId || !datasetId) return;
    void loadDetail();
  }, [datasetId, loadDetail, spaceId]);

  useEffect(() => {
    if (!addVersionOpen) {
      setSupportedFileTypes([]);
      setFetchingSupportedTypes(false);
      return;
    }
    if (!detailUploadCodeMapping.canUpload || !detailUploadCodeMapping.dataType) {
      setSupportedFileTypes([]);
      setFetchingSupportedTypes(false);
      return;
    }

    let disposed = false;
    const loadSupportedTypes = async () => {
      setFetchingSupportedTypes(true);
      const { data, error } = await datasetUploadFileTypesGet({
        dataType: detailUploadCodeMapping.dataType as string,
        dataFormat: detailUploadCodeMapping.shouldShowDataFormat
          ? detailUploadCodeMapping.dataFormat
          : undefined,
      });
      if (disposed) return;
      setFetchingSupportedTypes(false);
      if (error) {
        setSupportedFileTypes([]);
        return;
      }
      setSupportedFileTypes(data?.supportedFileTypes || []);
    };

    void loadSupportedTypes();
    return () => {
      disposed = true;
    };
  }, [
    addVersionOpen,
    detailUploadCodeMapping.canUpload,
    detailUploadCodeMapping.dataFormat,
    detailUploadCodeMapping.dataType,
    detailUploadCodeMapping.shouldShowDataFormat,
  ]);

  useEffect(() => {
    if (!versionList.length) {
      setSelectedVersionId("");
      return;
    }
    setSelectedVersionId((prev) => {
      if (prev && versionList.some((item) => item.id === prev)) {
        return prev;
      }
      if (
        detail?.currentVersionId &&
        versionList.some((item) => item.id === detail.currentVersionId)
      ) {
        return detail.currentVersionId;
      }
      return versionList[0]?.id ?? "";
    });
  }, [detail?.currentVersionId, versionList]);

  useEffect(() => {
    if (!fileList.length) {
      setSelectedFileId("");
      return;
    }
    setSelectedFileId((prev) =>
      prev && fileList.some((item) => item.id === prev) ? prev : fileList[0]?.id ?? ""
    );
  }, [fileList]);

  const handleDeleteVersion = useCallback(
    (versionId?: string) => {
      if (!datasetId) return;
      if (!versionId) return;
      if (versionList.length <= 1) {
        message({
          variant: "warning",
          description: t("page.space.dataset.detail.messages.keepOneVersion"),
        });
        return;
      }
      confirm({
        desc: t("page.space.dataset.detail.messages.deleteVersionConfirm"),
        async onOk() {
          setVersionOperating(true);
          const { error } = isBuiltinDataset
            ? await datasetVersionDeleteBuiltinVersionPost({
              datasetId,
              versionIds: [versionId],
            })
            : await datasetVersionDeleteVersionPost({
              spaceId,
              datasetId,
              versionIds: [versionId],
            });
          setVersionOperating(false);
          if (error) {
            message({
              variant: "error",
              description: t("page.space.dataset.detail.messages.deleteVersionFailed"),
            });
            return;
          }
          message({
            variant: "success",
            description: t("page.space.dataset.detail.messages.deleteVersionSuccess"),
          });
          await loadDetail();
        },
      });
    },
    [
      confirm,
      datasetId,
      isBuiltinDataset,
      loadDetail,
      message,
      spaceId,
      t,
      versionList.length,
    ]
  );

  const handleDeleteFile = useCallback(() => {
    if (!selectedFile?.id) return;
    confirm({
      desc: t("page.space.dataset.detail.messages.deleteFileConfirm"),
      async onOk() {
        setFileOperating(true);
        const { error } = await datasetFileDelPost([selectedFile.id as string]);
        setFileOperating(false);
        if (error) {
          message({
            variant: "error",
            description: t("page.space.dataset.detail.messages.deleteFileFailed"),
          });
          return;
        }
        message({
          variant: "success",
          description: t("page.space.dataset.detail.messages.deleteFileSuccess"),
        });
        await loadDetail();
      },
    });
  }, [confirm, loadDetail, message, selectedFile?.id, t]);

  const handleExportFile = useCallback(async () => {
    if (!selectedFile?.id) {
      message({
        variant: "warning",
        description: t("page.space.dataset.detail.messages.selectFileToExport"),
      });
      return;
    }
    setFileOperating(true);
    const { data, error } = await datasetFileExportZipPost([selectedFile.id], {
      responseType: "blob",
    });
    setFileOperating(false);
    if (error || !data) {
      message({
        variant: "error",
        description: t("page.space.dataset.detail.messages.exportFailed"),
      });
      return;
    }
    downloadBlob(data as Blob, `${selectedFile.fileName || "dataset-file"}.zip`);
    message({
      variant: "success",
      description: t("page.space.dataset.detail.messages.exportSuccess"),
    });
  }, [message, selectedFile?.fileName, selectedFile?.id, t]);

  const handleOpenAddVersion = useCallback(async () => {
    if (!datasetId) return;
    setAddVersionOpen(true);
    setUploadFilePathId(generateDatasetFilePathId());
    clearUploadItems();
    setNextVersionName("");
    const { data, error } = await datasetVersionNextVersionNameGet({
      datasetId,
    });
    if (error) {
      message({
        variant: "error",
        description: t("page.space.dataset.detail.messages.nextVersionFailed"),
      });
      return;
    }
    const nextVersion =
      ((data as { result?: string } | undefined)?.result ||
        (data as string | undefined) ||
        "") + "";
    setNextVersionName(toDisplayValue(nextVersion));
  }, [clearUploadItems, datasetId, message, t]);

  const handleSaveVersion = useCallback(async () => {
    if (!datasetId || !spaceId) return;
    if (hasUploadingFile) {
      message({
        variant: "warning",
        description: t("page.space.dataset.detail.messages.waitUpload"),
      });
      return;
    }
    if (!successFiles.length) {
      message({
        variant: "warning",
        description: t("page.space.dataset.detail.messages.saveVersionNeedFile"),
      });
      return;
    }

    setVersionOperating(true);
    const { error } = await datasetVersionAddPost({
      datasetId,
      spaceId,
      fileList: successFiles.map((item) => ({ fileId: item.fileId })),
    });
    setVersionOperating(false);
    if (error) {
      message({
        variant: "error",
        description: t("page.space.dataset.detail.messages.saveVersionFailed"),
      });
      return;
    }

    message({
      variant: "success",
      description: t("page.space.dataset.detail.messages.saveVersionSuccess"),
    });
    setAddVersionOpen(false);
    const latestDetail = await loadDetail();
    if (latestDetail && nextVersionName) {
      const newVersion = latestDetail.versionList?.find(
        (item) => item.versionName === nextVersionName
      );
      if (newVersion?.id) {
        setSelectedVersionId(newVersion.id);
      }
    }
  }, [
    datasetId,
    hasUploadingFile,
    loadDetail,
    message,
    nextVersionName,
    spaceId,
    successFiles,
    t,
  ]);

  const handlePublishDataset = useCallback(async () => {
    if (!isBuiltinDataset || !datasetId) return;
    const versionId = selectedVersionId || detail?.currentVersionId;
    if (!versionId) {
      message({
        variant: "warning",
        description: t("page.space.dataset.detail.messages.publishNeedVersion"),
      });
      return;
    }

    setPublishOperating(true);
    const { error } = await datasetPublishPost({
      datasetId,
      versionId,
    });
    if (error) {
      message({
        variant: "error",
        description: t("page.space.dataset.detail.messages.publishFailed"),
      });
      setPublishOperating(false);
      return;
    }
    message({
      variant: "success",
      description: t("page.space.dataset.detail.messages.publishSuccess"),
    });
    await loadDetail();
    setTimeout(() => {
      setPublishOperating(false);
    }, 300);
  }, [
    datasetId,
    detail?.currentVersionId,
    isBuiltinDataset,
    loadDetail,
    message,
    selectedVersionId,
    t,
  ]);

  const handleCancelPublishDataset = useCallback(async () => {
    if (!isBuiltinDataset || !datasetId) return;
    setPublishOperating(true);
    const { error } = await datasetCancelPublishPost({
      id: datasetId,
    });
    if (error) {
      message({
        variant: "error",
        description: t("page.space.dataset.detail.messages.cancelPublishFailed"),
      });
      setPublishOperating(false);
      return;
    }
    message({
      variant: "success",
      description: t("page.space.dataset.detail.messages.cancelPublishSuccess"),
    });
    await loadDetail();
    setTimeout(() => {
      setPublishOperating(false);
    }, 300);
  }, [datasetId, isBuiltinDataset, loadDetail, message, t]);

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>;
  }

  return (
    <ViewLayout
      scrollable={false}
      header={
        <SubBack
          className="mb-6"
          title={
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={modelIcon} className="size-8" />
                {
                  detail?.name &&
                  <div className="flex-1 flex flex-col gap-[2px]">
                    <p className="text-[18px] font-medium text-text-primary">{toDisplayValue(detail?.name)}</p>
                    <p className="text-sm text-text-regular flex items-center">
                      {toDisplayValue(detail?.description)}·{toDisplayValue(displaySourceType)}·{toDisplayValue(displayUsageType)}
                      <ArrowRightIcon size={12} />
                      {toDisplayValue(displayDataType)}
                    </p>
                  </div>
                }
              </div>
              {isBuiltinDataset ? (
                <Button
                  variant={isPublished ? "outline" : "default"}
                  disabled={publishOperating}
                  className="mr-4"
                  onClick={() => {
                    if (isPublished) {
                      void handleCancelPublishDataset();
                      return;
                    }
                    void handlePublishDataset();
                  }}
                >
                  {publishOperating ? (
                    <Spinner className="mr-1 size-4"></Spinner>
                  ) : isPublished ? (
                    <Ban className="mr-1 size-4"></Ban>
                  ) : (
                    <Upload className="mr-1 size-4"></Upload>
                  )}
                  {isPublished
                    ? t("page.space.dataset.detail.actions.cancelPublish")
                    : t("page.space.dataset.detail.actions.publish")}
                </Button>
              ) : null}
            </div>
          }
          backUrl={`${listRoute}?tabType=${backTabType}`}
          showBottomBorder={false}
        ></SubBack>
      }
    >
      <div className="relative flex h-full min-h-0 flex-col gap-4">
        <Loading loading={loading}></Loading>
        <div className="flex min-h-0 flex-1 gap-4">
          <section className="flex w-[300px] min-w-[280px] flex-col rounded-[8px] border border-[#E1E3EF] bg-white">
            <div className="flex items-center justify-between px-4 py-3">
              <div className="flex items-center gap-2">
                <div className="w-[3px] h-4 bg-primary"></div>
                <div className="text-[14px] font-medium text-text-primary">
                  {t("page.space.dataset.detail.versionList")}
                </div>
              </div>
              <Button
                variant="default"
                className="h-8 px-3 text-[13px]"
                onClick={() => void handleOpenAddVersion()}
              >
                <PlusIcon></PlusIcon>
                {t("page.space.dataset.detail.actions.addVersion")}
              </Button>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-auto p-3">
              {versionList.length ? (
                versionList.map((item) => {
                  const selected = item.id === selectedVersionId;
                  return (
                    <div
                      key={item.id || item.versionName}
                      role="button"
                      tabIndex={0}
                      className={`w-full cursor-pointer rounded-[8px] border p-3 text-left transition-all ${selected
                        ? "border-primary bg-[#EEF3FF]"
                        : "border-[#E1E3EF] bg-white hover:border-[#C5D6F1]"
                        }`}
                      onClick={() => setSelectedVersionId(item.id || "")}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          setSelectedVersionId(item.id || "");
                        }
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-[16px] font-medium leading-none text-text-primary">
                            {toDisplayValue(item.versionName)}
                          </div>
                          <div className="mt-2 text-[12px] text-text-regular">
                            {formatTimeText(item.createTime)}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="rounded-[4px] p-1 text-[#8A94A6] hover:text-[#5F6873]"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleDeleteVersion(item.id);
                          }}
                        >
                          <TrashIcon size={20}></TrashIcon>
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-[13px] text-text-regular">
                  {t("page.space.dataset.detail.emptyVersion")}
                </div>
              )}
            </div>
          </section>

          <section className="flex min-h-0 flex-1 flex-col rounded-[8px] border border-[#E1E3EF] bg-white">
            <div className="flex items-center justify-between border-b border-[#E1E3EF] px-4 py-3">
              <div className="text-[14px] font-medium text-text-primary">
                {t("page.space.dataset.detail.filePreview")}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="h-8 px-3"
                  disabled={!selectedFile?.id || fileOperating}
                  onClick={handleDeleteFile}
                >
                  {fileOperating ? <Spinner className="mr-1 size-4"></Spinner> : null}
                  {t("page.space.dataset.detail.actions.deleteFile")}
                </Button>
                <Button
                  className="h-8 px-3"
                  disabled={!selectedFile?.id || fileOperating}
                  onClick={() => void handleExportFile()}
                >
                  {fileOperating ? <Spinner className="mr-1 size-4"></Spinner> : null}
                  {t("page.space.dataset.detail.actions.export")}
                </Button>
              </div>
            </div>

            <div className="flex min-h-0 flex-1 overflow-hidden p-4">
              <div className="flex w-[220px] min-w-[220px] flex-col overflow-hidden rounded-[8px]">
                <div className="space-y-1 overflow-auto px-2">
                  {fileList.length ? (
                    fileList.map((item) => {
                      const selected = item.id === selectedFileId;
                      return (
                        <button
                          key={item.id || item.fileName}
                          type="button"
                          className={`w-full rounded-[4px] px-3 py-2 text-left text-[14px] ${selected
                            ? "bg-[#EEF3FF] text-primary"
                            : "text-text-primary hover:bg-[#F1F2F9]"
                            }`}
                          onClick={() => setSelectedFileId(item.id || "")}
                        >
                          <TooltipComp content={toDisplayValue(item.fileName)} side="left">
                            <span className="block w-full overflow-hidden text-ellipsis whitespace-nowrap">
                              {formatFileNameWithMiddleEllipsis(item.fileName)}
                            </span>
                          </TooltipComp>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-2 py-6 text-center text-[13px] text-text-regular">
                      {t("page.space.dataset.detail.emptyFile")}
                    </div>
                  )}
                </div>
              </div>

              <div className="ml-4 flex min-h-0 flex-1 flex-col bg-[#F6F8FA] p-4 rounded-lg">
                <div className="flex items-center justify-between text-[12px] text-text-regular">
                  <div className="flex items-center gap-4">
                    {isBuiltinDataset ? (
                      <div className="flex items-center gap-1">
                        <span>{t("page.space.dataset.detail.publishStatus")}:</span>
                        <span className="flex items-center gap-1 text-text-primary">
                          <span
                            className={`size-2 rounded-full ${isPublished ? "bg-primary" : "bg-[#8A94A6]"
                              }`}
                          ></span>
                          {publishStatusText}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center gap-1">
                      <span>{t("page.space.dataset.detail.recordCount")}:</span>
                      <span className="text-text-primary">
                        {toDisplayValue(selectedFile?.recordCount)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span>
                      {t("page.space.dataset.detail.updatedAt", {
                        time: formatTimeText(detail?.updateTime),
                      })}
                    </span>
                  </div>
                </div>

                <div className="mt-3 min-h-0 flex-1 rounded-[8px] border border-[#E1E3EF] bg-white  p-3">
                  <ScrollArea type="always" className="h-full box-border pr-4">
                    <pre className="whitespace-pre-wrap break-words text-[14px] leading-[1.6] text-text-primary">
                      {selectedFile?.previewSnippet ||
                        t("page.space.dataset.detail.emptyPreview")}
                    </pre>
                  </ScrollArea>
                </div>
                <div className="mt-2 text-center text-[12px] text-text-regular">
                  {t("page.space.dataset.detail.previewHint")}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      <DialogComp
        open={addVersionOpen}
        setOpen={(value) => {
          setAddVersionOpen(value);
          if (!value) {
            clearUploadItems();
          }
        }}
        title={t("page.space.dataset.detail.dialog.title")}
        loading={versionOperating}
        onSubmit={() => void handleSaveVersion()}
        className="w-300"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-[8px] border border-[#C5D6F1] bg-gradient-to-r from-[#E5EDFA] to-white px-4 py-3">
            <div className="flex size-10 items-center justify-center rounded-[6px] bg-[#E5EDFA] text-primary">
              <FileText className="size-5"></FileText>
            </div>
            <div className="text-[14px] text-text-primary">
              <span>{t("page.space.dataset.detail.dialog.version")}：</span>
              <span className="ml-1 text-[16px] font-medium text-primary">
                {toDisplayValue(nextVersionName)}
              </span>
            </div>
          </div>

          <div>
            <div className="mb-2 text-[14px] text-text-primary">
              <span className="mr-1 text-[#F53F3F]">*</span>
              {t("page.space.dataset.detail.dialog.dataImport")}
            </div>
            <DatasetUploadPanel
              uploadItems={uploadItems}
              maxFileCount={MAX_UPLOAD_FILE_COUNT}
              accept={fileInputAccept}
              acceptedTypesText={acceptedTypesText}
              onFilesSelected={uploadFiles}
              onRemoveItem={removeUploadItem}
              texts={{
                dropOrClickPrefix: t("page.space.dataset.detail.dialog.dropOrClickPrefix"),
                clickUpload: t("page.space.dataset.detail.dialog.clickUpload"),
                supportedTypes: t("page.space.dataset.create.upload.supportedTypes", {
                  types: acceptedTypesText,
                }),
                maxFiles: t("page.space.dataset.detail.dialog.maxFiles", {
                  count: MAX_UPLOAD_FILE_COUNT,
                }),
                uploadFailed: t("page.space.dataset.detail.messages.uploadFailed"),
              }}
              extraContent={
                <>
                  {t("page.space.dataset.create.upload.templatePrefix")}
                  {fetchingSupportedTypes ? (
                    <span className="ml-1 text-[#999]">
                      {t("page.space.dataset.create.upload.loadingTypes")}
                    </span>
                  ) : normalizedSupportedTypes.length ? (
                    normalizedSupportedTypes.map((fileType, index) => (
                      <Button
                        key={fileType}
                        type="button"
                        variant="link"
                        className={index === 0 ? "ml-1 px-0 h-auto" : "px-0 h-auto"}
                        onClick={() => handleDownloadTemplate(fileType)}
                        disabled={downloadingType === fileType}
                      >
                        {fileType}
                        {downloadingType === fileType ? (
                          <Loader2 className="ml-1 size-3 animate-spin"></Loader2>
                        ) : null}
                      </Button>
                    ))
                  ) : (
                    <span className="ml-1 text-[#999]">
                      {t("page.space.dataset.create.upload.noTemplate")}
                    </span>
                  )}
                </>
              }
            ></DatasetUploadPanel>
          </div>
        </div>
      </DialogComp>
    </ViewLayout>
  );
}
