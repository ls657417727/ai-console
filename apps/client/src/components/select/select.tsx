import React from "react"
import { Input, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@gce/ui";
import { useTranslation } from "react-i18next";
import EmptyComp from "../common/empty-comp";
import InputClear from "@gce/ui/custom/input-clear";
import { SearchInput } from "../common/input-search";
interface SelectSearchProps {
  name?: string,
  value: any,
  close?: boolean,
  disabled?: boolean,
  options?: { label: string, value: string }[],
  showSearch?: boolean;
  placeholder?: string;
  inputPlaceholder?: string;
  /**下拉关闭打开事件 */
  onOpenChange?: (open: boolean) => void,
  /**下拉框事件值，需要外部处理下拉数据 */
  onValueChange?: (value: string) => void,
  /**搜索框事件，需要外部处理下拉数据 */
  onInputChange?: (value: React.ChangeEvent<HTMLInputElement>) => void,
  selectClass?: string,
  contentClass?: string,
  children?: React.ReactNode
}
/*示例
<SelectComp value={value || ""} onValueChange={(val) => handleInputChange(field.key, val)}>
          {field.options?.map((option, index) => (
            <SelectItem key={index} value={String(option.value)}>
              {option.label}
            </SelectItem>
          ))}
</SelectComp>

<SelectComp name='sys'
    close
    placeholder={t('page.system.menu.sys')} value={form.sys}
    options={[
      { value: '1', label: '地心引擎' },
      { value: '2', label: '地心引擎2' },
    ]} onValueChange={(val) => setForm((preValue) => ({ ...preValue, sys: val }))}></SelectComp>
*/
/**单选下拉 */
const _Select: React.FC<SelectSearchProps> = ({
  name = '',
  value,
  options = [],
  placeholder = '',
  onOpenChange,
  onValueChange,
  onInputChange,
  showSearch = false,
  inputPlaceholder = '',
  selectClass = '',
  contentClass = '',
  close = false,
  disabled = false,
  children
}) => {
  const { t } = useTranslation()
  return <Select name={name} value={value} disabled={disabled} onOpenChange={(open) => onOpenChange?.(open)} onValueChange={(v: string) => onValueChange?.(v)}>
    <div className="relative group">
      <SelectTrigger className={`${selectClass}`}>
        <SelectValue placeholder={placeholder || t('common.pleaseSelect')} />
      </SelectTrigger>
      {close && <InputClear className="group-hover:opacity-100 opacity-0" value={value} onClick={() => { onValueChange?.('') }}></InputClear>}
    </div>
    <SelectContent className={contentClass}>
      {showSearch && <SearchInput inputClassName="h-8 mb-2 dark:border-gray-700" placeholder={inputPlaceholder || t('common.pleaseInput')}
        onChange={(e) => { onInputChange?.(e) }} onKeyDown={e => e.stopPropagation()} iconClassName="w-4 h-4" />
      }
      <SelectGroup>
        {children}
        {options.map(el => (
          <SelectItem key={el.value} value={el.value}>{el.label}</SelectItem>
        ))}
        {(options.length === 0 && !children) &&
          <div className="w-full text-xs flex justify-center items-center">
            <EmptyComp size={40}></EmptyComp>
          </div>
        }
      </SelectGroup>
    </SelectContent>
  </Select>
}
const SelectComp = React.memo(_Select)
export default SelectComp
