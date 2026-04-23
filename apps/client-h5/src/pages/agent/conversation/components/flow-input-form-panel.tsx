import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn, isAppleMobileDevice } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { workflowUploadPost } from "@/servers";
import type {
  InputFormItem,
  InputFormSchema,
} from "../chat/chat-message-types";

type FormFieldValue = string | string[];

type FormFieldState = {
  key: string;
  type: string;
  label: string;
  fileName: string;
  value: FormFieldValue;
};

const FILE_TYPES = {
  ALL: [
    ".PNG",
    ".JPEG",
    ".JPG",
    ".BMP",
    ".PDF",
    ".TXT",
    ".MD",
    ".HTML",
    ".XLS",
    ".XLSX",
    ".CSV",
    ".DOC",
    ".DOCX",
    ".PPT",
    ".PPTX",
  ],
  IMAGE: [".PNG", ".JPEG", ".JPG", ".BMP"],
  FILE: [
    ".PDF",
    ".TXT",
    ".MD",
    ".HTML",
    ".XLS",
    ".XLSX",
    ".CSV",
    ".DOC",
    ".DOCX",
    ".PPT",
    ".PPTX",
  ],
} as const;

const uploadFile = async (file: File): Promise<string> => {
  const { data, error } = await workflowUploadPost({
    file: file as unknown as string,
  });

  if (error || !data?.shareFilePath) {
    throw new Error("File upload failed");
  }

  return data.shareFilePath;
};

export function FlowInputFormPanel({
  form,
}: {
  form: InputFormSchema | null;
}) {
  const { message } = useToast();
  const [multiValues, setMultiValues] = useState<Record<string, string[]>>({});
  const formDataRef = useRef<Record<string, FormFieldState>>({});
  const useAppleInputFontFix = isAppleMobileDevice();

  useEffect(() => {
    const items = Array.isArray(form?.value) ? form.value : [];
    formDataRef.current = items.reduce<Record<string, FormFieldState>>(
      (acc, item) => {
        acc[item.key] = {
          key: item.key,
          type: item.type,
          label: item.value,
          fileName: "",
          value: item.multiple ? [] : "",
        };
        return acc;
      },
      {},
    );
    setMultiValues({});
  }, [form]);

  const items = Array.isArray(form?.value) ? form.value : [];
  if (!form || !items.length) return null;

  const handleChange = (item: InputFormItem, value: FormFieldValue) => {
    formDataRef.current[item.key].value = value;
  };

  const updateFileName = (item: InputFormItem, fileName: string | string[]) => {
    formDataRef.current[item.key].fileName = Array.isArray(fileName)
      ? fileName.join(",")
      : fileName;
  };

  const handleUpload = async (item: InputFormItem, files: FileList | null) => {
    if (!files || !files.length) return;

    const list = Array.from(files);
    try {
      const results = await Promise.all(list.map((file) => uploadFile(file)));
      updateFileName(
        item,
        item.multiple ? list.map((file) => file.name) : list[0].name,
      );
      handleChange(item, item.multiple ? results : results[0]);
    } catch {
      message({
        variant: "error",
        description: "文件上传失败",
      });
    }
  };

  const dispatchFormEvent = (data: Record<string, unknown>, msg: string) => {
    document.dispatchEvent(
      new CustomEvent("inputFormEvent", {
        detail: {
          data,
          msg,
        },
      }),
    );
  };

  const submit = () => {
    const valuesObject: Record<string, unknown> = {};
    let stringObject = "";
    const errors: string[] = [];

    items.forEach((item) => {
      const fieldData = formDataRef.current[item.key];
      const currentValue = fieldData?.value ?? (item.multiple ? [] : "");
      const hasValue = Array.isArray(currentValue)
        ? currentValue.length > 0
        : Boolean(String(currentValue || "").trim());

      if (item.required && !hasValue) {
        errors.push(`${item.value}不能为空`);
      }

      valuesObject[item.key] = currentValue;
      stringObject += `${item.value}:${
        item.type === "file"
          ? fieldData.fileName
          : Array.isArray(currentValue)
            ? currentValue.join(",")
            : String(currentValue || "")
      }\n`;
    });

    if (errors.length) {
      message({
        variant: "warning",
        description: errors.join("\n"),
      });
      return;
    }

    dispatchFormEvent(valuesObject, stringObject);
  };

  return (
    <div className="mx-3 rounded-xl mb-1 bg-background px-4 py-3 shadow-[0_2px_16px_0_rgba(96,119,170,0.12)]">
      <div className="space-y-3">
        {items.map((item) => {
          const options = Array.isArray(item.options) ? item.options : [];
          const acceptKey = (item.file_type || "ALL").toUpperCase() as keyof typeof FILE_TYPES;
          return (
            <div
              key={item.key}
              className="space-y-2 text-sm text-[#1F2532]"
            >
              <div className="flex items-center gap-2 text-[13px] font-medium">
                {item.required ? (
                  <span className="text-destructive">*</span>
                ) : null}
                {item.value}
              </div>

              {item.type === "text" ? (
                <textarea
                  className={cn(
                    "w-full rounded-lg border border-black/10 bg-[#F7F9FC] px-3 py-2 outline-none focus:border-[#7AA2FF]",
                    useAppleInputFontFix ? "text-base md:text-sm" : "text-sm",
                  )}
                  onChange={(event: ChangeEvent<HTMLTextAreaElement>) => {
                    handleChange(item, event.target.value);
                  }}
                  rows={3}
                />
              ) : null}

              {item.type === "select" && !item.multiple ? (
                <Select
                  onValueChange={(value) => {
                    handleChange(item, value);
                  }}
                >
                  <SelectTrigger className="bg-background">
                    <SelectValue placeholder="请选择" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {options.map((option) => {
                        const optionValue =
                          option.value || option.label || option.text;
                        return (
                          <SelectItem
                            key={`${item.key}-${option.id ?? optionValue}`}
                            value={optionValue || ""}
                          >
                            {option.label || option.text || optionValue}
                          </SelectItem>
                        );
                      })}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : null}

              {item.type === "select" && item.multiple ? (
                <div className="rounded-lg bg-background p-3">
                  <div className="space-y-2">
                    {options.map((option) => {
                      const optionValue =
                        option.value || option.label || option.text || "";
                      const checked = (multiValues[item.key] || []).includes(
                        optionValue,
                      );

                      return (
                        <label
                          className="flex cursor-pointer items-center gap-2 text-sm"
                          key={`${item.key}-${option.id ?? optionValue}`}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(nextChecked) => {
                              const previousValues = multiValues[item.key] || [];
                              const nextValues = nextChecked
                                ? [...previousValues, optionValue]
                                : previousValues.filter(
                                    (currentValue) => currentValue !== optionValue,
                                  );

                              setMultiValues((prev) => ({
                                ...prev,
                                [item.key]: nextValues,
                              }));
                              handleChange(item, nextValues);
                            }}
                          />
                          <span className="mb-[2px]">
                            {option.label || option.text || optionValue}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {item.type === "file" ? (
                <label className="flex flex-col gap-2 rounded-lg border border-dashed border-[#CBD5FF] bg-[#F7F9FF] px-3 py-2 text-xs text-[#4B5565]">
                  <span>上传文件</span>
                  <input
                    accept={(FILE_TYPES[acceptKey] || FILE_TYPES.ALL).join(",")}
                    multiple={item.multiple}
                    onChange={(event) => {
                      void handleUpload(item, event.target.files);
                    }}
                    type="file"
                  />
                </label>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex justify-end">
        <Button
          onClick={() => {
            submit();
          }}
          type="button"
        >
          开始
        </Button>
      </div>
    </div>
  );
}
