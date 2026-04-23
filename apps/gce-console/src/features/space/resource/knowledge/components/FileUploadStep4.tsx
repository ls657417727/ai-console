// @ts-nocheck
import CardComponent from "@/features/space/build/flow/cardComponent";
import ProgressItem from "./knowledgeUploadComponent/ProgressItem";
import { Button } from "@gce/ui";
import { generateUUID } from "@/lib/flowCompatible";
import { createWorkflowApi, getLlmDefaultModel, readFileByLibDatabase } from "../api";
import { getWorkflowNodeTemplate } from "@/features/space/build/flow/workFlow";
import { useKnowledgeDetails } from "../useKnowledgeDetails";
import { captureAndAlertRequestErrorHoc } from "@/servers/request/request";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useAuth } from "@/context/auth-provider";
import { useTranslation } from "react-i18next";

type FileUploadStep4Props = {
    data: any[];
    kId: string | number;
    isAdjustMode?: boolean;
};

type UploadProgressFile = {
    id: string | number;
    fileId?: string | number;
    fileName: string;
    error: boolean;
    reason: string;
    progress: 'await' | 'end';
};

export default function FileUploadStep4({ data, kId }: FileUploadStep4Props) {
    const { t } = useTranslation('knowledge')
    const [finish, setFinish] = useState(true)
    const navigate = useNavigate()
    const router = useRouter()
    const { activeSpace } = useAuth()
    const kid = kId
    const finalId = kid ? String(kid).replace(/\D/g, '') : ''
    const numericId = Number(finalId)
    const hasValidId = Number.isFinite(numericId) && numericId > 0

    const [files, setFiles] = useState<UploadProgressFile[]>([])
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const isPollingRef = useRef(false);

    const normalizeFileName = (name: string) => name.toLowerCase().trim();
    const resolveDisplayName = (item: any) => item?.fileName ?? item?.file_name ?? item?.name ?? '';
    const resolveBackendId = (item: any) => item?.fileId ?? item?.file_id ?? item?.id;

    useEffect(() => {
        if (!Array.isArray(data) || data.length === 0) {
            setFiles([]);
            setFinish(true);
            return;
        }

        setFiles((prev) => {
            const prevById = new Map(prev.map((item) => [String(item.id), item]));
            const prevByName = new Map(prev.map((item) => [normalizeFileName(item.fileName), item]));

            return data.map((item, index) => {
                const backendId = resolveBackendId(item);
                const displayName = resolveDisplayName(item);
                const fallbackId = item?.id ?? `local-${index}`;
                const stableId = backendId ?? fallbackId;
                const previous =
                    prevById.get(String(stableId)) ??
                    prevByName.get(normalizeFileName(displayName));

                return {
                    id: stableId,
                    fileId: backendId ?? undefined,
                    fileName: displayName,
                    error: previous?.error ?? false,
                    reason: previous?.reason ?? '',
                    progress: previous?.progress ?? 'await'
                };
            });
        });
        setFinish(false);
    }, [data]);

    useEffect(() => {
        if (!hasValidId || files.length === 0) return;

        const pollFilesStatus = async () => {
            if (isPollingRef.current) return;
            isPollingRef.current = true;

            try {
                const res = await readFileByLibDatabase({
                    id: numericId,
                    page: 0,
                    pageSize: 0,
                }, activeSpace?.id);

                const responseFiles = Array.isArray(res?.data) ? res.data : [];
                const statusById = new Map<string, any>();
                const statusByName = new Map<string, any>();

                responseFiles.forEach((item) => {
                    const apiId = resolveBackendId(item);
                    const apiName = resolveDisplayName(item);
                    if (apiId !== undefined && apiId !== null) {
                        statusById.set(String(apiId), item);
                    }
                    if (apiName) {
                        statusByName.set(normalizeFileName(apiName), item);
                    }
                });

                setFiles((prev) =>
                    prev.map((file) => {
                        const matched =
                            (file.fileId !== undefined && file.fileId !== null
                                ? statusById.get(String(file.fileId))
                                : statusById.get(String(file.id))) ??
                            statusByName.get(normalizeFileName(file.fileName));

                        if (!matched) return file;

                        const matchedId = resolveBackendId(matched);
                        const nextStatus = Number(matched.status);

                        if (nextStatus === 2) {
                            return {
                                ...file,
                                fileId: file.fileId ?? matchedId ?? undefined,
                                progress: 'end',
                                error: false,
                                reason: ''
                            };
                        }

                        if (nextStatus === 3) {
                            return {
                                ...file,
                                fileId: file.fileId ?? matchedId ?? undefined,
                                progress: 'end',
                                error: true,
                                reason: matched.remark || t('parseFailed')
                            };
                        }

                        return {
                            ...file,
                            fileId: file.fileId ?? matchedId ?? undefined
                        };
                    })
                );
            } catch (e) {
                console.error('Polling error:', e);
            } finally {
                isPollingRef.current = false;
            }
        };

        pollFilesStatus();
        timerRef.current = setInterval(pollFilesStatus, 5000);

        return () => {
            if (timerRef.current) {
                clearInterval(timerRef.current);
                timerRef.current = null;
            }
        };
    }, [activeSpace?.id, hasValidId, numericId, files.length, t]);

    useEffect(() => {
        if (files.length === 0) {
            setFinish(true);
            return;
        }

        const allFinished = files.every((file) => file.progress === 'end');
        if (allFinished && timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
        }
        setFinish(allFinished);
    }, [files]);

    const [details] = useKnowledgeDetails(hasValidId ? [numericId] : [])

    const handleCreateFlow = async () => {
        const model = await getLlmDefaultModel()
        const flow = await getKnowledgeDefaultFlowTemplate(finalId, details[0]?.name || '', model.model_id, t)
        const res = await captureAndAlertRequestErrorHoc(createWorkflowApi(
            `${t('knowledgeQaFlowNamePrefix')}${generateUUID(5)}`,
            t('knowledgeQaFlowDescription'),
            "",
            flow,
            activeSpace?.id
        ))
        if (res?.id) {
            navigate({
                to: '/space/build/flow/$id',
                params: { id: String(res.id) },
            })
        }
    }

    return <div className={`max-w-[1400px] mx-auto px-20 pt-4 relative`}>
        <div className="flex gap-4">
            <div className="flex-1">
                <h1 className="text-3xl text-primary mt-2">
                    {finish ? t('docParseCompleted') : t('docParsePreparing')}
                </h1>
                <p className="text-base text-gray-500 mt-2">{t('docParseHint')}</p>
                <div className="overflow-y-auto mt-4 space-y-2 pb-10 max-h-[calc(100vh-400px)]">
                    {files.map(item => <ProgressItem analysis key={item.id} item={item} />)}
                </div>
                <div className="flex justify-end gap-4">
                    <Button onClick={() => router.history.back()}>
                        {t('backToKnowledgeBase')}
                    </Button>
                </div>
            </div>
            {finish && <div className="w-96 pt-24">
                <CardComponent
                    data={null}
                    type='assist'
                    title={t('buildKnowledgeQaAgent')}
                    description={(<p><p>{t('buildKnowledgeQaAgentDesc')}</p></p>)}
                    onClick={handleCreateFlow}
                ></CardComponent>
            </div>}
        </div>
    </div>
};

// 保持getKnowledgeDefaultFlowTemplate函数不变
const getKnowledgeDefaultFlowTemplate = async (kid, kname, modelId, t) => {
    const templates = await getWorkflowNodeTemplate()
    let startNode = null
    let inputNode = null
    let ragNode = null

    templates.forEach(node => {
        const nodeCopy = JSON.parse(JSON.stringify(node)); // 深拷贝节点

        if (node.type === 'start') {
            nodeCopy.id = `start_${generateUUID(5)}`;
            startNode = nodeCopy;
        } else if (node.type === 'input') {
            nodeCopy.id = `input_${generateUUID(5)}`;
            inputNode = nodeCopy;
        } else if (node.type === 'rag') {
            nodeCopy.id = `rag_${generateUUID(5)}`;
            ragNode = nodeCopy;
        }
    });

    ragNode.group_params.forEach(group => {
        group.params.forEach(param => {
            if (param.key === 'user_question') {
                param.value = [inputNode.id + ".user_input"];
                param.varZh = {
                    [inputNode.id + ".user_input"]: t('inputUserInput')
                };
            } else if (param.key === 'knowledge') {
                param.value.value = [
                    {
                        "key": Number(kid),
                        "label": kname
                    }
                ];
            } else if (param.key === 'user_prompt') {
                param.value = t('defaultRagPrompt', {
                    userQuestion: `{{#${ragNode.id}.user_question#}}`,
                    retrievedResult: `{{#${ragNode.id}.retrieved_result#}}`,
                });
                param.varZh = {
                    [`${ragNode.id}.user_question`]: "user_question",
                    [`${ragNode.id}.retrieved_result`]: "retrieved_result"
                };
            } else if (param.key === 'model_id') {
                param.value = modelId
            } else if (param.key === 'output_user_input') {
                param.value = [
                    {
                        "key": "output_user_input",
                        "label": "output_user_input"
                    }
                ]
            }
        });
    })

    return {
        data: {
            "edges": [
                {
                    "id": `xy-edge__${startNode.id}right_handle-${inputNode.id}left_handle`,
                    "type": "customEdge",
                    "source": startNode.id,
                    "target": inputNode.id,
                    "animated": true,
                    "sourceHandle": "right_handle",
                    "targetHandle": "left_handle"
                },
                {
                    "id": `xy-edge__${inputNode.id}right_handle-${ragNode.id}left_handle`,
                    "type": "customEdge",
                    "source": inputNode.id,
                    "target": ragNode.id,
                    "animated": true,
                    "sourceHandle": "right_handle",
                    "targetHandle": "left_handle"
                },
                {
                    "id": `xy-edge__${ragNode.id}right_handle-${inputNode.id}left_handle`,
                    "type": "customEdge",
                    "source": ragNode.id,
                    "target": inputNode.id,
                    "animated": true,
                    "sourceHandle": "right_handle",
                    "targetHandle": "left_handle"
                }
            ],
            "nodes": [
                {
                    "id": startNode.id,
                    "data": startNode,
                    "type": "flowNode",
                    "dragging": false,
                    "measured": {
                        "width": 334,
                        "height": 134
                    },
                    "position": {
                        "x": 469,
                        "y": 150
                    },
                    "selected": false
                },
                {
                    "id": inputNode.id,
                    "data": inputNode,
                    "type": "flowNode",
                    "dragging": false,
                    "measured": {
                        "width": 334,
                        "height": 150
                    },
                    "position": {
                        "x": 884,
                        "y": 149
                    },
                    "selected": false
                },
                {
                    "id": ragNode.id,
                    "data": ragNode,
                    "type": "flowNode",
                    "dragging": false,
                    "measured": {
                        "width": 334,
                        "height": 1162
                    },
                    "position": {
                        "x": 1328,
                        "y": 182
                    },
                    "selected": false
                }
            ],
            "viewport": {
                "x": 192,
                "y": -45,
                "zoom": 0.5
            }
        }
    }
}
