import { Label, Slider, QuestionTooltip } from "@gce/ui";
import React from "react";
import type { NodeParamWithValue } from "./types";

type SliderParam = NodeParamWithValue<number> & {
  scope?: [number, number];
  step?: number;
};

type SliderItemProps = {
  data: SliderParam;
  onChange: (value: number) => void;
};

export default function SliderItem({ data, onChange }: SliderItemProps) {
  const [value, setValue] = React.useState<number>(data.value)

  return <div className='node-item mb-4' data-key={data.key}>
    <Label className='flex items-center atai-label'>
      {data.label}
      {data.help && <QuestionTooltip content={data.help} />}
    </Label>
    <div className="flex gap-4 mt-2">
      <Slider
        name="slider"
        value={[value]}
        min={data.scope?.[0] || 0}
        max={data.scope?.[1] || 10}
        step={data.step || 1}
        onValueChange={(v) => {
          setValue(v[0])
          onChange(v[0])
        }}
      />
      <span className="w-10">{value}</span>
    </div>
  </div>
};

type SwitchSliderValue = {
  flag: boolean;
  value: number;
};

type SwitchSliderParam = NodeParamWithValue<SwitchSliderValue> & {
  scope?: [number, number];
  step?: number;
};

type SwitchSliderItemProps = {
  data: SwitchSliderParam;
  onChange: (value: SwitchSliderValue) => void;
};

export const SwitchSliderItem = ({ data, onChange }: SwitchSliderItemProps) => {
  const [value, setValue] = React.useState<SwitchSliderValue>({
    flag: data.value.flag,
    value: data.value.value
  })

  return <div className='node-item mb-4' data-key={data.key}>
    <div className="flex justify-between items-center">
      <Label className='flex items-center atai-label'>
        {data.label}
        {data.help && <QuestionTooltip content={data.help} />}
      </Label>
      {/* <Switch checked={value.flag} onCheckedChange={(v) => {
                const newValue = { ...value, flag: v }
                setValue(newValue)
                onChange(newValue)
            }} /> */}
    </div>
    <div className="flex gap-4 mt-2">
      <Slider
        className={value.flag ? '' : 'opacity-50 cursor-no-drop'}
        disabled={!value.flag}
        name="slider"
        value={[value.value]}
        min={data.scope?.[0] || 0}
        max={data.scope?.[1] || 10}
        step={data.step || 1}
        onValueChange={(v) => {
          const newValue = { ...value, value: v[0] }
          setValue(newValue)
          onChange(newValue)
        }}
      />
      <span className="w-10">{value.value}</span>
    </div>
  </div>
}
