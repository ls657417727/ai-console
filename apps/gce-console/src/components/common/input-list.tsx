import { generateUUID } from "@/lib/flowCompatible";
import { cn } from "@/lib/utils";
import { Input } from "@gce/ui";
import { CircleMinus, CirclePlus } from "lucide-react";
import React from "react";

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value" | "defaultValue"> {
  boxClassName?: string;    // 外层容器的 className
  showCount?: boolean;
}

type InputItem = {
  key: string;
  value: string;
};

type InputListValue = string[] | InputItem[];

const normalizeInputs = (
  values: InputListValue,
  dict: boolean,
  previous: InputItem[] = []
): InputItem[] => {
  if (dict) {
    return (values as InputItem[]).map((item) => ({
      key: item.key || generateUUID(6),
      value: item.value ?? "",
    }));
  }
  return (values as string[]).map((val, index) => {
    const prev = previous[index];
    return prev && prev.value === val
      ? prev
      : { key: generateUUID(6), value: val };
  });
};

const InputList = React.forwardRef<HTMLDivElement, InputProps & {
  rules?: any[],
  dict?: boolean, // value 数据结构类型
  value?: InputListValue,
  inputClassName?: string,
  className?: string,
  defaultValue?: InputListValue,
  onChange?: (values: InputListValue) => void
}>(
  ({ rules = [], className, dict = false, inputClassName, value = [], defaultValue = [], ...props }, ref) => {
    // 初始化 inputs 状态，为每个值分配唯一 ID
    const [inputs, setInputs] = React.useState<InputItem[]>(() =>
      normalizeInputs(value, dict)
    );

    React.useEffect(() => {
      if (dict) return
      setInputs((prev) => normalizeInputs(value, false, prev));
    }, [dict, value]); // 依赖项中包含 value，确保外部 value 更新时同步更新

    const emitChange = (newInputs: InputItem[]) => {
      const payload = dict ? newInputs : newInputs.map((input) => input.value);
      props.onChange?.(payload);
    };

    const handleChange = (newValue: string, id: string, index: number) => {
      let newInputs = inputs.map(input =>
        input.key === id ? { ...input, value: newValue } : input
      );
      // push
      if (index === newInputs.length - 1) {
        newInputs = ([...newInputs, { key: generateUUID(6), value: '' }]);
      }
      setInputs(newInputs);
      emitChange(newInputs);
    };

    // delete input
    const handleRemoveInput = (id: string) => {
      const newInputs = inputs.filter(input => input.key !== id);
      setInputs(newInputs);
      emitChange(newInputs);
    };

    return <div className={cn('', className)}>
      {
        inputs.map((item, index) => (
          <div className="relative mb-2" key={item.key}>
            <Input
              defaultValue={item.value}
              className={cn('pr-8', inputClassName)}
              placeholder={props.placeholder || ''}
              onChange={(e) => handleChange(e.target.value, item.key, index)}
            ></Input>
            <p className="text-sm text-red-500" style={{ display: 'none' }}></p>
            {index === inputs.length - 1 ? <CirclePlus className="w-4 h-4 absolute top-2.5 right-2 text-gray-500 hover:text-gray-700 cursor-pointer"
              onClick={() => {
                const newInputs = [...inputs, { key: generateUUID(6), value: '' }]
                setInputs(newInputs);
                emitChange(newInputs);
              }} /> : <CircleMinus
              onClick={(e: React.MouseEvent<SVGSVGElement>) => {
                const previous = e.currentTarget.previousElementSibling as HTMLElement | null
                if (previous) {
                  previous.style.display = 'none'
                }
                handleRemoveInput(item.key)
              }} className="w-4 h-4 absolute top-2.5 right-2 text-gray-500 hover:text-gray-700 cursor-pointer" />}
          </div>
        ))
      }
    </div>
  }
)

export default InputList
