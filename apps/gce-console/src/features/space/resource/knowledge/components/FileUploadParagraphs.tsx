import { LoadingIcon } from "@/components/bs-icons/loading";
import { previewFileSplitApi } from "../api";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useAuth } from "@/context/auth-provider";

const FileUploadParagraphs = forwardRef(function ({ open = false, change, onChange }: any, ref) {
    const { activeSpace } = useAuth();
    const paramsRef = useRef<any>(null)
    const [loading, setLoading] = useState(false)

    const [fileValue, setFileValue] = useState('')
    const fileValueRef = useRef('')
    const allFilesRef = useRef<Array<{ label: string; value: string }>>([])
    const [files, setFiles] = useState<Array<{ label: string; value: string }>>([])

    const fileCachesRef = useRef<Record<string, boolean>>({})

    useEffect(() => {
        if (!open) {
            fileValueRef.current = ''
            fileCachesRef.current = {}
        }
    }, [open])

    useImperativeHandle(ref, () => ({
        load(data: any, files: any[]) {
            paramsRef.current = data
            fileCachesRef.current = {}

            allFilesRef.current = files.map(el => ({
                label: el.name,
                value: el.file_path
            }))
            setFiles([...allFilesRef.current])

            loadchunks(fileValueRef.current || files[0].file_path) // default first 
        }
    }))

    const [paragraphs, setParagraphs] = useState<any>([])
    const [previewFileUrl, setFileUrl] = useState('')
    const [isUns, setIsUns] = useState(false)
    const [partitions, setPartitions] = useState<any>([])

    const loadchunks = async (fileValue: string) => {
        if (!fileValue) return;
        setLoading(true);
        setFileValue(fileValue);
        fileValueRef.current = fileValue;

        // 调用 SSE 版本的接口，传入参数和事件回调
        const cancelFn = previewFileSplitApi(
            { ...paramsRef.current, space_id: activeSpace?.id, file_path: fileValue, cache: !!fileCachesRef.current[fileValue] },
            (eventType, data) => {
                switch (eventType) {
                    case 'processing':
                        // 处理中：保持 loading 状态（无需额外操作，已设置 setLoading(true)）
                        break;
                    case 'completed':
                        // 解析完成：处理结果（与原 .then() 逻辑一致）
                        setLoading(false);
                        setParagraphs(data.chunks); // data 对应原 res
                        setFileUrl(data.file_url);
                        setIsUns(data.parse_type === 'uns');
                        setPartitions(data.partitions);
                        fileCachesRef.current[fileValue] = true; // 缓存标记
                        break;
                    case 'error':
                        // 解析错误：关闭 loading 并处理错误
                        setLoading(false);
                        console.error('File parse failed:', data.code, data.message);
                        break;
                    case 'canceled':
                        // 被新请求取消：关闭 loading
                        setLoading(false);
                        break;
                }
            }
        );
    };

    const handleSelectSearch = (e: any) => {
        const value = e.target.value
        if (!value) return setFiles([...allFilesRef.current])
        // 按label查找
        const res = allFilesRef.current.filter(el => el.label.indexOf(value) !== -1 || el.value === fileValue)
        setFiles(res)
    }

    const handleReload = () => {
        setLoading(true)
        onChange(false)
        fileCachesRef.current = {}
    }

    if (!open) return null

    if (loading) return (
        <div className="absolute left-0 top-0 z-10 flex h-full w-full items-center justify-center bg-[rgba(255,255,255,0.6)] dark:bg-blur-shared">
            <LoadingIcon />
        </div>
    )

    return null

});

export default FileUploadParagraphs
