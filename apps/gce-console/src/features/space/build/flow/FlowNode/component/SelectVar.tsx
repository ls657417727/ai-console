import { Checkbox, Select, SelectContent, SelectTrigger } from "@gce/ui";
import { cn } from "@/lib/utils";
import { cloneDeep } from "lodash-es";
import { ChevronRight } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode } from "react";
import useFlowStore from "../../flowStore";
import NodeLogo from "../NodeLogo";
import type { WorkflowNode, WorkflowNodeParam } from "../../flow";

// 全选 半选 未选
type CheckedState = boolean | "indeterminate";
const SelectStatus = {
  Uncheck: false,
  HalfCheck: "indeterminate",
  Check: true,
} as const;
type SelectStatus = (typeof SelectStatus)[keyof typeof SelectStatus];

type VarOption = {
  label: string;
  value: string;
  param?: {
    key: string;
    value: Array<{ label: string; value: string }>;
  };
};

type NodeMenuSource = {
  id: string;
  type: string;
  name: string;
  icon: ReactNode;
  desc?: string;
  tab: string;
  data: WorkflowNode["group_params"];
};

type NodeMenu = Omit<NodeMenuSource, "data"> & {
  data: VarOption[] | null;
};

type VarCheckTask = {
  node: NodeMenu;
  variable: VarOption;
};

type SelectVarHandle = {
  open: (inputOpen?: boolean) => void;
};

type SelectVarProps = {
  nodeId: string;
  findInputFile?: boolean;
  itemKey: string;
  multip?: boolean;
  value?: string[];
  children: ReactNode;
  onSelect: (node: NodeMenu, variable: VarOption, inputOpen?: boolean) => void;
  onCheck?: (checked: boolean, tasks: VarCheckTask[]) => void;
  className?: string;
};

type ParamWithGlobal = WorkflowNodeParam & { global?: string };
type FormInputValueItem = {
  type?: string;
  key?: string;
  file_content?: string;
  file_path?: string;
  file_type?: string;
  image_file?: string;
  value?: string;
};
type InputListValueItem = { key?: string; value?: string; label?: string };
type OutputValueItem = { key?: string; label?: string };

type DbgptNestedVarConfig = {
  label: string;
  value: string;
};

const DBGPT_NESTED_VAR_MAP: Record<string, DbgptNestedVarConfig[]> = {
  result: [
    { label: 'result', value: 'result' },
    { label: 'result.sql', value: 'result.sql' },
    { label: 'result.summary', value: 'result.summary' },
  ],
  sql_result: [
    { label: 'sql_result', value: 'sql_result' },
    { label: 'sql_result.sql', value: 'sql_result.sql' },
    { label: 'sql_result.actual_sql', value: 'sql_result.actual_sql' },
    { label: 'sql_result.columns', value: 'sql_result.columns' },
    { label: 'sql_result.rows', value: 'sql_result.rows' },
    { label: 'sql_result.rows#0.total_amount', value: 'sql_result.rows#0.total_amount' },
    { label: 'sql_result.row_count', value: 'sql_result.row_count' },
    { label: 'sql_result.markdown', value: 'sql_result.markdown' },
  ],
  schema_items: [{ label: 'schema_items', value: 'schema_items' }],
  schema_context: [{ label: 'schema_context', value: 'schema_context' }],
  resources: [{ label: 'resources', value: 'resources' }],
};

const getNestedVarOptions = (key: string) =>
  DBGPT_NESTED_VAR_MAP[key] ?? [{ label: key, value: key }];

const getOutputVarOptions = (param: ParamWithGlobal) => {
  if (!Array.isArray(param.value)) return [];

  return (param.value as OutputValueItem[]).flatMap((item) => {
    const key = item.key ?? '';
    if (!key) return [];
    return getNestedVarOptions(key);
  });
};

const isMatch = (obj: { key: string; value: unknown }, expression: string): VarOption[] => {
  // 临时关闭 file类型表单变量
  if (obj.key === 'form_input') {
    expression = "value.filter(el => el.type !== 'file').map(el => ({ label: el.key, value: el.key }))"
  }
  const fn = new Function('value', `return ${expression}`);
  return fn(obj.value) as VarOption[];
};

// 特殊结构提取变量
const getSpecialVar = (obj: ParamWithGlobal & { value: unknown[] }, type: string, onlyImg = false) => {
  switch (type) {
    case 'item:form_input':
      return (obj.value as FormInputValueItem[]).reduce<VarOption[]>((res, item) => {
        if (item.type === 'file') {
          // if (item.multiple) return res
          // res.push({ label: item.key, value: item.key })
          if (!onlyImg) {
            if (item.file_content) res.push({ label: item.file_content, value: item.file_content })
            if (item.file_path) res.push({ label: item.file_path, value: item.file_path })
          }
          if (item.file_type !== 'file' && item.image_file) {
            res.push({ label: item.image_file, value: item.image_file })
          }
        } else if (!onlyImg) {
          if (item.key) res.push({ label: item.key, value: item.key })
        }
        return res
      }, [])
    case 'item:input_list': {
      if (!obj.value.length) return []
      const inputListValue = obj.value as InputListValueItem[]
      if (!inputListValue[0]?.value) return []
      const param = cloneDeep(obj)
      param.value = inputListValue.map(item => ({ label: item.value ?? '', value: item.key ?? '' }))
      return [{ param, label: obj.key, value: obj.key }]
    }
  }
  return []
}

/**
 * 深度定制组件
 * @param  nodeId 节点id, itemKey 当前变量key, children, onSelect
 * @returns
 */
const SelectVar = forwardRef<SelectVarHandle, SelectVarProps>(({
  nodeId,
  findInputFile = false, // 只展示input节点file_image变量(视觉表单项使用)
  itemKey,
  multip = false,
  value = [],
  children,
  onSelect,
  onCheck,
  className = ''
}, ref) => {
  const [open, setOpen] = useState(false)
  const { flow } = useFlowStore()
  const [select, setSelect] = useState<[string, string]>(['', ''])

  const inputOpenRef = useRef(false)
  useImperativeHandle(ref, () => ({
    open(inputOpen) {
      inputOpenRef.current = !!inputOpen
      setOpen(true)
    }
  }));

  const getNodeDataByTemp = (temp: WorkflowNode): NodeMenu => {
    // const hasChild = temp.group_params.some(group =>
    //     group.params.some(param => param.global)
    // )
    const firstMenu: NodeMenuSource = {
      id: temp.id,
      type: temp.type,
      name: temp.name,
      icon: <NodeLogo type={temp.type} colorStr={temp.name} />,
      desc: temp.description,
      tab: temp.tab?.value || '',
      data: temp.group_params
    }
    const children = getGlobalChild(firstMenu)
    return {
      ...firstMenu,
      data: children.length ? children : null
    }
  }

  // vars
  const [vars, setVars] = useState<VarOption[]>([])
  const currentMenuRef = useRef<NodeMenu | null>(null)
  const getGlobalChild = (item: NodeMenuSource) => {
    // start节点 preset_question#0(中文)
    // input节点 key
    // agent xxx#0
    let _vars: VarOption[] = []
    item.data.forEach(group => {
      group.params.forEach((param: ParamWithGlobal) => {
        // 过滤不相同tab
        if (item.tab && param.tab && item.tab !== param.tab) return
        // 过滤当前节点的output变量
        if (nodeId === item.id && param.key.indexOf('output') === 0) return
        // 不能选自己(相同变量名视为self) param.key
        if (nodeId === item.id && param.key === itemKey) return
        const outputVars = getOutputVarOptions(param)
        const canUseOutputVars =
          outputVars.length > 0 &&
          ((param.global === 'key' && nodeId !== item.id)
            || (param.global === 'self' && nodeId === item.id)
            || (!param.global && group.sectionType === 'output'))

        if (canUseOutputVars) {
          _vars = [..._vars, ...outputVars]
          return
        }
        if (!param.global) return
        // 处理code表达式
        if (param.global.indexOf('code') === 0) {
          let result = isMatch(param, param.global.replace('code:', ''));
          // 没值 key补
          if (!result.length && (param.key.startsWith('output') || param.key.startsWith('retrieved'))) {
            result = [{
              label: param.key,
              value: param.key
            }]
          }
          _vars = [..._vars, ...result]
          // 特殊变量(getSpecialVar前端策略)
        } else if (param.global.startsWith('item')) {
          const result = getSpecialVar(param, param.global, findInputFile)
          _vars = [..._vars, ...result]
        } else if ((param.global === 'key' && nodeId !== item.id)
          || (param.global === 'self' && nodeId === item.id)) {
          _vars = [..._vars, ...getNestedVarOptions(param.key)]
        } else if (param.global && param.global.indexOf('=') !== -1) {
          const [key] = param.global.split('=')
          // 特殊逻辑
          // 私有变量
          if (key === 'self') {
            if (nodeId === item.id && value.indexOf(itemKey) !== -1) {
              _vars = [..._vars, ...getNestedVarOptions(param.key)]
            }
          } else {
            // 从自身找是否满足表达式的条件
            const result = isMatch(param, param.global.replace(/=(.*)/, "=== '$1'"));
            result && _vars.push({
              label: param.key,
              value: param.key
            })
          }
        }
      });
    });

    return _vars
  }

  const nodeTemps = useMemo<NodeMenu[]>(() => {
    // 如果节点数据未加载或组件未打开，返回空数组
    const flowNodes = flow?.nodes;
    if (!flowNodes || !open) return [];

    return flowNodes.reduce<NodeMenu[]>((processedNodes, node) => {
      let nodeData = node.data as unknown as WorkflowNode;

      // 特殊处理输入节点
      if (node.data.type === 'input') {
        // 输入节点，跳过自己
        if (node.data.id === nodeId) return processedNodes
        nodeData = processInputNode(node.data as unknown as WorkflowNode, findInputFile);
      }
      // 其他节点，跳过
      else if (findInputFile) {
        return processedNodes;
      }

      const newNode = getNodeDataByTemp(nodeData);
      newNode.data && processedNodes.push(newNode);
      return processedNodes;
    }, []);
  }, [open, flow?.nodes, findInputFile, nodeId]);

  /**
   * 根据文件类型过滤dialog_image_files文件变量
   * 限制findInputFileOnly为true时，过滤其他变量,只返回dialog_image_files文件变量
   */
  function processInputNode(inputNodeData: WorkflowNode, findInputFileOnly: boolean) {
    if (inputNodeData.tab?.value === 'form_input') return inputNodeData;
    const processedData = cloneDeep(inputNodeData);
    let acceptType = 'all';

    const groupParam = processedData.group_params.find(group =>
      group.params.some(param => {
        if (param.key === "dialog_file_accept") {
          acceptType = String(param.value);
          return true;
        }
        return false;
      })
    );

    if (!groupParam) return processedData;

    // 根据文件类型过滤参数
    if (acceptType === 'file') {
      groupParam.params = groupParam.params.filter(param =>
        param.key !== 'dialog_image_files'
      );
    }
    // 如果只需要文件输入参数
    if (findInputFileOnly) {
      groupParam.params = groupParam.params.filter(param =>
        param.key === 'dialog_image_files'
      );
    }

    return processedData;
  }

  // 三级变量 预置问题
  const [questions, setQuestions] = useState<VarOption[]>([])
  const handleShowQuestions = (param: VarOption["param"]) => {
    if (!param) return;
    const values = param.value.filter(e => e.label)
    setQuestions(values.map(({ label, value }) => ({
      label,
      value: `${param.key}#${value}`
    })))
  }

  // clear
  useEffect(() => {
    if (!open) {
      setVars([])
      setQuestions([])
    }
  }, [open])

  // 级联checkbox
  const checkKeys = useMemo<Record<string, SelectStatus>>(() => {
    if (!onCheck) return {};

    // 工具函数：计算选中状态
    const getCheckStatus = (checkedCount: number, totalCount: number): SelectStatus => {
      if (totalCount === 0) return SelectStatus.Uncheck;
      if (checkedCount === totalCount) return SelectStatus.Check;
      if (checkedCount > 0) return SelectStatus.HalfCheck;
      return SelectStatus.Uncheck;
    };

    // 工具函数：处理三级菜单（如 preset_question）
    const handleNestedItems = (parentKey: string, items: Array<{ label: string; value: string }>, valueSet: Set<string>) => {
      const keys: Record<string, SelectStatus> = {};
      let checkedCount = 0;

      items.forEach((item, index) => {
        const itemKey = `${parentKey}#${item.value}`;
        const isChecked = valueSet.has(itemKey);
        keys[itemKey] = isChecked ? SelectStatus.Check : SelectStatus.Uncheck;
        if (isChecked) checkedCount++;
      });

      keys[parentKey] = getCheckStatus(checkedCount, items.length);
      return { keys, checkedCount };
    };

    const valueSet = new Set(value);

    // 遍历一级菜单
    return nodeTemps.reduce<Record<string, SelectStatus>>((acc, itemL1) => {
      let checkedCountL1 = 0;

      // 遍历二级菜单
      (itemL1.data ?? []).forEach((itemL2) => {
        const keyL2 = `${itemL1.id}.${itemL2.value}`;

        if (itemL2.value === 'preset_question') {
          // 处理三级菜单
          const { keys: nestedKeys, checkedCount: checkedCountL2 } = handleNestedItems(
            keyL2,
            itemL2.param?.value ?? [],
            valueSet
          );
          Object.assign(acc, nestedKeys);
          // if (checkedCountL2 === itemL2.param.value.length - 1) checkedCountL1++;
          // question半选按选中计算
          if (checkedCountL2 > 0) checkedCountL1++;
        } else {
          // 处理普通二级菜单
          const isChecked = valueSet.has(keyL2);
          acc[keyL2] = isChecked ? SelectStatus.Check : SelectStatus.Uncheck;
          if (isChecked) checkedCountL1++;
        }
      });

      // 更新一级菜单的选中状态
      acc[itemL1.id] = getCheckStatus(checkedCountL1, (itemL1.data ?? []).length);
      return acc;
    }, {});
  }, [nodeTemps, value, onCheck]);


  const handleCheckClick = (checked: boolean, nodeId: string, variable?: VarOption | null) => {
    if (!onCheck) return;
    const currentNode = nodeTemps.find((item) => item.id === nodeId);
    if (!currentNode) return;

    // 工具函数：处理预设问题（preset_question）
    const handlePresetQuestion = (data: VarOption, tasks: VarCheckTask[]) => {
      if (!data.param) return;
      return data.param.value
        // .slice(0, -1) // 排除最后一个元素
        .map((item) => {
          tasks.push({
            node: currentNode,
            variable: { ...item, value: `${data.value}#${item.value}` },
          })
        });
    };

    // 工具函数：处理普通变量
    const handleNormalVariable = (item: VarOption) => {
      return { node: currentNode, variable: item };
    };

    // 生成任务列表
    const tasks: VarCheckTask[] = [];
    if (variable && variable.value !== 'preset_question') {
      tasks.push(handleNormalVariable(variable))
    } else {
      currentNode.data?.map((item) =>
        item.param ? handlePresetQuestion(item, tasks) : variable?.value !== 'preset_question' && tasks.push(handleNormalVariable(item))
      ) || []
    }

    // 回调父组件
    onCheck(checked, tasks);
  };

  return <Select open={open} onOpenChange={setOpen}>
    <SelectTrigger
      onClick={() => inputOpenRef.current = false}
      showIcon={false}
      className={cn(
        'group shrink min-w-0 p-0 data-[placeholder]:text-inherit border-none bg-transparent shadow-none outline-none focus:shadow-none focus:outline-none focus:ring-none focus:border-none data-[state=open]:ring-0 data-[state=open]:border-none',
        multip ? '!h-auto items-start' : 'h-auto items-center',
        className
      )}>
      {children}
    </SelectTrigger>
    <SelectContent position="popper" avoidCollisions={false}>
      <div className="flex max-h-[360px] ">
        {/* 三级级联菜单 */}
        <div className="w-36 min-w-36 border-l first:border-none overflow-y-auto  scrollbar-hide">
          {nodeTemps.map(item =>
            <div
              className={`${select[0] === item.id && 'bg-[#EBF0FF]'} relative flex justify-between w-full select-none items-center rounded-sm p-1.5 text-sm outline-none cursor-pointer hover:bg-[#EBF0FF] data-[focus=true]:bg-[#EBF0FF] dark:hover:bg-gray-700 dark:data-[focus=true]:bg-gray-700 data-[disabled]:pointer-events-none data-[disabled]:opacity-50`}
              onMouseEnter={() => {
                setSelect([item.id, ''])
                currentMenuRef.current = item;
                setVars(item.data ?? [])
                setQuestions([])
              }}
            >
              {onCheck && <Checkbox checked={checkKeys[item.id]} onCheckedChange={(bln: CheckedState) => handleCheckClick(bln === true, item.id)} className="mr-1" />}
              {item.icon}
              <span className="w-28 overflow-hidden text-ellipsis ml-2">{item.name}</span>
              <ChevronRight className="size-4" />
            </div>
          )}
        </div>
        {!!vars.length && <div className="w-36 min-w-36 border-l first:border-none overflow-y-auto scrollbar-hide">
          {vars.map(v =>
            <div
              className={`${select[1] === v.value && 'bg-[#EBF0FF]'} relative flex justify-between w-full select-none items-center rounded-sm p-1.5 text-sm outline-none cursor-pointer hover:bg-[#EBF0FF] data-[focus=true]:bg-[#EBF0FF] dark:hover:bg-gray-700 dark:data-[focus=true]:bg-gray-700 data-[disabled]:pointer-events-none data-[disabled]:opacity-50`}
              onClick={() => {
                if (v.param) return
                if (!currentMenuRef.current) return
                onSelect(currentMenuRef.current, v, inputOpenRef.current)
                !multip && setOpen(false)
              }}
              onMouseEnter={() => {
                v.param ? handleShowQuestions(v.param) : setQuestions([])
                setSelect((old) => [old[0], v.value])
              }}>
              {onCheck && <Checkbox
                checked={checkKeys[`${currentMenuRef.current?.id ?? ""}.${v.value}`]}
                className="mr-1"
                onCheckedChange={(bln: CheckedState) => currentMenuRef.current && handleCheckClick(bln === true, currentMenuRef.current.id, v)}
                onClick={e => e.stopPropagation()}
              />}
              <span className="w-28 overflow-hidden text-ellipsis">{v.label}</span>
              {v.param && <ChevronRight className="size-4" />}
              {/* {value.includes(`${currentMenuRef.current.id}.${v.value}`) && <Check size={14} />} */}
            </div>
          )}
        </div>}
        {
          !!questions.length && <div className="w-44 min-w-36 border-l first:border-none">
            {questions.map(q =>
              <div
                className="relative flex justify-between w-full select-none items-center rounded-sm p-1.5 text-sm outline-none cursor-pointer hover:bg-[#EBF0FF] data-[focus=true]:bg-[#EBF0FF] dark:hover:bg-gray-700 dark:data-[focus=true]:bg-gray-700 data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                onClick={() => {
                  if (!currentMenuRef.current) return
                  onSelect(currentMenuRef.current, q, inputOpenRef.current)
                  !multip && setOpen(false)
                }}>
                {onCheck && <Checkbox
                  checked={checkKeys[`${currentMenuRef.current?.id ?? ""}.${q.value}`]}
                  className="mr-1"
                  onCheckedChange={(bln: CheckedState) => currentMenuRef.current && handleCheckClick(bln === true, currentMenuRef.current.id, q)}
                  onClick={e => e.stopPropagation()}
                />}
                <span className="w-full overflow-hidden text-ellipsis truncate">{q.label}</span>
                {/* {value.includes(`${currentMenuRef.current.id}.${q.value}`) && <Check size={14} />} */}
              </div>
            )}
          </div>
        }
      </div>
    </SelectContent>
  </Select>
});


export default SelectVar
