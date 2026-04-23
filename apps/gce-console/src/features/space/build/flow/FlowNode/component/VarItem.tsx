import { Badge, Label, QuestionTooltip } from "@gce/ui";
import { ChevronUp } from "lucide-react";
import { useState } from "react";
import type { NodeParamWithValue } from "./types";

type VarItemValue = Array<{ key: string; label: string }>;

type VarItemProps = {
  data: NodeParamWithValue<VarItemValue> & { help?: string };
};

export default function VarItem({ data }: VarItemProps) {
  const [open, setOpen] = useState(true)

  if (Array.isArray(data.value) && data.value.length > 0) return <div className="mb-2">
    <div className="flex justify-between items-center">
      <Label className="atai-label">
        {data.label}
        {data.help && <QuestionTooltip content={data.help} />}
      </Label>
      <ChevronUp className={open ? 'rotate-180' : ''} onClick={() => setOpen(!open)} />
    </div>
    <div className={open ? 'block' : 'hidden'}>
      {
        data.value.map((item, index) =>
          <Badge key={item.key} variant="outline" className="bg-[#E6ECF6] text-[#2B53A0] ml-1 mt-1">{item.label}</Badge>
        )
      }
    </div>
  </div>

  return <div className="mb-4 flex justify-between items-center">
    <Label className="flex items-center atai-label">
      {data.label}
      {data.help && <QuestionTooltip content={data.help} />}
    </Label>
    <Badge variant="outline" className="bg-[#E6ECF6] text-[#2B53A0]">{data.key}</Badge>
  </div>
};
