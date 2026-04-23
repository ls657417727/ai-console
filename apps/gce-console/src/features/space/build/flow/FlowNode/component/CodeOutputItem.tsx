import { Button, Input, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@gce/ui";
import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslation } from 'react-i18next';
import type { NodeParamWithValue, ValidateRegistrar } from "./types";

type CodeOutputValueItem = {
  key: string;
  type: "str" | "list";
};

type CodeOutputItemProps = {
  item: CodeOutputValueItem;
  index: number;
  validate: boolean;
  sameKey: string;
  onUpdateItem: (index: number, item: CodeOutputValueItem) => void;
  onDeleteItem: (index: number) => void;
};

const Item = ({ item, index, validate, sameKey, onUpdateItem, onDeleteItem }: CodeOutputItemProps) => {
  const { t } = useTranslation('flow');

  const handleTypeChange = (newType: string) => {
    if (newType !== "str" && newType !== "list") return;
    onUpdateItem(index, { ...item, type: newType });
  };

  const handleKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdateItem(index, { ...item, key: e.target.value });
  };

  const [error, setError] = useState(false);
  useEffect(() => {
    if (!validate) return setError(false);
    if (item.key === '' || !/^[a-zA-Z0-9_]{1,50}$/.test(item.key)) {
      setError(true);
    } else {
      setError(false);
    }
  }, [validate])

  return (
    <div className="flex gap-1 items-center mb-1">
      {/* key */}
      <Input value={item.key} placeholder={t('parameterName')} onChange={handleKeyChange} className={`${(error || sameKey === item.key) && 'border-red-500'} h-8`} />
      {/* type */}
      <Select value={item.type} onValueChange={handleTypeChange}>
        <SelectTrigger className="max-w-32 w-24 h-8">
          <SelectValue placeholder={t('dataType')} />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectItem value="str">str</SelectItem>
            <SelectItem value="list">list</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
      <Trash2 onClick={() => onDeleteItem(index)} className="min-w-5 hover:text-red-600 cursor-pointer" />
    </div>
  );
};

type CodeOutputParam = NodeParamWithValue<CodeOutputValueItem[]>;

type CodeOutputProps = {
  nodeId: string;
  data: CodeOutputParam;
  onValidate: ValidateRegistrar;
  onChange: (value: CodeOutputValueItem[]) => void;
};

export default function CodeOutputItem({ nodeId: _nodeId, data, onValidate, onChange }: CodeOutputProps) {
  const { t } = useTranslation('flow');
  const [items, setItems] = useState<CodeOutputValueItem[]>(data.value);

  const handleAddItem = () => {
    setError(false)
    const newItem: CodeOutputValueItem = { key: '', type: 'str' };
    const newItems = [...items, newItem];
    setItems(newItems);
    onChange(newItems);
  };

  const handleUpdateItem = (index: number, newItem: CodeOutputValueItem) => {
    const newItems = items.map((item, i) => (i === index ? newItem : item));
    setItems(newItems);
    onChange(newItems);
  };

  const handleDeleteItem = (index: number) => {
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
    onChange(newItems);
  };

  const [error, setError] = useState(false)
  const [sameKey, setSameKey] = useState('')
  useEffect(() => {
    data.required && onValidate(() => {
      setError(false)
      setTimeout(() => {
        setError(true)
      }, 100);

      let msg = ''
      const map: Record<string, boolean> = {}
      items.some((item) => {
        if (item.key === '') {
          msg = t('variableNameCannotBeEmpty')
          return true
        } else if (!/^[a-zA-Z_][a-zA-Z0-9_]{1,50}$/.test(item.key)) {
          msg = t('variableNameInvalid')
          return true
        } else if (item.key.length > 50) {
          msg = t('variableNameTooLong')
          return true
        } else if (map[item.key]) {
          msg = t('variableNameDuplicate')
          setSameKey(item.key)
          return true
        } else {
          map[item.key] = true
          setSameKey('-')
        }
      })
      return msg || false
    })

    return () => onValidate(() => false)
  }, [data.value])

  return (
    <div className="nowheel max-h-80 overflow-y-auto">
      {items.map((item, index) => (
        <Item
          key={index}
          sameKey={sameKey}
          validate={error}
          item={item}
          index={index}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
        />
      ))}
      <Button onClick={handleAddItem} variant="outline" className="border-primary text-primary mt-2 h-8">
        {t('addNewParameter')}
      </Button>
    </div>
  );
}
