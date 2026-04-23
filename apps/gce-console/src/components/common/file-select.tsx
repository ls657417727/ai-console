import { FileIcon, type FileType } from "@/components/bs-icons/file";
import { cn, truncateString } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@radix-ui/react-dropdown-menu";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type FileSelectOption = {
  label: string;
  value: string;
};

type FileSelectProps = {
  files: FileSelectOption[];
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  disabled?: boolean;
};

const SUPPORTED_FILE_TYPES: readonly FileType[] = [
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "md",
  "html",
  "txt",
  "json",
  "jpg",
  "jpeg",
  "png",
  "bmp",
  "csv",
  "xls",
  "xlsx",
] as const;

const resolveFileType = (filename: string): FileType => {
  const ext = filename.split(".").pop()?.toLowerCase() as FileType | undefined;
  return ext && SUPPORTED_FILE_TYPES.includes(ext) ? ext : "txt";
};

export default function FileSelect({
  files,
  value,
  onChange,
  placeholder = "",
  searchPlaceholder = "",
  className,
  triggerClassName,
  contentClassName,
  disabled = false,
}: FileSelectProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isDropdownOpen) {
      searchInputRef.current?.focus({ preventScroll: true });
    }
  }, [isDropdownOpen]);

  const selectedFile = useMemo(
    () => files.find((file) => file.value === value),
    [files, value]
  );

  const filteredFiles = useMemo(() => {
    const nextSearch = searchTerm.toLowerCase();
    return files.filter((file) => file.label.toLowerCase().includes(nextSearch));
  }, [files, searchTerm]);

  const handleSelect = useCallback((nextValue: string) => {
    onChange(nextValue);
    setSearchTerm("");
    setIsDropdownOpen(false);
  }, [onChange]);


  const handleOpenChange = (open: boolean) => {
    if (disabled) return;
    setIsDropdownOpen(open);
    if (!open) {
      setSearchTerm("");
    }
  };

  return (
    <div className={cn("relative", className)}>
      <DropdownMenu open={isDropdownOpen} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger asChild>
          <div
            className={cn(
              "flex items-center gap-2 max-w-[480px] px-3 py-2 text-sm rounded-sm border border-gray-200 bg-white cursor-pointer transition-colors duration-150 hover:border-blue-200 hover:bg-blue-50/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/60",
              isDropdownOpen ? "ring-2 ring-blue-200" : "",
              disabled ? "pointer-events-none opacity-60" : "",
              triggerClassName
            )}
            aria-disabled={disabled}
            aria-expanded={isDropdownOpen}
            aria-haspopup="listbox"
          >
            {value && selectedFile ? (
              <>
                <FileIcon
                  type={resolveFileType(selectedFile.label)}
                  className="size-[30px] min-w-[30px]"
                />
                <div className="truncate">{selectedFile.label}</div>
              </>
            ) : (
              <span>{placeholder}</span>
            )}
            {isDropdownOpen ? (
              <ChevronUp className="ml-2 h-4 w-4 text-blue-500/70" />
            ) : (
              <ChevronDown className="ml-2 h-4 w-4 text-gray-500/70" />
            )}
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          className={cn(
            "w-[320px] rounded-sm border border-gray-200/90 bg-white/95 shadow-xl p-0 z-[100] backdrop-blur-sm",
            contentClassName
          )}
          align="start"
          sideOffset={5}
          style={{ zIndex: 9999 }}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <div className="p-2 border-b border-gray-200/80 bg-gray-50/60">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-blue-500/80" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={searchPlaceholder}
                className="w-full pl-9 pr-3 py-2 text-sm bg-white rounded-sm outline-none ring-1 ring-gray-200 transition focus:ring-2 focus:ring-blue-400/80 focus:border-blue-200"
                value={searchTerm}
                onChange={(event) => {
                  event.stopPropagation();
                  setSearchTerm(event.target.value);
                }}
                onKeyDown={(event) => {
                  event.stopPropagation();
                  if (event.key === "Escape") {
                    setIsDropdownOpen(false);
                  }
                }}
                onClick={(event) => event.stopPropagation()}
              />
            </div>
          </div>
          <div className="max-h-[300px] overflow-y-auto">
            {filteredFiles.length === 0 ? (
              <div className="px-4 py-8 text-sm text-gray-500 text-center">暂无匹配文件</div>
            ) : (
              filteredFiles.map((file) => (
                <DropdownMenuItem
                  key={file.value}
                  onSelect={() => handleSelect(file.value)}
                  className="group cursor-pointer hover:bg-blue-50/70 px-3 py-2 relative transition-colors"
                >
                  <div className="flex items-center gap-3 w-full h-full">
                    <FileIcon
                      type={resolveFileType(file.label)}
                      className="size-[30px] min-w-[30px] text-current"
                    />
                    <span className="flex-1 min-w-0 truncate text-sm text-gray-800">
                      {truncateString(file.label, 35)}
                    </span>
                    {file.value === value && (
                      <div className="w-5 h-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-[10px] font-semibold shadow-sm">
                        ✓
                      </div>
                    )}
                  </div>
                </DropdownMenuItem>
              ))
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
