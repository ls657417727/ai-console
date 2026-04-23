import { Badge } from "@gce/ui";
import { useTranslation } from "react-i18next";
import { type WorkflowNode } from "../flow";
import Parameter from "./Parameter";
import type { ParamValidateEntity, VarValidateEntity } from "./component/types";

type OutputLinkItem = { key: string; label: string };

type ParameterGroupProps = {
  nodeId: string;
  node: WorkflowNode;
  cate: WorkflowNode['group_params'][number];
  tab?: string;
  onOutPutChange: (key: string, value: OutputLinkItem[]) => void;
  onStatusChange: (key: string, obj: ParamValidateEntity) => void;
  onVarEvent: (key: string, obj: VarValidateEntity) => void;
  onFouceUpdate: () => void;
};

const sectionLabelMap = {
  input: 'queryNodeSectionInput',
  parameter: 'queryNodeSectionParameter',
  output: 'queryNodeSectionOutput',
} as const;

export default function ParameterGroup({ nodeId, node, cate, tab, onOutPutChange, onStatusChange, onVarEvent, onFouceUpdate }: ParameterGroupProps) {
  const { t } = useTranslation('flow')
  const visibleParams = cate.params.filter((el) => tab === el.tab || !el.tab)
  if (!visibleParams.length) return null

  const isQueryNode = node.source === 'dbgpt' || node.type === 'base_db'
  const sectionType = cate.sectionType
  const sectionLabel = sectionType ? t(sectionLabelMap[sectionType]) : undefined

  return <div className={`border-t border-border px-4 py-2 ${isQueryNode ? 'bg-background-main-content/70 first:rounded-t-[20px] last:rounded-b-[20px]' : ''}`}>
    {(cate.name || sectionLabel) && (
      <div className={`flex items-center justify-between gap-2 ${isQueryNode ? 'mt-1 mb-3' : 'mt-2 mb-3'}`}>
        {cate.name ? <p className='text-sm font-bold'>{cate.name}</p> : <span />}
        {isQueryNode && sectionLabel && (
          <Badge variant="outline" className="border-primary/20 bg-primary/10 text-primary">
            {sectionLabel}
          </Badge>
        )}
      </div>
    )}
    {visibleParams.map((item) => <Parameter
      nodeId={nodeId}
      node={node}
      key={item.key}
      item={item}
      onOutPutChange={onOutPutChange}
      onStatusChange={onStatusChange}
      onVarEvent={onVarEvent}
      onFouceUpdate={onFouceUpdate}
    />)}
  </div>
};
