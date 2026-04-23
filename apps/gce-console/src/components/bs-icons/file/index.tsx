import SvgIcon from "@/components/common/svg-icon";
import React, { forwardRef } from "react";

export type FileType =
  | "pdf"
  | "doc"
  | "docx"
  | "ppt"
  | "pptx"
  | "md" | "html" | "txt" | "json"
  | "jpg"
  | "jpeg"
  | "png"
  | "bmp"
  | "csv"
  | "xls"
  | "xlsx";

const iconNames: Record<FileType, string> = {
  pdf: "pdf",
  txt: "txt",
  json: "txt",
  doc: "doc",
  docx: "docx",
  ppt: "ppt",
  pptx: "pptx",
  md: "txt",
  html: "txt",
  jpg: "image",
  jpeg: "image",
  png: "image",
  bmp: "image",
  csv: "csv",
  xls: "xls",
  xlsx: "xlsx",
};

interface FileIconProps extends React.PropsWithChildren<{
  className?: string;
  type: FileType;
}> {}

export const FileIcon = forwardRef<
  SVGSVGElement & { className: any },
  FileIconProps
>(({ className, type, ...props }, ref) => {
  const name = iconNames[type || "txt"];

  if (!name) {
    console.warn(`No icon found for type: ${type}`);
    return (
      <SvgIcon
        ref={ref}
        className={className}
        name="txt"
        {...props}
      />
    );
  }

  return (
    <SvgIcon
      ref={ref}
      className={className}
      name={name}
      {...props}
    />
  );
});
