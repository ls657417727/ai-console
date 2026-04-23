import MultiSelect from "@/components/common/multi";
import { sysUserPageGet, type SysUserPageVO } from "@/servers";
import type { RequestResult } from "@/servers/request/request";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

type UserOption = {
    label: string
    value: string
}

type UsersSelectProps = {
    multiple?: boolean
    lockedValues?: string[]
    value?: UserOption[] | string[] | null
    disabled?: boolean
    onChange: (value: UserOption[] | string[] | null) => void
    children?: (reload: (page: number, name: string) => void) => ReactNode
}

const guardRequest = async <T,>(promise: Promise<RequestResult<T>>) => {
    const result = await promise
    if (result.error) throw result.error
    return result.data
}

export default function UsersSelect({
    multiple = false,
    lockedValues = [],
    value,
    disabled = false,
    onChange,
    children
}: UsersSelectProps) {

    const { t } = useTranslation('flow')
    const [options, setOptions] = useState<UserOption[]>([]);
    const originOptionsRef = useRef<SysUserPageVO[]>([])

    const pageRef = useRef(1)
    const reload = (page: number, name: string) => {
        guardRequest(sysUserPageGet({
            current: page,
            size: 40,
            name,
            queryType: '2'
        })).then((res) => {
            pageRef.current = page
            const list = res?.content ?? []
            originOptionsRef.current = list
            const opts = list
                .filter(el => !!el.id)
                .map(el => ({ label: el.name || el.username || el.id || '', value: el.id! }))
            setOptions(_ops => page > 1 ? [..._ops, ...opts] : opts)
        }).catch(() => {})
    }

    useEffect(() => {
        reload(1, '')
    }, [])

    // 加载更多
    const loadMore = (name: string) => {
        reload(pageRef.current + 1, name)
    }

    const normalizedValue: UserOption[] = Array.isArray(value)
        ? value.map((item) => {
            if (typeof item === 'string') {
                const option = options.find(op => op.value === item)
                return option ?? { label: item, value: item }
            }
            return item
        })
        : []

    return <MultiSelect
        contentClassName=" max-w-[630px]"
        multiple={multiple}
        value={normalizedValue}
        lockedValues={lockedValues}
        disabled={disabled}
        options={options}
        placeholder={t('system.selectUser')}
        searchPlaceholder={t('system.searchUser')}
        onChange={onChange}
        onLoad={() => reload(1, '')}
        onSearch={(val: string) => reload(1, val)}
        onScrollLoad={(val: string) => loadMore(val)}
    >
        {children?.(reload)}
    </MultiSelect>
};
