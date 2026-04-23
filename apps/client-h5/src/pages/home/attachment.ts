export const HOME_ATTACHMENT_EXTENSIONS = [
  "pdf",
  "txt",
  "docx",
  "pptx",
  "md",
  "xls",
  "xlsx",
  "doc",
  "ppt",
  "png",
  "jpg",
  "jpeg",
  "bmp",
] as const;

export const HOME_ATTACHMENT_ACCEPT = HOME_ATTACHMENT_EXTENSIONS
  .map((ext) => `.${ext}`)
  .join(",");

const HOME_ATTACHMENT_EXTENSION_SET = new Set<string>(HOME_ATTACHMENT_EXTENSIONS);

const getFileExtension = (fileName: string) => {
  const lastDotIndex = fileName.lastIndexOf(".");
  if (lastDotIndex < 0 || lastDotIndex === fileName.length - 1) return "";
  return fileName.slice(lastDotIndex + 1).toLowerCase();
};

export const splitAttachmentFileName = (fileName: string) => {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return { baseName: fileName, extension: "" };
  }

  return {
    baseName: fileName.slice(0, dotIndex),
    extension: fileName.slice(dotIndex),
  };
};

export const isSupportedHomeAttachmentFile = (file: File) => {
  const extension = getFileExtension(file.name);
  return HOME_ATTACHMENT_EXTENSION_SET.has(extension);
};
