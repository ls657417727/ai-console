import { LoadingIcon } from '@/components/bs-icons/loading';
import { Card, CardContent } from '@gce/ui';

import { cn } from '@/lib/utils';
import { type WorkflowNode } from '../flow';
import { Handle, NodeToolbar, Position } from '@xyflow/react';
import { ChevronDown, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Sidebar from '../Sidebar';
import EditText from './EditText';
import NodeLogo from './NodeLogo';
import NodeTabs from './NodeTabs';
import NodeToolbarComponent from './NodeToolbarComponent';
import ParameterGroup from './ParameterGroup';
import RunLog from './RunLog';
import { RunTest } from './RunTest';
import { useToast } from '@/hooks/use-toast';
import type { ParamValidateEntity, VarValidateEntity, ValidateConfig } from './component/types';

type SidebarPayload = {
  type: string;
  node?: WorkflowNode | Record<string, unknown> | null;
};

type CustomHandleProps = {
  id?: string;
  node: WorkflowNode;
  isLeft?: boolean;
  className?: string;
};

type OutputLinkItem = { key: string; label: string };

type RunTestHandle = {
  run: (node: WorkflowNode) => void;
};

export const CustomHandle = ({ id = '', node, isLeft = false, className = '' }: CustomHandleProps) => {
  const [openLeft, setOpenLeft] = useState(false);
  const [openRight, setOpenRight] = useState(false);
  const posRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleAddLine = () => {
      setOpenLeft(false);
      setOpenRight(false);
    };

    window.addEventListener("closeHandleMenu", handleAddLine);
    return () => {
      window.removeEventListener("closeHandleMenu", handleAddLine);
    };
  }, []);

  const handleOptionClick = (newNode: SidebarPayload) => {
    const addNodeEvent = new CustomEvent("addNodeByHandle", {
      detail: {
        id,
        targetNode: node,
        newNode: newNode,
        isLeft: isLeft,
        position: posRef.current
      }
    });
    window.dispatchEvent(addNodeEvent);
  };

  if (isLeft) {
    return <div className={cn('absolute top-[58px] -left-[16px]', className)}>
      <Handle
        id={id || "left_handle"}
        type="target"
        position={Position.Left}
        className='atai-flow-handle group'
        onClick={(e) => {
          posRef.current = { x: e.clientX, y: e.clientY }
          setOpenLeft(true)
        }}
      >
        <span className="atai-flow-handle-dot">
          <Plus className="atai-flow-handle-plus" size={8} aria-hidden />
        </span>
      </Handle>
      {
        openLeft && <Card
          className="absolute top-4 translate-x-[-50%] bg-transparent hover:shadow-none hover:border-transparent"
          style={{ zIndex: 1001 }}
        >
          <CardContent className="min-w-56 pointer-events-auto px-0">
            <Sidebar
              dropdown
              disabledNodes={['end']}
              onClick={handleOptionClick}
            ></Sidebar>
          </CardContent>
        </Card>
      }
    </div>
  }

  return <div className={cn('absolute top-[58px] right-[-16px]', className)}>
    <Handle
      id={id || "right_handle"}
      type="source"
      position={Position.Right}
      className='atai-flow-handle group'
      onClick={(e) => {
        posRef.current = { x: e.clientX, y: e.clientY }
        setOpenRight(true)
      }}
    >
      <span className="atai-flow-handle-dot">
        <Plus className="atai-flow-handle-plus" size={8} aria-hidden />
      </span>
    </Handle>
    {
      openRight && <Card
        className="absolute top-4 translate-x-[-50%] bg-transparent hover:shadow-none hover:border-transparent"
        style={{ zIndex: 1001 }}
      >
        <CardContent className="min-w-56 pointer-events-auto px-0">
          <Sidebar
            dropdown
            onClick={handleOptionClick}
          ></Sidebar>
        </CardContent>
      </Card>
    }
  </div>
}

function CustomNode({ data: node, selected }: { data: WorkflowNode, selected: boolean, isConnectable: boolean }) {
  const [focusUpdate, setFocusUpdate] = useState(false)
  const runRef = useRef<RunTestHandle | null>(null)
  const { message } = useToast()
  const [currentTab, setCurrentTab] = useState<undefined | string>(node.tab && node.tab.value)

  const handleChangeOutPut = (key: string, value: OutputLinkItem[]) => {
    node.group_params.some(group => {
      return group.params.some(param => {
        if (param.key === key) {
          const prefix = key.split('_')[0]
          param.value = value.map(item => ({
            key: `${prefix}_${item.key}`,
            label: `${prefix}_${item.label}`
          }))
          return true
        }
      })
    })
    setFocusUpdate(!focusUpdate)
  }

  const [nodeError, setNodeError] = useBorderColor(node)
  const { paramValidateEntities, varValidateEntities, validateAll } = useEventMaster(node, setNodeError)
  const handleRun = async () => {
    const errors = await validateAll({ tmp: true })

    if (errors.length) return message({
      description: errors,
      variant: 'warning'
    })

    runRef.current?.run(node)
  }

  const [expend, setExpend] = useState(node.expand === undefined ? true : node.expand)
  const isQueryNode = node.source === 'dbgpt' || node.type === 'base_db'
  const sortedGroups = useMemo(() => {
    if (!isQueryNode) return node.group_params
    const order = { input: 0, parameter: 1, output: 2 } as const
    return [...node.group_params].sort((a, b) => {
      const first = a.sectionType ? order[a.sectionType] : 99
      const second = b.sectionType ? order[b.sectionType] : 99
      return first - second
    })
  }, [isQueryNode, node.group_params])

  const { isVisible, handleMouseEnter, handleMouseLeave } = useHoverToolbar();

  return (
    <div
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn(`${selected ? 'border-primary' : 'border-border/60'} rounded-[16px] border bg-background-main-content p-[8px] shadow-[0_2px_12px_0_rgba(0,0,0,0.06)]`)}>
      <NodeToolbar isVisible align="end" className={`${isVisible ? '' : 'hidden'}`} >
        <NodeToolbarComponent nodeId={node.id} type={node.type} onRun={handleRun}></NodeToolbarComponent>
      </NodeToolbar>

      <div
        className={cn(`atai-node hover:border-primary/10 ${node.type === 'condition' ? 'w-auto min-w-80' : ''} ${isQueryNode ? 'min-w-[360px]' : ''} ${selected ? 'border-primary/10' : ' border-transparent'}`, nodeError && 'border-red-500')}
        data-id={node.id}
      >
        <RunLog node={node}>
          <div className='atai-node-top flex items-center'>
            <LoadingIcon className='size-5 text-text-hint' />
            <span className='text-sm text-text-hint'>ATAI</span>
          </div>
        </RunLog>

        <div className='atai-node-head'>
          <div className='relative z-10 flex gap-2'>
            <NodeLogo type={node.type} colorStr={node.name} category={node.category} />
            <div className='flex-1 max-w-60'>
              <EditText
                className='nodrag'
                reDefaultValue
                defaultValue={node.name}
                maxLength={50}
                disable={['start', 'end'].includes(node.type)}
                onChange={(val) => {
                  node.name = val;
                  setFocusUpdate(!focusUpdate)
                }}>
                <span className='truncate block min-h-4'>{node.name}</span>
              </EditText>
            </div>
            {!['output', 'condition', 'end'].includes(node.type) && <div
              className='absolute -right-1 -top-1 cursor-pointer p-2'
              onClick={() => {
                setExpend(!expend)
                node.expand = !expend
              }}>
              <ChevronDown
                className={`atai-label ${expend && 'rotate-180'}`}
                size={16}
              /></div>}
          </div>
          <EditText
            className='nodrag mt-2 text-xs text-muted-foreground'
            type='textarea'
            maxLength={200}
            disable={['start', 'end'].includes(node.type)}
            defaultValue={node.description}
            onChange={(val) => {
              node.description = val;
              setFocusUpdate(!focusUpdate)
            }}>
            <p className='text-xs text-muted-foreground mt-2 min-h-4'>{node.description}</p>
          </EditText>
        </div>
        <div className={cn('-nowheel rounded-b-[20px] pb-5', isQueryNode ? 'bg-[linear-gradient(180deg,#F7F9FC_0%,#EEF4FF_100%)] dark:bg-layout/70' : 'bg-layout')}>
          <div className={expend || ['output', 'condition', 'end'].includes(node.type) ? `` : 'h-0 overflow-hidden'}>
            {node.tab && <NodeTabs
              data={node.tab}
              onChange={(val) => {
                setCurrentTab(val)
                if (node.tab) {
                  node.tab.value = val
                }
                handleChangeOutPut('output', [])
                node.group_params.some(group => {
                  return group.params.some(param => {
                    if (param.key === "batch_variable") {
                      param.value = []
                      return true
                    }
                  })
                })
              }} />}
            {sortedGroups.map((group, index) =>
              <ParameterGroup
                nodeId={node.id}
                key={group.name ?? `group-${index}`}
                tab={currentTab}
                node={node}
                cate={group}
                onOutPutChange={handleChangeOutPut}
                onFouceUpdate={() => setFocusUpdate(!focusUpdate)}
                onStatusChange={((key, obj) => paramValidateEntities.current[key] = obj)}
                onVarEvent={((key, obj) => varValidateEntities.current[key] = obj)}
              />
            )}
          </div>
        </div>
        {
          node.type !== 'start' && <CustomHandle isLeft node={node} />
        }
        {
          !['condition', 'output', 'end'].includes(node.type) && <CustomHandle node={node} />
        }
      </div>

      <RunTest ref={runRef} />
    </div>
  );
}

export default CustomNode;


const useEventMaster = (node: WorkflowNode, setNodeError: React.Dispatch<React.SetStateAction<boolean>>) => {
  const { t } = useTranslation('flow');
  const paramValidateEntities = useRef<Record<string, ParamValidateEntity>>({})
  const varValidateEntities = useRef<Record<string, VarValidateEntity>>({})

  const validateParams = (noTemporaryFile: boolean) => {
    const errors: string[] = []
    Object.keys(paramValidateEntities.current).forEach(key => {
      const { param, validate } = paramValidateEntities.current[key]
      if (param.tab && node.tab && node.tab.value !== param.tab) return
      const msg = validate()
      if (noTemporaryFile && msg === 'input_file') {
        errors.push(t('temporaryKbNoSingleDebug'))
      } else {
        if (msg && msg !== 'input_file') {
          Array.isArray(msg) ? errors.push(...msg) : errors.push(msg)
        }
      }
    })
    return errors
  }

  const validateAll = async (config?: ValidateConfig) => {
    const errors = validateParams(false);

    const promises = Object.keys(varValidateEntities.current).map(async (key) => {
      const { param, validate } = varValidateEntities.current[key];

      if (param.tab && node.tab && node.tab.value !== param.tab) return;

      const msg = await validate(config);
      if (msg) {
        Array.isArray(msg) ? errors.push(...msg) : errors.push(msg);
      }
    });

    await Promise.all(promises);

    if (errors.length > 0) setNodeError(true);

    return errors;
  }

  useEffect(() => {
    const customEvent = new CustomEvent('node_event', {
      detail: {
        action: 'update',
        id: node.id,
        validate: validateAll,
      }
    });
    window.dispatchEvent(customEvent);

    return () => {
      const customEvent = new CustomEvent('node_event', {
        detail: {
          action: 'remove',
          id: node.id
        }
      });
      window.dispatchEvent(customEvent);
    }
  }, [node])

  return {
    validateAll,
    paramValidateEntities,
    varValidateEntities
  }
}

const useBorderColor = (node: WorkflowNode): [boolean, React.Dispatch<React.SetStateAction<boolean>>] => {
  const [error, setError] = useState(false)
  useEffect(() => {
    const onNodeEvent = (event: Event) => {
      const { nodeIds } = (event as CustomEvent<{ nodeIds: string[] }>).detail
      setError(nodeIds.includes(node.id))
    }
    window.addEventListener('nodeErrorBorderEvent', onNodeEvent)
    return () => {
      window.removeEventListener('nodeErrorBorderEvent', onNodeEvent)
    }
  }, [])

  return [error, setError]
}


export const useHoverToolbar = () => {
  const [isVisible, setIsVisible] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseEnter = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setIsVisible(true);
  }, []);

  const handleMouseLeave = useCallback(() => {
    timeoutRef.current = setTimeout(() => {
      setIsVisible(false);
    }, 200);
  }, []);

  return { isVisible, handleMouseEnter, handleMouseLeave };
};
