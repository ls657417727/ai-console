// @ts-nocheck
import { Button, Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, Label, Table, TableBody, TableCell, TableHead, TableRow } from "@gce/ui";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import * as XLSX from 'xlsx';
import { CircleMinus } from "lucide-react";

import Upload from "@/components/upload";
import { useToast } from "@/hooks/use-toast";
import { downloadFile } from "@/lib/utils";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { getQaExportTemplate, getQaFilePreview, postImportQaFile, uploadFileApi } from "../api";
import { checkSassUrl } from "./FileView";
import { useAuth } from "@/context/auth-provider";

type SimilarityProblemModalHandle = {
  open: () => void;
};

type SimilarityProblemModalProps = {
  questions: string[];
};

// 添加&编辑qa
const SimilarityProblemModal = forwardRef<SimilarityProblemModalHandle, SimilarityProblemModalProps>(function ({ questions }, ref) {
  const { t } = useTranslation('knowledge');
  const [open, setOpen] = useState(false);

  useImperativeHandle(ref, () => ({
    open() {
      setOpen(true);
    },
  }));

  const close = () => {
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={(bln: boolean) => bln ? setOpen(bln) : close()}>
      <DialogContent className="sm:max-w-[625px]">
        <DialogHeader>
          <DialogTitle>相似问题</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 py-2 max-h-[36vh] overflow-y-auto">
          <Table>
            <TableRow>
              <TableHead>相似问题（仅显示前十条）</TableHead>
            </TableRow>
            <TableBody>
              {(questions || []).slice(0, 10).map((el, index) => {
                return (
                  <TableRow key={index}>
                    <TableCell className="font-medium">
                      {el}
                    </TableCell>
                  </TableRow>
                )
              })
              }
            </TableBody>
          </Table>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" className="px-11">
              {t('confirm')}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
});

type QaTableProps = {
  dataList: any[];
};

function QaTable({ dataList }: QaTableProps) {
  const { t } = useTranslation('knowledge');
  const { message } = useToast();
  const similarityQuestions = useRef<SimilarityProblemModalHandle | null>(null);
  const [questions, setQuestions] = useState<string[]>([]);
  const resolveAnswers = (raw: any) => {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        return [raw];
      }
    }
    if (raw === undefined || raw === null) return [];
    return [String(raw)];
  };
  return (
    <div>
      <Table>
        <TableRow>
          <TableHead>{t('question')}</TableHead>
          <TableHead>{t('answer')}</TableHead>
          <TableHead className="">{t('similarQuestions')}</TableHead>
        </TableRow>
        <TableBody>
          {dataList.map((el, index) => {
            const nextQuestions = Array.isArray(el.questions) ? el.questions.filter(item => !!item) : (el.questions ? [el.questions] : []);
            const mainQuestion = nextQuestions.shift() || '';
            const answers = resolveAnswers(el.answers);
            const answer = answers[0] || '';
            const hasSimilarQuestions = nextQuestions.length > 0;
            return (
              <TableRow key={index}>
                <TableCell className="font-medium">
                  {mainQuestion}
                </TableCell>
                <TableCell className="font-medium">
                  {answer}
                </TableCell>
                <TableCell className={`font-medium ${hasSimilarQuestions ? 'text-primary' : 'text-muted-foreground'}`}>
                  <Button
                    variant="link"
                    disabled={!hasSimilarQuestions}
                    className={`px-1 ${hasSimilarQuestions ? '' : 'text-muted-foreground opacity-50 cursor-not-allowed'}`}
                    onClick={() => {
                      if (!nextQuestions.length) {
                        return message({
                          variant: 'warning',
                          description: '暂无相似问题'
                        });
                      }
                      setQuestions(nextQuestions);
                      //打开相似问题预览窗口
                      similarityQuestions.current?.open();
                    }}
                  >
                    {t('view')}
                  </Button>
                </TableCell>
              </TableRow>
            )
          })
          }
          <SimilarityProblemModal ref={similarityQuestions} questions={questions} />
        </TableBody>
      </Table>
    </div>
  );
}

// Excel校验函数
const excelPreCheck = async (file: File) => {
  return new Promise((resolve) => {
    // 检查是否是Excel文件
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls'].includes(ext)) {
      return { valid: false, message: '请上传xlsx、xls类型的文件' }; // 非Excel文件跳过校验
    }

    const reader = new FileReader();

    reader.onload = (e: ProgressEvent<FileReader>) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });

        if (jsonData.length === 0) {
          resolve({ valid: false, message: 'Excel文件为空' });
          return;
        }

        const headers = jsonData[0].map(header => header?.toString().toLowerCase().trim());
        const requiredColumns = ['问题', '答案'];
        const missingColumns = requiredColumns.filter(
          col => !headers.includes(col.toLowerCase())
        );

        if (missingColumns.length > 0) {
          resolve({
            valid: false,
            message: `缺少必要列: ${missingColumns.join(', ')}`
          });
        } else {
          resolve({ valid: true });
        }
      } catch (error) {
        resolve({ valid: false, message: 'Excel文件解析失败' });
      }
    };

    reader.onerror = () => {
      resolve({ valid: false, message: '文件读取失败' });
    };

    reader.readAsArrayBuffer(file);
  });
};

const EMPTY_FILE_PREVIEW_TEXT = '当前文件数据为空';
const EMPTY_FILE_SUBMIT_TEXT = '存在空数据文件，请检查';

export type ImportQaHandle = {
  open: () => void;
};

type ImportQaProps = {
  knowlageId: string | number;
  onChange: () => void;
};

// 导入Qa
export const ImportQa = forwardRef<ImportQaHandle, ImportQaProps>(function ({ knowlageId, onChange }, ref) {
  const { t } = useTranslation('knowledge');
  const { activeSpace } = useAuth();
  const { message } = useToast();
  const [open, setOpen] = useState(false);
  const [saveLoad, setSaveLoad] = useState(false);
  const [dataList, setDataList] = useState([]);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewMap, setPreviewMap] = useState<Record<string, any[]>>({});
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preCheckEmptyHint, setPreCheckEmptyHint] = useState(false);
  const [error, setError] = useState({
    fileUrl: false,
  });

  useImperativeHandle(ref, () => ({
    open() {
      setOpen(true);
      setError({
        fileUrl: false,
      });
      setDataList([]);
      setUploadedFiles([]);
      setActiveIndex(0);
      setPreviewMap({});
      setPreCheckEmptyHint(false);
    }
  }));

  const close = () => {
    setOpen(false);
    setPreCheckEmptyHint(false);
    setError({
      fileUrl: false,
    });
  };

  const resolveUploadFilePath = (res: any) => {
    if (!res) return '';
    if (typeof res === 'string') return res;
    const candidates = [
      res?.shareFilePath,
      res?.sharefilepath,
      res?.data?.shareFilePath,
      res?.data?.sharefilepath,
      res?.share_file_path,
      res?.data?.share_file_path,
      res?.file_path,
      res?.filePath,
      res?.data?.file_path,
      res?.data?.filePath,
      res?.object_name,
      res?.objectName,
      res?.data?.object_name,
      res?.data?.objectName,
    ];
    return candidates.find((value) => typeof value === 'string' && value.length > 0) || '';
  };

  const getActiveFile = () => {
    if (!uploadedFiles.length) return undefined;
    return uploadedFiles[Math.max(0, Math.min(activeIndex, uploadedFiles.length - 1))];
  };

  const loadPreview = async (fileItem: any) => {
    if (!fileItem?.url) return;
    setPreviewLoading(true);
    const res = await captureAndAlertRequestErrorHoc(getQaFilePreview(Number(knowlageId), {
      // 最多预览10条
      size: 10,
      url: fileItem.url,
    }, activeSpace?.id));
    setPreviewLoading(false);
    if (!res) return;
    const { result } = res as any;
    setPreviewMap((prev) => ({
      ...prev,
      [fileItem.id]: result || [],
    }));
    setDataList(result || []);
  };

  const handleExcelPreCheck = async (file: File) => {
    const result: any = await excelPreCheck(file);
    const isEmptyFile = result?.valid === false && result?.message === 'Excel文件为空';
    setPreCheckEmptyHint(isEmptyFile);
    return result;
  };

  const handleSubmit = async () => {
    const hasUploading = uploadedFiles.some((item: any) => item.uploading);
    const readyFiles = uploadedFiles.filter((item: any) => item.url && !item.uploading);
    const isFileEmpty = !readyFiles.length;
    const errors = [] as string[];
    setError({
      fileUrl: isFileEmpty,
    });

    if (isFileEmpty) errors.push('待上传问题为空，请检查');
    if (hasUploading) errors.push('文件上传中，请稍后再试');
    if (errors.length > 0) {
      return message({
        variant: 'warning',
        description: errors
      });
    }

    setSaveLoad(true);
    const previewChecks = await Promise.all(readyFiles.map(async (item: any) => {
      const cachedRows = previewMap[item.id];
      if (cachedRows !== undefined) {
        return { item, rows: cachedRows as any[] | null, fromCache: true };
      }
      const previewRes = await captureAndAlertRequestErrorHoc(getQaFilePreview(Number(knowlageId), {
        size: 10,
        url: item.url,
      }, activeSpace?.id));
      if (!previewRes) {
        return { item, rows: null, fromCache: false };
      }
      const rows = Array.isArray((previewRes as any).result) ? (previewRes as any).result : [];
      return { item, rows, fromCache: false };
    }));

    const previewFailed = previewChecks.some((result) => result.rows === null);
    if (previewFailed) {
      setSaveLoad(false);
      return message({
        variant: 'warning',
        description: '文件预览校验失败，请稍后重试'
      });
    }

    const loadedPreviewMap = previewChecks.reduce((acc, result) => {
      if (!result.fromCache && Array.isArray(result.rows)) {
        acc[result.item.id] = result.rows;
      }
      return acc;
    }, {} as Record<string, any[]>);
    if (Object.keys(loadedPreviewMap).length > 0) {
      setPreviewMap((prev) => ({ ...prev, ...loadedPreviewMap }));
    }

    const emptyFiles = previewChecks
      .filter((result) => Array.isArray(result.rows) && result.rows.length === 0)
      .map((result) => result.item.name);
    if (emptyFiles.length > 0) {
      const filesText = emptyFiles.length > 3
        ? `${emptyFiles.slice(0, 3).join('、')} 等${emptyFiles.length}个文件`
        : emptyFiles.join('、');
      setSaveLoad(false);
      return message({
        variant: 'warning',
        description: [`${EMPTY_FILE_SUBMIT_TEXT}：${filesText}`]
      });
    }

    //提交
    const res = await captureAndAlertRequestErrorHoc(postImportQaFile(Number(knowlageId), {
      fileList: readyFiles.map((item: any) => item.url)
    }, activeSpace?.id));
    setSaveLoad(false);

    const errorLines = res?.errors?.[0] || [];
    if (errorLines.length) {
      message({ variant: 'warning', description: t('errorMsg', { value: errorLines.length }) });
    } else {
      message({ variant: 'success', description: t('successMsg') });
    }
    close();
    onChange();
  };

  const handleFileUploadSuccess = async (_filePath: string, _fileName: string, files: File[]) => {
    if (!files.length) {
      return;
    }
    setPreCheckEmptyHint(false);
    const incoming = files.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      file,
      uploading: true,
      url: '',
      error: '',
    }));
    const existingIds = new Set(uploadedFiles.map((item: any) => item.id));
    const nextFiles = incoming.filter((item) => !existingIds.has(item.id));
    if (!nextFiles.length) return;
    setUploadedFiles((prev: any[]) => [...prev, ...nextFiles]);
    if (uploadedFiles.length === 0) {
      setActiveIndex(0);
      setDataList([]);
    }

    nextFiles.forEach((item) => {
      uploadFileApi({
        fileKey: 'file',
        file: item.file,
        onFinish: (res: any) => {
          const url = resolveUploadFilePath(res);
          setUploadedFiles((prev: any[]) =>
            prev.map((f) =>
              f.id === item.id ? { ...f, url, uploading: false } : f
            )
          );
          const active = getActiveFile();
          if (!active || active.id === item.id) {
            setActiveIndex((prev) => (active ? prev : Math.max(0, prev)));
            if (url && !previewMap[item.id]) {
              loadPreview({ ...item, url });
            }
          }
        },
        onFail: (err: any) => {
          setUploadedFiles((prev: any[]) =>
            prev.map((f) =>
              f.id === item.id ? { ...f, uploading: false, error: err?.message || '上传失败' } : f
            )
          );
        },
      });
    });
  };

  useEffect(() => {
    const fileItem = getActiveFile();
    if (!fileItem) {
      setDataList([]);
      return;
    }
    const cached = previewMap[fileItem.id];
    if (cached !== undefined) {
      setDataList(cached);
      return;
    }
    if (fileItem.url && !fileItem.uploading && !fileItem.error) {
      loadPreview(fileItem);
    }
  }, [activeIndex, uploadedFiles, previewMap]);

  const handleDownloadTemplate = async () => {
    const template = await captureAndAlertRequestErrorHoc(getQaExportTemplate());
    if (!template) return;
    const fileName = 'QA导入格式示例.xlsx';
    if (template instanceof Blob) {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(template);
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(link.href);
      return;
    }
    const fileUrl = template?.url || template?.file_path || template?.filePath || template?.file_list?.[0] || template?.fileList?.[0];
    if (!fileUrl) return;
    downloadFile(checkSassUrl(fileUrl), fileName);
  };

  const activeFile = getActiveFile();
  const hasPreviewLoaded = Boolean(activeFile?.id && Object.prototype.hasOwnProperty.call(previewMap, activeFile.id));
  const showEmptyPreviewHint = preCheckEmptyHint || (hasPreviewLoaded && dataList.length === 0);

  return (
    <Dialog open={open} onOpenChange={(bln: boolean) => bln ? setOpen(bln) : close()}>
      <DialogContent className="sm:max-w-[825px]">
        <DialogHeader>
          <DialogTitle>导入 QA</DialogTitle>
        </DialogHeader>
        <div>
          <div className="flex justify-between items-center">
            <label htmlFor="dataSetName" className="atai-label">
              <span className="text-red-500">*</span>请上传文件
            </label>
            <div className="flex gap-2 items-center">
              <Label>示例文件:</Label>
              <Button variant="link" className="px-1" onClick={handleDownloadTemplate}>
                QA导入格式示例.xlsx
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-4 py-2">
            <Upload
              filekey="file"
              multiple={true}
              hideFileList={true}
              accept={['xls', 'xlsx']}
              className={`${error.fileUrl ? 'border-red-400' : ''}`}
              onSuccess={(...args: any[]) => handleFileUploadSuccess(args[0], args[1], args[2] || [])}
              preCheck={handleExcelPreCheck}
            />
            {!!uploadedFiles.length && (
              <div className="flex flex-col gap-2">
                {uploadedFiles.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`flex justify-between items-center px-4 py-2 rounded-sm border ${idx === activeIndex ? 'border-primary bg-primary/5' : 'border-transparent'}`}
                  >
                    <button
                      type="button"
                      className="flex-1 text-left text-sm"
                      onClick={() => setActiveIndex(idx)}
                    >
                      <span className={`${item.error ? 'text-red-500' : item.uploading ? 'text-orange-500' : 'text-green-500'}`}>
                        {item.name}
                      </span>
                      {item.uploading && <span className="ml-2 text-xs text-muted-foreground">上传中...</span>}
                      {item.error && <span className="ml-2 text-xs text-red-500">{item.error}</span>}
                    </button>
                    <CircleMinus
                      size={14}
                      className="text-muted-foreground hover:text-red-500 cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setUploadedFiles((prev: any[]) => {
                          const removeIndex = prev.findIndex((f) => f.id === item.id);
                          const next = prev.filter((f) => f.id !== item.id);
                          if (removeIndex >= 0) {
                            let nextActive = activeIndex;
                            if (removeIndex === activeIndex) {
                              nextActive = Math.min(activeIndex, Math.max(0, next.length - 1));
                            } else if (removeIndex < activeIndex) {
                              nextActive = Math.max(0, activeIndex - 1);
                            }
                            setActiveIndex(nextActive);
                          }
                          return next;
                        });
                        setPreviewMap((prev) => {
                          const next = { ...prev };
                          delete next[item.id];
                          return next;
                        });
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div>
          <label htmlFor="dataSetName" className="atai-label">
            导入预览（仅显示前10条）
          </label>
          <div className="flex flex-col gap-4 py-2 max-h-[36vh] overflow-y-auto">
            {previewLoading ? (
              <div className="text-sm text-muted-foreground">预览加载中...</div>
            ) : dataList.length ? (
              <QaTable dataList={dataList} />
            ) : (
              <div className="text-sm text-muted-foreground">
                {showEmptyPreviewHint ? EMPTY_FILE_PREVIEW_TEXT : '请上传文件后查看预览'}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="px-11" type="button" onClick={close}>
              取消
            </Button>
          </DialogClose>
          <Button disabled={saveLoad || uploadedFiles.some((item: any) => item.uploading)} type="submit" className="px-11" onClick={handleSubmit}>
            {t('submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
})
