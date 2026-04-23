import { useCallback, useEffect, useState } from "react";
import { ButtonNumber } from "@/components/button";
import { Slider } from "@/components/slidebar";

export type TemperatureProps = {
  value: number;
  onChange: (value: number) => void;
};

export default function Temperature({ value, onChange }: TemperatureProps) {
  const props = { max: 2, min: 0, step: 0.1 };
  const [draftValue, setDraftValue] = useState(value);

  useEffect(() => {
    setDraftValue(value);
  }, [value]);

  const commitValue = useCallback(
    (nextValue: number) => {
      if (nextValue === value) return;
      onChange(nextValue);
    },
    [onChange, value],
  );

  const handleSliderChange = useCallback((nextValues: number[]) => {
    const nextValue = nextValues[0];
    if (typeof nextValue !== "number") return;
    setDraftValue(nextValue);
  }, []);

  const handleSliderCommit = useCallback(
    (nextValues: number[]) => {
      const nextValue = nextValues[0];
      if (typeof nextValue !== "number") return;
      setDraftValue(nextValue);
      commitValue(nextValue);
    },
    [commitValue],
  );

  const handleNumberChange = useCallback(
    (nextValue: number) => {
      setDraftValue(nextValue);
      commitValue(nextValue);
    },
    [commitValue],
  );

  return (
    <div className="mt-2 flex items-center gap-4">
      <Slider
        value={[draftValue]}
        onValueChange={handleSliderChange}
        onValueCommit={handleSliderCommit}
        {...props}
      />
      <ButtonNumber value={draftValue} onChange={handleNumberChange} {...props} />
    </div>
  );
}
