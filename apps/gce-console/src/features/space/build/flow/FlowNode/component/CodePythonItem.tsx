import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@gce/ui";
import { Expand } from "lucide-react";
import { useState } from "react";
import AceEditor from "react-ace";
import { useTheme } from "@/context/theme-provider";
import type { NodeParamWithValue } from "./types";

type CodePythonParam = NodeParamWithValue<string>;

type CodePythonItemProps = {
  data: CodePythonParam;
  onChange: (value: string) => void;
};

export default function CodePythonItem({ data, onChange }: CodePythonItemProps) {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const [code, setCode] = useState<string>(data.value);

  return <div className="relative">
    <div className="rounded-sm border border-border overflow-hidden">
      <AceEditor
        value={data.value}
        mode="python"
        highlightActiveLine={true}
        showPrintMargin={false}
        fontSize={14}
        showGutter
        enableLiveAutocompletion
        theme={dark ? "twilight" : "github"}
        name="CodeEditor"
        onChange={(value: string) => {
          setCode(value);
          onChange(value)
        }}
        className="h-40 w-full custom-scroll"
      />
    </div>
    <Dialog >
      <DialogTrigger asChild>
        <Button className="absolute right-2 top-0 size-5" size="icon" variant="ghost"><Expand size={14} /></Button>
      </DialogTrigger>
      <DialogContent className="h-[600px] lg:max-w-[800px] ">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            Code
          </DialogTitle>
        </DialogHeader>
        <div className="rounded-sm border border-border overflow-hidden">
          <AceEditor
            value={code}
            mode="python"
            highlightActiveLine={true}
            showPrintMargin={false}
            fontSize={14}
            showGutter
            enableLiveAutocompletion
            theme={dark ? "twilight" : "github"}
            name="CodeEditor"
            onChange={(value: string) => {
              setCode(value);
              onChange(value)
            }}
            className="h-[520px] w-full custom-scroll"
          />
        </div>
      </DialogContent>
    </Dialog>
  </div>
};
