import type { WorkflowNode, WorkflowNodeParam } from "../../flow";

export type ValidateResult = string | string[] | false;

export type ValidateConfig = {
  tmp?: boolean;
};

export type ValidateHandler = (config?: ValidateConfig) => ValidateResult;

export type VarValidateHandler = (
  config?: ValidateConfig
) => ValidateResult | Promise<ValidateResult>;

export type ValidateRegistrar = (handler: ValidateHandler) => void;

export type VarValidateRegistrar = (handler: VarValidateHandler) => void;

export type VarLabelMap = Record<string, string>;

export type NodeParamWithValue<TValue> = Omit<WorkflowNodeParam, "value"> & { value: TValue };

export type NodeParamProps<TValue> = {
  data: NodeParamWithValue<TValue>;
  onChange: (value: TValue) => void;
  onValidate?: ValidateRegistrar;
  onVarEvent?: VarValidateRegistrar;
  nodeId?: string;
  node?: WorkflowNode;
};

export type ParamValidateEntity = {
  param: WorkflowNodeParam;
  validate: ValidateHandler;
};

export type VarValidateEntity = {
  param: WorkflowNodeParam;
  validate: VarValidateHandler;
};
