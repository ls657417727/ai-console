import { checkSassUrl, downloadFile } from "@/lib/utils";
import { WordIcon } from "@/components/bs-icons/office";
import { useTranslation } from "react-i18next";

type ChatFileProps = {
  fileName: string;
  filePath?: string;
};

export default function ChatFile({ fileName, filePath }: ChatFileProps) {
  const { t } = useTranslation('flow')

  // download file
  const handleDownloadFile = (path?: string) => {
    if (!path) return;
    downloadFile(checkSassUrl(path), fileName)
  }

  return <div
    className="mb-2 ml-2 flex w-52 cursor-pointer gap-2 rounded-sm border border-border bg-background-main-content px-4 py-2 shadow-sm transition-colors hover:bg-muted/50"
    onClick={() => handleDownloadFile(filePath)}
  >
    <div className="flex items-center"><WordIcon /></div>
    <div>
      <h1 className="text-sm font-bold">{fileName}</h1>
      <p className="mt-1 text-xs text-text-hint">{t('chat.clickDownload')}</p>
    </div>
  </div>
};
