import { Input, Textarea } from "@gce/ui";
import { cn } from "@/lib/utils";
import { useState, type ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";

type EditTextProps = {
  type?: "input" | "textarea";
  reDefaultValue?: boolean;
  children: ReactNode;
  disable?: boolean;
  defaultValue: string;
  maxLength?: number;
  className?: string;
  onChange: (value: string) => void;
};

export default function EditText({
  type = 'input',
  reDefaultValue = false,
  children,
  disable = false,
  defaultValue,
  maxLength = 0,
  className = '',
  onChange
}: EditTextProps) {
  const [edit, setEdit] = useState(false)
  const [value, setValue] = useState(defaultValue)

  const { message } = useToast()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const nval = e.target.value
    setValue(nval)
  }

  const handleBlur = () => {
    if (maxLength && value.length > maxLength) {
      return message({
        variant: 'warning',
        description: `不能超过 ${maxLength} 个字符`
      })
    }
    setEdit(false)
    if (reDefaultValue && !value.trim()) {
      // Restore default if empty
      setValue(defaultValue)
      return onChange(defaultValue)
    }
    onChange(value)
  }

  if (disable) return children

  return <div className="cursor-text">
    {edit ?
      type === 'input' ? <Input
        type="text"
        className={cn("h-6", className)}
        autoFocus={edit}
        value={value}
        onBlur={handleBlur}
        onChange={handleChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleBlur();
          }
        }}
      /> : <Textarea
        className={className}
        autoFocus={edit}
        value={value}
        onBlur={handleBlur}
        onChange={handleChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleBlur();
          }
        }}
      />
      : <div onClick={() => setEdit(true)}>{children}</div>}
  </div>
};
