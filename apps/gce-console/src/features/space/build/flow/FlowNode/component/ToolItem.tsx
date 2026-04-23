import { TitleIconBg } from "@/features/space/build/flow/cardComponent";
import ToolsSheet from "./ToolsSheet";
import { ToolIcon } from "@/components/bs-icons";
import { Button } from "@gce/ui";
import { CircleMinus } from "lucide-react";
import { useState } from "react";
import type { NodeParamWithValue } from "./types";

type ToolValueItem = { key: string; label: string; tool_key?: string };
type ToolSelectItem = { id: string; name: string; tool_key?: string };

type ToolItemProps = {
  data: NodeParamWithValue<ToolValueItem[]>;
  onChange: (value: ToolValueItem[]) => void;
};

export default function ToolItem({ data, onChange }: ToolItemProps) {
  // { key: string, label: string, tool_key?: string }[]
  const [value, setValue] = useState<ToolSelectItem[]>(() =>
    data.value.map(el => ({ id: el.key, name: el.label, tool_key: el.tool_key }))
  )

  return <div>
    <div>
      {value.map((tool) => (
        <div
          key={tool.id}
          className="group mt-2 flex cursor-pointer items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <TitleIconBg id={tool.id} className="h-6 w-6">
              <ToolIcon />
            </TitleIconBg>
            <p className="text-sm truncate w-60">{tool.name}</p>
          </div>
          <CircleMinus
            className="w-4 h-4 hidden text-primary group-hover:block"
            onClick={() => {
              const newValue = value.filter((t) => t.id !== tool.id)
              setValue(newValue)
              onChange(newValue.map(el => ({ key: el.id, label: el.name, tool_key: el.tool_key })))
            }}
          />
        </div>
      ))}
    </div>
    <ToolsSheet select={value} onSelect={(val) => {
      const newValue = [...value, val]
      setValue(newValue)
      onChange(newValue.map(el => ({ key: el.id, label: el.name, tool_key: el.tool_key })))
    }}>
      <Button onClick={() => { }} variant='outline' className="border-primary text-primary mt-2">
        {data.label}
      </Button>
    </ToolsSheet>
  </div>
};
