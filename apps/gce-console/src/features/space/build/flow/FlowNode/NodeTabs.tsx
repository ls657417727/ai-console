import { Tabs, TabsList, TabsTrigger, QuestionTooltip } from "@gce/ui";
import { useMemo } from 'react';
import type { WorkflowNode } from "../flow";

type NodeTabsProps = {
  data: NonNullable<WorkflowNode["tab"]>;
  onChange: (value: string) => void;
};

export default function NodeTabs({ data, onChange }: NodeTabsProps) {
  const processHelpContent = (help: string) => {
    // 检查是否有 !(xxx) 格式的内容
    const regex = /(.*?)!\((.*?)\)(.*)/;
    const match = help.match(regex);

    const images: Record<string, string> = {
      "input": "/assets/tabImages/input-demo.jpeg",
      "form": "/assets/tabImages/form-demo.jpeg"
    }

    if (match) {
      const [, before, imgSrc, after] = match;
      const imagePath = images[imgSrc] || "";
      return (
        <>
          {before}
          <img className="w-60 rounded-sm" src={__APP_ENV__.BASE_URL + imagePath} alt="tooltip" />
          {after}
        </>
      );
    }
    return help;
  };

  const processedOptions = useMemo(() => {
    return data.options.map(option => ({
      ...option,
      processedHelp: option.help ? processHelpContent(option.help) : null,
    }));
  }, [data.options]);

  return (
    <Tabs defaultValue={data.value} className="w-full px-3" onValueChange={onChange}>
      <TabsList className="w-full flex">
        {processedOptions.map(option => (
          <TabsTrigger className="flex-1" key={option.key} value={option.key}>
            {option.label}
            {option.processedHelp && (
              <QuestionTooltip content={option.processedHelp} />
            )}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
