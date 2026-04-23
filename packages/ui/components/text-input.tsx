import {
  useState,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react"
import { Input } from "..";

type TextInputMode = "doubleclick" | "hover"

type InputProps = ComponentPropsWithoutRef<typeof Input>

type TextInputProps = Omit<InputProps, "type" | "value" | "onChange"> & {
  type?: TextInputMode
  value?: InputProps["defaultValue"]
  onChange?: InputProps["onChange"]
  onSave?: (value: string) => void
  children?: ReactNode
}

export function TextInput({
  type = 'doubleclick',
  value,
  disabled = false,
  onChange = () => undefined,
  onSave = () => undefined,
  ...props
}: TextInputProps) {

  const [edit, setEdit] = useState(false)

  if (edit) return <Input defaultValue={value} {...props}
    onKeyDown={(event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        onSave(event.currentTarget.value)
        setEdit(false)
      }
    }}
    onBlur={(event) => {
      onSave(event.currentTarget.value)
      setEdit(false)
    }}
    onMouseLeave={() => setEdit(false)}
    onChange={onChange}
  ></Input>

  if (disabled) return <p className="text-sm px-3 py-1 border border-transparent w-full overflow-hidden text-ellipsis truncate">{value}</p>

  return <p
    className="text-sm px-3 py-1 border border-transparent w-full overflow-hidden text-ellipsis truncate"
    onDoubleClick={() => setEdit(true)} onMouseOver={() => type === 'hover' && setEdit(true)}>{value}</p>
};
