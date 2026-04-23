import SelectSpacePlaceholder from "@/components/common/select-space-placeholder";
import QuestionTips from "@/components/common/question-tips";
import { Form, FormItem } from "@/components/form";
import type { FormInstance, Rule } from "@/components/form/type";
import SubBack from "@/components/sub-back";
import { useAuth } from "@/context/auth-provider";
import { useToast } from "@/hooks/use-toast";
import {
  datasetAddPost,
  datasetByIdGet,
  datasetPublishPost,
  datasetTemplateDownloadGet,
  datasetUploadFileTypesGet,
} from "@/servers";
import { useLocation, useNavigate } from "@tanstack/react-router";
import {
  Button,
  Checkbox,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Textarea,
} from "@gce/ui";
import { FileText, Loader2 } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { ViewLayout } from "@/components/layout/view-layout";
import DatasetUploadPanel from "./dataset-upload-panel";
import {
  DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE,
  DATA_TYPE_LABEL_KEY,
  DATA_TYPE_OPTIONS_BY_USAGE,
  MAX_UPLOAD_FILE_COUNT,
  MAX_UPLOAD_FILE_SIZE,
  normalizeFileType,
  type DataFormatValue,
  type DataTypeValue,
  type DatasetUploadedFile,
  type UsageTypeValue,
} from "./upload-options";
import {
  generateDatasetFilePathId,
  useDatasetFileUpload,
} from "./use-dataset-file-upload";

type CreateFormModel = {
  name: string;
  dataType: DataTypeValue;
  dataFormat: DataFormatValue | "";
  usageType: UsageTypeValue;
  description: string;
  fileList: DatasetUploadedFile[];
};

const MINE_DATASET_TYPE = 0;
const BUILTIN_DATASET_TYPE = 1;
const MAX_NAME_LENGTH = 50;
const MAX_DESC_LENGTH = 100;
const NAME_REGEX = /^(?![-_\s])[\p{Script=Han}A-Za-z0-9._\-\s]+$/u;

export default function CreateDataSetPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = location.search as { tabType?: string } | undefined;
  const tabType =
    typeof searchParams?.tabType === "string" ? searchParams.tabType : undefined;
  const { message } = useToast();
  const { activeSpace } = useAuth();
  const spaceId = activeSpace?.id ?? "";
  const isBuiltinMode = tabType === "builtin";
  const backTabType = isBuiltinMode ? "builtin" : "mine";
  const listRoute = location.pathname.includes("/builtin-dataset/")
    ? "/builtin-dataset"
    : "/space/dataset";
  const formRef = useRef<FormInstance>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fetchingTypes, setFetchingTypes] = useState(false);
  const [downloadingType, setDownloadingType] = useState("");
  const [supportedFileTypes, setSupportedFileTypes] = useState<string[]>([]);
  const [publishAfterCreate, setPublishAfterCreate] = useState(false);
  const [uploadFilePathId] = useState(() => generateDatasetFilePathId());

  const [formModel, setFormModel] = useState<CreateFormModel>({
    name: "",
    dataType: "1",
    dataFormat: "",
    usageType: "2",
    description: "",
    fileList: [],
  });

  const dataTypeOptions = useMemo(() => {
    return DATA_TYPE_OPTIONS_BY_USAGE[formModel.usageType].map((value) => ({
      value,
      label: t(DATA_TYPE_LABEL_KEY[value]),
    }));
  }, [formModel.usageType, t]);

  const usageTypeOptions = useMemo(
    () => [
      {
        value: "1" as const,
        label: t("page.space.dataset.options.usageType.postPretrain"),
      },
      {
        value: "2" as const,
        label: t("page.space.dataset.options.usageType.sftRl"),
      },
      {
        value: "3" as const,
        label: t("page.space.dataset.options.usageType.modelEval"),
      },
    ],
    [t]
  );

  const currentDataFormatOptions = useMemo(() => {
    const options =
      DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE[formModel.usageType][formModel.dataType] || [];
    return options.map((item) => ({
      ...item,
      label: t(item.labelKey),
    }));
  }, [formModel.dataType, formModel.usageType, t]);

  const shouldShowDataFormat = currentDataFormatOptions.length > 0;

  const normalizedSupportedTypes = useMemo(() => {
    const normalized = supportedFileTypes.map((item) => normalizeFileType(item)).filter(Boolean);
    return Array.from(new Set(normalized));
  }, [supportedFileTypes]);

  const acceptedTypesText = useMemo(() => {
    if (!normalizedSupportedTypes.length) return "-";
    return normalizedSupportedTypes.map((item) => `.${item}`).join(" / ");
  }, [normalizedSupportedTypes]);

  const fileInputAccept = useMemo(() => {
    return normalizedSupportedTypes.map((item) => `.${item}`).join(",");
  }, [normalizedSupportedTypes]);

  const rules = useMemo<Record<string, Rule>>(
    () => ({
      name: {
        required: true,
        message: t("page.space.dataset.create.validation.nameRequired"),
        validate: (
          _rule: Rule,
          value: string,
          callback: (error?: Error) => void
        ) => {
          const rawValue = value || "";
          const trimmedValue = rawValue.trim();
          if (!trimmedValue) {
            callback(new Error(t("page.space.dataset.create.validation.nameRequired")));
            return;
          }
          if (trimmedValue.length > MAX_NAME_LENGTH) {
            callback(new Error(t("page.space.dataset.create.validation.nameMax")));
            return;
          }
          if (!NAME_REGEX.test(rawValue)) {
            callback(new Error(t("page.space.dataset.create.validation.nameInvalid")));
            return;
          }
          callback();
        },
      },
      dataType: {
        required: true,
        message: t("page.space.dataset.create.validation.dataTypeRequired"),
      },
      dataFormat: {
        required: false,
        validate: (
          _rule: Rule,
          value: string,
          callback: (error?: Error) => void
        ) => {
          if (!shouldShowDataFormat) {
            callback();
            return;
          }
          if (!value) {
            callback(new Error(t("page.space.dataset.create.validation.dataFormatRequired")));
            return;
          }
          callback();
        },
      },
      usageType: {
        required: true,
        message: t("page.space.dataset.create.validation.usageTypeRequired"),
      },
      description: {
        required: false,
        validate: (
          _rule: Rule,
          value: string,
          callback: (error?: Error) => void
        ) => {
          if ((value || "").length > MAX_DESC_LENGTH) {
            callback(new Error(t("page.space.dataset.create.validation.descriptionMax")));
            return;
          }
          callback();
        },
      },
      fileList: {
        required: true,
        message: t("page.space.dataset.create.validation.fileRequired"),
        validate: (
          _rule: Rule,
          value: DatasetUploadedFile[],
          callback: (error?: Error) => void
        ) => {
          if (!Array.isArray(value) || !value.length) {
            callback(new Error(t("page.space.dataset.create.validation.fileRequired")));
            return;
          }
          callback();
        },
      },
    }),
    [shouldShowDataFormat, t]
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
        return t("page.space.dataset.create.uploadErrors.storageInsufficient");
      }
      return t("page.space.dataset.create.uploadErrors.uploadFailed");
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
      shouldShowDataFormat && !formModel.dataFormat
        ? t("page.space.dataset.create.uploadErrors.selectFormatFirst")
        : undefined,
    onNotify: (variant, description) => {
      message({ variant, description });
    },
    messages: {
      maxCount: (count) =>
        t("page.space.dataset.create.uploadErrors.maxCount", { count }),
      fileTooLarge: () => t("page.space.dataset.create.uploadErrors.fileTooLarge"),
      invalidFormat: () => t("page.space.dataset.create.uploadErrors.invalidFormat"),
      uploadFailed: getUploadErrorMessage,
    },
  });

  const handleSubmit = useCallback(() => {
    if (!spaceId || submitting) return;
    if (hasUploadingFile) {
      message({
        variant: "warning",
        description: t("page.space.dataset.create.validation.waitUpload"),
      });
      return;
    }
    formRef.current?.validate(async (valid) => {
      if (!valid) return;

      const datasetType = isBuiltinMode ? BUILTIN_DATASET_TYPE : MINE_DATASET_TYPE;
      const payload = {
        name: formModel.name.trim(),
        usageType: Number(formModel.usageType),
        dataType: Number(formModel.dataType),
        datasetType,
        spaceId,
        ...(formModel.dataFormat
          ? { dataFormat: Number(formModel.dataFormat) }
          : {}),
        description: formModel.description.trim() || undefined,
        fileList: formModel.fileList.map((item) => ({
          fileId: item.fileId,
        })),
      };

      setSubmitting(true);
      try {
        const { error, data } = await datasetAddPost(payload);
        if (error) return;

        const createdDatasetId =
          ((data as { result?: string } | undefined)?.result || "") + "";

        if (isBuiltinMode && publishAfterCreate) {
          if (!createdDatasetId) {
            message({
              variant: "warning",
              description: t(
                "page.space.dataset.create.submitErrors.createSuccessButPublishFailed"
              ),
            });
            navigate({ to: listRoute, search: { tabType: backTabType } });
            return;
          }
          const { data: detailData, error: detailError } = await datasetByIdGet(
            createdDatasetId,
            {
              spaceId,
              dataSetId: createdDatasetId,
              current: 1,
              size: 1,
            }
          );
          const versionId = detailData?.currentVersionId || "";

          if (detailError || !versionId) {
            message({
              variant: "warning",
              description: t(
                "page.space.dataset.create.submitErrors.createSuccessButPublishFailed"
              ),
            });
            navigate({ to: listRoute, search: { tabType: backTabType } });
            return;
          }

          const { error: publishError } = await datasetPublishPost({
            datasetId: createdDatasetId,
            versionId,
          });

          if (publishError) {
            message({
              variant: "warning",
              description: t(
                "page.space.dataset.create.submitErrors.createSuccessButPublishFailed"
              ),
            });
            navigate({ to: listRoute, search: { tabType: backTabType } });
            return;
          }
        }

        message({
          variant: "success",
          description: t("common.createSuccess"),
        });
        navigate({ to: listRoute, search: { tabType: backTabType } });
      } finally {
        setSubmitting(false);
      }
    });
  }, [
    backTabType,
    formModel,
    hasUploadingFile,
    isBuiltinMode,
    listRoute,
    message,
    navigate,
    publishAfterCreate,
    spaceId,
    submitting,
    t,
  ]);

  const handleDownloadTemplate = useCallback(
    async (fileType: string) => {
      if (
        !formModel.dataType ||
        !formModel.usageType ||
        (shouldShowDataFormat && !formModel.dataFormat)
      ) {
        return;
      }
      setDownloadingType(fileType);
      const { data, error } = await datasetTemplateDownloadGet(
        {
          usageType: formModel.usageType,
          dataType: formModel.dataType,
          dataFormat: formModel.dataFormat || undefined,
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
      formModel.dataFormat,
      formModel.dataType,
      formModel.usageType,
      message,
      shouldShowDataFormat,
      t,
    ]
  );

  useEffect(() => {
    setFormModel((prev) => ({
      ...prev,
      fileList: successFiles,
    }));
  }, [successFiles]);

  useEffect(() => {
    const availableDataTypes = DATA_TYPE_OPTIONS_BY_USAGE[formModel.usageType];
    setFormModel((prev) => {
      if (availableDataTypes.includes(prev.dataType)) {
        return prev;
      }
      return {
        ...prev,
        dataType: availableDataTypes[0],
      };
    });
  }, [formModel.usageType]);

  useEffect(() => {
    const options =
      DATA_FORMAT_OPTIONS_BY_USAGE_AND_TYPE[formModel.usageType][formModel.dataType] || [];
    setFormModel((prev) => {
      if (!options.length) {
        if (!prev.dataFormat) return prev;
        return { ...prev, dataFormat: "" };
      }
      const hasCurrent = options.some((item) => item.value === prev.dataFormat);
      if (hasCurrent) return prev;
      return { ...prev, dataFormat: options[0].value };
    });
  }, [formModel.dataType, formModel.usageType]);

  useEffect(() => {
    clearUploadItems();
  }, [clearUploadItems, formModel.dataType, formModel.dataFormat, formModel.usageType]);

  useEffect(() => {
    if (!formModel.dataType) {
      setSupportedFileTypes([]);
      return;
    }
    if (shouldShowDataFormat && !formModel.dataFormat) {
      setSupportedFileTypes([]);
      return;
    }

    let disposed = false;
    const getSupportedTypes = async () => {
      setFetchingTypes(true);
      const { error, data } = await datasetUploadFileTypesGet({
        dataType: formModel.dataType,
        dataFormat: formModel.dataFormat || undefined,
      });
      if (disposed) return;
      setFetchingTypes(false);
      if (error) {
        setSupportedFileTypes([]);
        return;
      }
      setSupportedFileTypes(data?.supportedFileTypes || []);
    };

    void getSupportedTypes();
    return () => {
      disposed = true;
    };
  }, [formModel.dataFormat, formModel.dataType, shouldShowDataFormat]);

  if (!spaceId) {
    return <SelectSpacePlaceholder></SelectSpacePlaceholder>;
  }

  return (
    <ViewLayout
      header={
        <SubBack
          title={t("page.space.dataset.create.title")}
          onBack={() => navigate({ to: listRoute, search: { tabType: backTabType } })}
          showBottomBorder={false}
          className="pb-6"
          extraRender={
            <div className="flex items-center gap-4">
              {isBuiltinMode ? (
                <label className="flex items-center gap-2 text-text-primary">
                  <Checkbox
                    checked={publishAfterCreate}
                    onCheckedChange={(checked) =>
                      setPublishAfterCreate(Boolean(checked))
                    }
                  ></Checkbox>
                  <span>{t("page.space.dataset.create.actions.publishAfterCreate")}</span>
                  <QuestionTips
                    content={t("page.space.dataset.create.actions.publishAfterCreateTips")}
                  ></QuestionTips>
                </label>
              ) : null}
              <Button
                variant="outline"
                onClick={() =>
                  navigate({ to: listRoute, search: { tabType: backTabType } })
                }
              >
                {t("common.cancel")}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <Loader2 className="mr-1 size-4 animate-spin"></Loader2>
                ) : null}
                {t("common.submit")}
              </Button>
            </div>
          }
        ></SubBack>
      }
    >

      <div className="flex w-full flex-col px-0 pb-6">
        <div className="w-full rounded-[8px] border border-[#e1e3ef] bg-white px-8 py-6 shadow-sm">
          <div className="mx-auto w-full">
            <Form
              ref={formRef}
              formModel={formModel}
              setFormModel={setFormModel}
              rules={rules}
              labelPosition="top"
            >
              <FormItem
                label={t("page.space.dataset.create.fields.name")}
                prop="name"
                className="mx-0"
              >
                <div className="relative">
                  <Input
                    value={formModel.name}
                    maxLength={MAX_NAME_LENGTH}
                    placeholder={t("common.pleaseInput")}
                    className="pr-12"
                    onChange={(event) =>
                      setFormModel((prev) => ({
                        ...prev,
                        name: event.target.value,
                      }))
                    }
                  ></Input>
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#999]">
                    {formModel.name.length}/{MAX_NAME_LENGTH}
                  </span>
                </div>
                <div className="mt-2 text-[12px] text-[#999]">
                  {t("page.space.dataset.create.hints.name")}
                </div>
              </FormItem>

              <FormItem
                label={t("page.space.dataset.create.fields.usageType")}
                prop="usageType"
                className="mx-0"
              >
                <div className="flex flex-wrap gap-3">
                  {usageTypeOptions.map((item) => {
                    const active = formModel.usageType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        className={`flex h-[56px] min-w-[220px] flex-1 items-center gap-3 rounded-[8px] border px-4 text-left transition-colors ${active
                          ? "border-[#165dff] bg-[#f5f7fe] text-[#165dff]"
                          : "border-[#e1e3ef] bg-white text-[#22262b] hover:border-[#97b9ec]"
                          }`}
                        onClick={() =>
                          setFormModel((prev) => ({
                            ...prev,
                            usageType: item.value,
                          }))
                        }
                      >
                        <span className="text-[14px] font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </FormItem>

              <FormItem
                label={t("page.space.dataset.create.fields.dataType")}
                prop="dataType"
                className="mx-0"
              >
                <div className="flex flex-wrap gap-3">
                  {dataTypeOptions.map((item) => {
                    const active = formModel.dataType === item.value;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        className={`flex h-[56px] min-w-[220px] flex-1 items-center gap-3 rounded-[8px] border px-4 text-left transition-colors ${active
                          ? "border-[#165dff] bg-[#f5f7fe] text-[#165dff]"
                          : "border-[#e1e3ef] bg-white text-[#22262b] hover:border-[#97b9ec]"
                          }`}
                        onClick={() =>
                          setFormModel((prev) => ({
                            ...prev,
                            dataType: item.value,
                          }))
                        }
                      >
                        <div
                          className={`flex size-6 items-center justify-center rounded-[4px] ${active ? "bg-[#e5edfa]" : "bg-[#f1f2f9]"
                            }`}
                        >
                          <FileText
                            className={`size-4 ${active ? "text-[#165dff]" : "text-[#5f6873]"
                              }`}
                          ></FileText>
                        </div>
                        <span className="text-[14px] font-medium">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </FormItem>

              {shouldShowDataFormat ? (
                <FormItem
                  label={t("page.space.dataset.create.fields.dataFormat")}
                  prop="dataFormat"
                  className="mx-0"
                >
                  <RadioGroup
                    className="flex flex-wrap gap-x-6 gap-y-3"
                    value={formModel.dataFormat}
                    onValueChange={(value) =>
                      setFormModel((prev) => ({
                        ...prev,
                        dataFormat: value as DataFormatValue,
                      }))
                    }
                  >
                    {currentDataFormatOptions.map((item) => (
                      <Label key={item.value} className="flex items-center gap-2">
                        <RadioGroupItem value={item.value}></RadioGroupItem>
                        {item.label}
                      </Label>
                    ))}
                  </RadioGroup>
                </FormItem>
              ) : null}

              <FormItem
                label={t("page.space.dataset.create.fields.description")}
                prop="description"
                className="mx-0"
              >
                <div className="relative">
                  <Textarea
                    value={formModel.description}
                    maxLength={MAX_DESC_LENGTH}
                    placeholder={t("page.space.dataset.create.placeholders.description")}
                    className="min-h-[140px] resize-none pb-8"
                    onChange={(event) =>
                      setFormModel((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                  ></Textarea>
                  <span className="absolute right-3 bottom-2 text-[12px] text-[#999]">
                    {formModel.description.length}/{MAX_DESC_LENGTH}
                  </span>
                </div>
              </FormItem>

              <FormItem
                label={t("page.space.dataset.create.fields.fileImport")}
                prop="fileList"
                className="mx-0"
              >
                <div className="space-y-3">
                  <DatasetUploadPanel
                    uploadItems={uploadItems}
                    maxFileCount={MAX_UPLOAD_FILE_COUNT}
                    accept={fileInputAccept}
                    acceptedTypesText={acceptedTypesText}
                    onFilesSelected={uploadFiles}
                    onRemoveItem={removeUploadItem}
                    texts={{
                      dropOrClickPrefix: t("page.space.dataset.create.upload.dropOrClickPrefix"),
                      clickUpload: t("page.space.dataset.create.upload.clickUpload"),
                      supportedTypes: t("page.space.dataset.create.upload.supportedTypes", {
                        types: acceptedTypesText,
                      }),
                      maxFiles: t("page.space.dataset.create.upload.maxFiles", {
                        count: MAX_UPLOAD_FILE_COUNT,
                      }),
                      uploadFailed: t("page.space.dataset.create.upload.status.uploadFailed"),
                    }}
                    extraContent={
                      <>
                        {t("page.space.dataset.create.upload.templatePrefix")}
                        {fetchingTypes ? (
                          <span className="ml-1 text-[#999]">
                            {t("page.space.dataset.create.upload.loadingTypes")}
                          </span>
                        ) : normalizedSupportedTypes.length ? (
                          normalizedSupportedTypes.map((fileType, index) => (
                            <button
                              key={fileType}
                              type="button"
                              className="ml-1 text-[#165dff] disabled:text-[#c0c7d1]"
                              onClick={() => handleDownloadTemplate(fileType)}
                              disabled={downloadingType === fileType}
                            >
                              {index > 0 ? "/" : ""}
                              {fileType}
                            </button>
                          ))
                        ) : (
                          <span className="ml-1 text-[#999]">
                            {t("page.space.dataset.create.upload.noTemplate")}
                          </span>
                        )}
                      </>
                    }
                  ></DatasetUploadPanel>

                  {formModel.usageType === "1" ? (
                    <div className="text-[12px] text-[#5f6873]">
                      {t("page.space.dataset.create.hints.postPretrain")}
                    </div>
                  ) : null}
                </div>
              </FormItem>
            </Form>
          </div>
        </div>
      </div>
    </ViewLayout>
  );
}
