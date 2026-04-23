import { TrashIcon } from "@/components/bs-icons";
import { SearchInput } from "@/components/common/input-search";
import { useToast } from "@/hooks/use-toast";
import { Checkbox, Input, Label, Popover, PopoverContent, PopoverTrigger } from "@gce/ui";
import { useConfirm } from "@/hooks/use-confirm";
import { useAuth } from "@/context/auth-provider";
import { AppNumType, AppType } from "../app";
import {
    agentSceneTagCreatePost,
    agentSceneTagDeletePost,
    agentSceneTagUpdatePost,
    assistantUpdatePost,
    workflowUpdateByFlowIdPost,
    type AgentSceneTagResponse,
    type AgentSceneTagSimpleResponse,
} from "@/servers";
import type { RequestResult } from "@/servers/request/request";
import { Plus, SquarePen } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

export enum UPDATETYPE {
    DELETELINK = 'deleteLink',
    CREATELINK = 'createLink',
    UPDATENAME = 'updateName',
    CREATELABEL = 'createLabel',
    DELETELABEL = 'deleteLabel'
}

type TagOption = {
    label: string
    value: number
    selected?: boolean
    edit?: boolean
}

type TagLike =
    | TagOption
    | AgentSceneTagResponse
    | AgentSceneTagSimpleResponse
    | { id: number; name: string }

type ResourceRef = {
    id: number | string
    type: AppType | AppNumType | number | string
}

type LabelSelectProps = {
    labels: TagLike[]
    all: TagLike[]
    children?: ReactNode
    renderTrigger?: (selectedTags: TagOption[]) => ReactNode
    resource: ResourceRef
    onUpdate: (payload: { type: UPDATETYPE; data: TagOption }) => void
}

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
    const result = await promise
    if (result.error) throw result.error
    return result.data
}

const normalizeTag = (tag: TagLike, isFromLabels = false): TagOption => {
    if ("label" in tag && "value" in tag) {
        return {
            label: tag.label,
            value: Number(tag.value),
            selected: tag.selected ?? false,
            edit: tag.edit ?? false
        }
    }
    if ("tagName" in tag) {
        return { label: tag.tagName, value: Number(tag.id), selected: false, edit: false }
    }
    if ("name" in tag) {
        // 如果来自 labels（已选标签），保留 selected 状态
        return { label: tag.name, value: Number(tag.id), selected: isFromLabels, edit: false }
    }
    return { label: "", value: 0, selected: false, edit: false }
}

export default function LabelSelect({
    labels,
    all,
    children,
    renderTrigger,
    resource,
    onUpdate
}: LabelSelectProps) {
    const [open, setOpen] = useState(false)
    const [data, setData] = useState<TagOption[]>([])
    const dataRef = useRef<TagOption[]>([])
    const { message } = useToast()
    const { t } = useTranslation('flow')
    const { confirm } = useConfirm()
    const { activeSpace } = useAuth()

    useEffect(() => {
        const allItems = all.map(tag => normalizeTag(tag, false))
        const selectedTags = labels.map(tag => normalizeTag(tag, true))
        const selectedMap = new Map(selectedTags.filter(t => t.selected).map(item => [item.value, item]))
        const newData = allItems.map(item => {
            if (dataRef.current.length) {
                // change name
                const oldItem = dataRef.current.find(l => l.value === item.value)
                return oldItem ? { ...oldItem, label: item.label, value: item.value } : item
            }
            return selectedMap.has(item.value) ? { ...item, selected: true } : item
        })
        dataRef.current = newData
        setData(newData)
    }, [all, labels])

    const handleEdit = (id: number) => {
        setData(pre => pre.map(d => ({ ...d, edit: d.value === id })))
    }

    const isAssistantType = (type: ResourceRef["type"]) => (
        type === AppType.ASSISTANT ||
        type === AppNumType.ASSISTANT ||
        type === 5 ||
        type === "assistant"
    )

    const isFlowType = (type: ResourceRef["type"]) => (
        type === AppType.FLOW ||
        type === AppNumType.FLOW ||
        type === 2 ||
        type === 10 ||
        type === "flow"
    )

    const isSkillType = (type: ResourceRef["type"]) => (
        type === AppType.SKILL ||
        type === AppNumType.SKILL ||
        type === 1 ||
        type === "skill"
    )

    const updateResourceTags = async (tagIds: number[]) => {
        const spaceId = activeSpace?.id
        if (!spaceId) {
            message({ title: t("prompt"), variant: "warning", description: t("tagUpdateNoSpace") })
            throw new Error("Missing active space.")
        }

        const resourceId = Number(resource.id)
        if (Number.isNaN(resourceId)) {
            message({ title: t("prompt"), variant: "warning", description: t("tagUpdateInvalidResourceId") })
            throw new Error("Invalid resource id.")
        }

        if (isAssistantType(resource.type)) {
            await guardRequest(assistantUpdatePost({
                spaceId,
                assistantId: resourceId,
                tags: tagIds
            }))
            return
        }

        if (isFlowType(resource.type) || isSkillType(resource.type)) {
            await guardRequest(workflowUpdateByFlowIdPost(resourceId, {
                spaceId,
                tags: tagIds
            }))
            return
        }
        message({ title: t("prompt"), variant: "warning", description: t("tagUpdateUnsupportedResourceType") })
        throw new Error("Unsupported resource type.")
    }

    const handleChecked = (id: number) => {
        setData(pre => {
            const newData = pre.map(d => d.value === id ? { ...d, selected: !d.selected } : d)
            dataRef.current = newData
            return newData
        })
    }

    const nameRef = useRef('')
    const handleChange = (e: ChangeEvent<HTMLInputElement>, id: number) => {
        nameRef.current = id ? (dataRef.current.find(d => d.value === id)?.label ?? '') : ''
        setData(pre => pre.map(d => d.value === id ? { ...d, label: e.target.value } : d))
    }

    const errorRestName = (preName: string, id: number) => { //错误发生回退初值
        preName
            ? setData(pre => pre.map(d => d.value === id ? { ...d, label: nameRef.current } : d))
            : setData(pre => pre.filter(d => d.value))
    }

    const handleSave = async (e: KeyboardEvent<HTMLInputElement>, id: number) => {
        if (e.key === 'Enter') {
            setData(pre => pre.map(d => d.value === id ? { ...d, edit: false } : d))
            const label = data.find(d => d.value === id)
            if (!label) return
            if (label.label.length > 10) {
                errorRestName(nameRef.current, id)
                return message({ title: t('prompt'), variant: 'warning', description: t('tag.labelMaxLength') })
            }
            try {
                const response = await guardRequest(agentSceneTagUpdatePost({ id, tagName: label.label }))
                setData(pre => {
                    const newData = pre.map(d => d.value === id ? { ...d, label: response?.tagName ?? label.label } : d)
                    dataRef.current = newData
                    return newData
                })
                onUpdate({
                    type: UPDATETYPE.UPDATENAME,
                    data: label
                })
                message({ title: t('prompt'), variant: 'success', description: t('updateSuccess') })
            } catch {
                errorRestName(nameRef.current, id)
            }
        }
    }

    const handleDelete = (label: TagOption) => {
        confirm({
            title: t('prompt'),
            desc: t('tag.confirmDeleteLabel', { label: label.label }),
            confirmText: t('confirm'),
            onOk: async () => {
                await guardRequest(agentSceneTagDeletePost({ tag_id: label.value }))
                onUpdate({
                    type: UPDATETYPE.DELETELABEL,
                    data: label
                })
                message({ title: t('prompt'), variant: 'success', description: t('deleteSuccess') })
            }
        })
    }

    const handleOpenChange = async (b: boolean) => {
        setOpen(b)
        setData(pre => pre.map(d => ({ ...d, edit: false })))

        // 当弹窗关闭时，保存选中的标签
        if (!b) {
            const selectedTags = dataRef.current.filter(item => item.selected)
            const tagIds = selectedTags.map(item => item.value)
            try {
                await updateResourceTags(tagIds)
                selectedTags.forEach(tag => {
                    onUpdate({
                        type: UPDATETYPE.CREATELINK,
                        data: tag
                    })
                })
            } catch {
                // 错误已由 updateResourceTags 处理
            }
        }
    }

    const [keyword, setKeyword] = useState('')
    const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
        const key = e.target.value
        setKeyword(key)
        const newData = dataRef.current.filter(d => d.label.toUpperCase().includes(key.toUpperCase()))
        setData(newData)
    }

    const handleAdd = () => {
        if (keyword.length > 10) {
            return message({ title: t('prompt'), variant: 'warning', description: t('tag.labelMaxLength') })
        }
        void guardRequest(agentSceneTagCreatePost({ tag_name: keyword })).then((res) => {
            if (!res?.id) return
            const addItem: TagOption = { label: res.tagName, value: res.id, edit: false, selected: false }
            dataRef.current = [addItem, ...dataRef.current]
            setData([addItem])
            onUpdate({
                type: UPDATETYPE.CREATELABEL,
                data: addItem
            })
        }).catch(() => {})
    }

    const showAdd = useMemo(() => {
        if (data.length === 1 && data[0].label === keyword) {
            return false
        }
        return true
    }, [data])

    // 获取已选中的标签
    const selectedTags = useMemo(() => data.filter(d => d.selected), [data])

    return <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
            {renderTrigger ? renderTrigger(selectedTags) : children}
        </PopoverTrigger>
        <PopoverContent className="z-[9999]" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}>
            <div>
                <SearchInput placeholder={t('chat.searchLabels')} value={keyword} onChange={handleSearch} className="w-[240px]"
                    onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                        if (e.key === 'Enter') {
                            (!data.length) ? handleAdd() : null
                        }
                    }} />
            </div>
            <div className="mt-4 h-[200px] overflow-y-auto">
                {data.map(d => <div className="flex group justify-between h-8 rounded-sm px-2 hover:bg-[#EBF0FF] dark:hover:bg-gray-700">
                    <div className="flex place-items-center space-x-2">
                        <Checkbox id={`${d.value}`} checked={d.selected} onCheckedChange={() => handleChecked(d.value)} />
                        {
                            d.edit
                                ? <Input autoFocus className="h-6" type="text" value={d.label || ''}
                                    onChange={(e: ChangeEvent<HTMLInputElement>) => handleChange(e, d.value)}
                                    onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => handleSave(e, d.value)} />
                                : <Label htmlFor={`${d.value}`} className="cursor-pointer">{d.label}</Label>
                        }
                    </div>
                    <div className="flex place-items-center gap-2 opacity-0 group-hover:opacity-100">
                        <button type="button" onClick={() => handleEdit(d.value)} className="flex items-center">
                            <SquarePen className="size-4 cursor-pointer text-muted-foreground" />
                        </button>
                        <button type="button" onClick={() => handleDelete(d)} className="flex items-center">
                            <TrashIcon className="cursor-pointer text-muted-foreground" />
                        </button>
                    </div>
                </div>)}
                {(keyword && showAdd) && <div onClick={handleAdd}
                    className="flex group items-center h-8 rounded-sm bg-[#EBF0FF] dark:bg-gray-700 cursor-pointer">
                    <Plus className="mx-2 text-[#727C8F]" />
                    <span>{t('create')}”{keyword}”</span>
                </div>}
            </div>
        </PopoverContent>
    </Popover>
}
