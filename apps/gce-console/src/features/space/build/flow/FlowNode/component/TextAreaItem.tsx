import { Textarea, Label } from "@gce/ui";
import { useState } from "react";
import type { NodeParamWithValue } from "./types";

type TextAreaItemProps = {
  data: NodeParamWithValue<string>;
  onChange: (value: string) => void;
};

export default function TextAreaItem({ data, onChange }: TextAreaItemProps) {
  const [value, setValue] = useState<string>(data.value || '')

  return <div className='node-item mb-4' data-key={data.key}>
    <Label className='atai-label'>{data.label}</Label>
    <Textarea value={value}
      className="nodrag mt-2"
      placeholder={data.placeholder || ''}
      onChange={(e) => {
        setValue(e.target.value);
        onChange(e.target.value);
      }}
    ></Textarea>
  </div>
};
