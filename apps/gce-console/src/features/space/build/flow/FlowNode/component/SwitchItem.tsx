import { Label, Switch, QuestionTooltip } from "@gce/ui"
import { useState } from "react"
import type { NodeParamWithValue } from "./types"

type SwitchItemProps = {
  data: NodeParamWithValue<boolean>;
  onChange: (value: boolean) => void;
};

export default function SwitchItem({ data, onChange }: SwitchItemProps) {
  const [value, setValue] = useState<boolean>(data.value)

  return <div className='node-item mb-4 flex justify-between' data-key={data.key}>
    <Label className="flex items-center atai-label">
      {data.label}
      {data.help && <QuestionTooltip content={data.help} />}
    </Label>
    <Switch checked={value} onCheckedChange={(bln) => {
      setValue(bln)
      onChange(bln)
    }} />
  </div>
};
