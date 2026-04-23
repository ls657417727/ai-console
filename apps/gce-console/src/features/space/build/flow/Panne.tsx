import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type DragEvent,
  type RefObject,
} from "react";
import { useSearch } from "@tanstack/react-router";
import {
  Background,
  BackgroundVariant,
  type Connection,
  type Edge,
  type Node,
  type NodeChange,
  type EdgeChange,
  type EdgeProps,
  type NodeTypes,
  type OnSelectionChangeParams,
  type ReactFlowInstance,
  type XYPosition,
  ReactFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import "@xyflow/react/dist/style.css";
import cloneDeep from "lodash-es/cloneDeep";
import { generateUUID } from "@/lib/flowCompatible";
import {
  autoNodeName,
  calculatePosition,
  copyReportTemplate,
  filterUselessFlow,
  initNode,
  useCopyPasteNode,
} from "@/lib/flowUtils";
import { useUndoRedo } from "@/hooks/use-undoredo";
import ApiMainPage from "@/components/apiComponent";
import { API_TYPE } from "@/components/apiComponent/types";
import { useTheme } from "@/context/theme-provider";
import { Controls } from "./Controls";
import CustomEdge from "./FlowEdge";
import FlowNode from "./FlowNode";
import Header from "./Header";
import NoteNode from "./NoteNode";
import Sidebar from "./Sidebar";
import AnalysisStatistics from "./AnalysisStatistics";
import { type WorkFlow, type WorkflowNode } from "./flow";
import useFlowStore from "./flowStore";

type NoteNodeData = {
  id: string;
  type: "note";
  value: string;
  group_params: [];
} & Record<string, unknown>;

type FlowNodeData = WorkflowNode & Record<string, unknown>;
type CanvasNodeData = FlowNodeData | NoteNodeData;
type FlowCanvasNode = Node<FlowNodeData, "flowNode">;
type NoteCanvasNode = Node<NoteNodeData, "noteNode">;
type CanvasNode = FlowCanvasNode | NoteCanvasNode;
type CanvasEdge = Edge;

type EdgeSelectPayload = {
  node: { type: string; node?: WorkflowNode | Record<string, unknown> | null };
  edgeId: string;
  position: XYPosition;
};

type NodeUpdateDetail = {
  nodeId: string;
  newData: Partial<WorkflowNode>;
};

type AddNodeByHandleDetail = {
  id?: string;
  targetNode: WorkflowNode;
  newNode: { type: string; node: WorkflowNode };
  isLeft: boolean;
  position: XYPosition;
};

type OutputDelEdgeDetail = {
  nodeId: string;
};

declare global {
  interface Window {
    ThemeStyle?: {
      bg?: string;
    };
  }
}

// 自定义组件
const nodeTypes = { flowNode: FlowNode, noteNode: NoteNode } as NodeTypes;
type PanneProps = {
  flow: WorkFlow;
  preFlow: string;
};

type HeaderProps = ComponentProps<typeof Header>;

// 流程编排面板
export default function Panne({ flow, preFlow }: PanneProps) {
  const themeBg = window.ThemeStyle?.bg;
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance<
    CanvasNode,
    CanvasEdge
  > | null>(null);
  // 导入自适应布局
  const fitView = useFlowStore((state) => state.fitView);
  const [flowKey, setFlowKey] = useState(1);
  useEffect(() => {
    if (reactFlowInstance) {
      setTimeout(() => {
        reactFlowInstance.fitView();
        setFlowKey(Date.now());
      }, 0);
    }
  }, [fitView]);

  useEffect(() => {
    return () => {
      setReactFlowInstance(null); // 销毁reactflow实例
    };
  }, []);

  const { takeSnapshot } = useUndoRedo<CanvasNode, CanvasEdge>();

  const {
    reactFlowWrapper,
    nodes,
    edges,
    keyBoardPanneRef,
    setNodes,
    onNodesChange,
    onSelectionChange,
    onEdgesChange,
    onEdgeSelect,
    onConnect,
    onDragOver,
    onDrop,
    setEdges,
    setViewport,
    createNote,
  } = useFlow(reactFlowInstance, flow, takeSnapshot);

  /**
   * 监听节点变化，更新flow数据
   * 用户手动修改节点，或者使用reactFlow实例的setNode、setEdge都会触发
   * 注意 这里是唯一修改flow的入口，禁止在其他位置修改 flow的引用
   */
  useEffect(() => {
    if (reactFlowInstance && flow) {
      console.log("数据更新 :>> ", reactFlowInstance.toObject());
      const { nodes, edges, viewport } = reactFlowInstance.toObject();
      flow.nodes = nodes;
      flow.edges = edges;
      flow.viewport = viewport;
    }
  }, [nodes, edges]);

  const [dropdownOpenEdgeId, setDropdownOpenEdgeId] = useState<string | null>(
    null
  ); // 用于追踪当前打开菜单的连线ID
  const startNodeInitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (startNodeInitTimerRef.current) {
        clearTimeout(startNodeInitTimerRef.current)
        startNodeInitTimerRef.current = null
      }
    }
  }, [])
  const dropdownOpenEdgeIdRef = useRef<string | null>(null);
  const onEdgeSelectRef = useRef(onEdgeSelect);
  const handleButtonClickRef = useRef<(edgeId: string) => void>(
    () => undefined
  );
  // 处理点击加号按钮时的操作，打开或关闭菜单
  const handleButtonClick = useCallback((edgeId: string) => {
    setDropdownOpenEdgeId((prev) => (prev === edgeId ? null : edgeId));
  }, []);

  useEffect(() => {
    dropdownOpenEdgeIdRef.current = dropdownOpenEdgeId;
  }, [dropdownOpenEdgeId]);

  useEffect(() => {
    onEdgeSelectRef.current = onEdgeSelect;
  }, [onEdgeSelect]);

  useEffect(() => {
    handleButtonClickRef.current = handleButtonClick;
  }, [handleButtonClick]);

  const edgeTypes = useMemo(
    () => ({
      customEdge: (edgeProps: EdgeProps) => (
        <CustomEdge
          {...edgeProps}
          selected={edgeProps.selected ?? false}
          isDropdownOpen={dropdownOpenEdgeIdRef.current === edgeProps.id}
          onButtonClick={(edgeId: string) =>
            handleButtonClickRef.current(edgeId)
          }
          onOptionSelect={(data: EdgeSelectPayload) => {
            onEdgeSelectRef.current(data);
            setDropdownOpenEdgeId(null);
          }}
        />
      ),
    }),
    []
  );

  const onNodeDragStart = useCallback(() => {
    // 👇 make dragging a node undoable
    takeSnapshot();
    // 👉 you can place your event handlers here
  }, [takeSnapshot]);

  const onSelectionDragStart = useCallback(() => {
    // 👇 make dragging a selection undoable
    takeSnapshot();
  }, [takeSnapshot]);

  const onEdgesDelete = useCallback(() => {
    // 👇 make deleting edges undoable
    takeSnapshot();
  }, [takeSnapshot]);

  const search = useSearch({ strict: false });
  const [activeTab, setActiveTab] = useState<"edit" | "api" | "analysis">(() => {
    const tab = (search as { tab?: string }).tab;
    if (tab === "platform-publish") return "api";
    if (tab === "analysis") return "analysis";
    return "edit";
  });

  return (
    <div className='flex h-full w-full min-w-0 flex-1 flex-col overflow-hidden'>
      <Header
        flow={flow as HeaderProps["flow"]}
        nodes={nodes as HeaderProps["nodes"]}
        onTabChange={(type: "edit" | "api" | "analysis") => setActiveTab(type)}
        preFlow={preFlow}
        onImportFlow={(importNodes, importEdges, importViewport) => {
          setNodes(importNodes as CanvasNode[]);
          setEdges(importEdges as CanvasEdge[]);
          setViewport(importViewport as WorkFlow["viewport"]);
        }}
        onPreFlowChange={() => {
          // 返回上一步前, 更新flow数据再对比
          const { nodes } = reactFlowInstance!.toObject();
          setNodes(nodes);
        }}
      ></Header>
      <div
        className={`min-h-0 flex-1 overflow-hidden ${activeTab !== "edit" ? "hidden" : ""} relative`}
      >
        <Sidebar
          onInitStartNode={(node: WorkflowNode) => {
            // start node
            const nodeId = `${node.type}_${generateUUID(5)}`;
            node.id = nodeId;
            if (!flow.nodes || flow.nodes.length === 0) {
              if (startNodeInitTimerRef.current) {
                clearTimeout(startNodeInitTimerRef.current)
              }
              startNodeInitTimerRef.current = setTimeout(() => {
                setNodes((currentNodes) => {
                  if (currentNodes.length > 0) return currentNodes
                  return [
                    {
                      id: nodeId,
                      type: "flowNode",
                      position: { x: window.innerWidth * 0.4, y: 20 },
                      data: node as FlowNodeData,
                    },
                  ]
                })
                startNodeInitTimerRef.current = null
              }, 500); // after init
            }
          }}
        />
        <main
          className='flex h-full flex-1 bg-background-main'
          tabIndex={-1}
          ref={keyBoardPanneRef}
        >
          <div className='size-full' ref={reactFlowWrapper}>
            <div className='size-full'>
              <ReactFlow
                key={flowKey}
                nodes={nodes}
                edges={edges}
                onInit={setReactFlowInstance}
                onNodesChange={onNodesChange} // rebuild?
                onEdgesChange={onEdgesChange} // rebuild?
                onConnect={onConnect}
                nodeTypes={nodeTypes}
                onPaneClick={() => {
                  setDropdownOpenEdgeId(null);
                  window.dispatchEvent(new CustomEvent("closeHandleMenu"));
                }}
                edgeTypes={edgeTypes}
                minZoom={0.1}
                maxZoom={8}
                proOptions={{ hideAttribution: true }}
                disableKeyboardA11y={true}
                // fitView
                className={themeBg === "logo" ? "flow-bg-logo" : undefined}
                onDragOver={onDragOver}
                onDrop={onDrop}
                onSelectionChange={onSelectionChange}
                onBeforeDelete={(e) =>
                  // 阻止start节点删除
                  Promise.resolve(
                    !e.nodes.some((node) => node.data.type === "start")
                  )
                }
                onEdgesDelete={onEdgesDelete}
                onNodeDragStart={onNodeDragStart} // 快照
                onSelectionDragStart={onSelectionDragStart} // 快照
                onNodesDelete={() => {
                  console.log("【删除节点】");
                  takeSnapshot();
                }} // 更新setEdges
                // 自定义线组件
                // connectionLineComponent={ConnectionLineComponent}
                // 校验连线合法性
                // onReconnect={onEdgeUpdate}
                // onReconnectStart={onEdgeUpdateStart}
                // onReconnectEnd={onEdgeUpdateEnd}
                style={{
                  backgroundImage:
                    themeBg === "gradient"
                      ? isDark
                        ? "radial-gradient(circle at center bottom, rgba(49,109,242,0.22) 2%, rgba(49,109,242,0.14) 30%, rgba(49,109,242,0.05) 60%, rgba(0,0,0,0) 100%)"
                        : "radial-gradient(circle at center bottom, rgba(49,109,242,0.28) 2%, rgba(49,109,242,0.18) 25%, rgba(49,109,242,0.06) 60%, rgba(0,0,0,0) 100%)"
                      : undefined,
                  backgroundRepeat: "no-repeat",
                  backgroundSize: "cover",
                }}
              >
                <Background
                  className='bg-background-main'
                  color={isDark ? '#3f3f46' : '#cbd5e1'}
                  variant={BackgroundVariant.Dots}
                />
                <Controls
                  position='bottom-left'
                  onCreateNote={createNote}
                ></Controls>
              </ReactFlow>
            </div>
          </div>
        </main>
      </div>
      <div
        className={`flex min-h-0 flex-1 overflow-hidden ${activeTab === "api" ? "" : "hidden"}`}
      >
        <ApiMainPage type={API_TYPE.FLOW} />
      </div>
      <div
        className={`min-h-0 flex-1 overflow-hidden ${activeTab === "analysis" ? "" : "hidden"}`}
      >
        <AnalysisStatistics flowId={Number(flow.id)} flowType={2} />
      </div>
    </div>
  );
}

const useFlow = (
  _reactFlowInstance: ReactFlowInstance<CanvasNode, CanvasEdge> | null,
  data: WorkFlow,
  takeSnapshot: () => void
) => {
  const reactFlowWrapper = useRef<HTMLDivElement | null>(null);

  const [nodes, setNodes] = useState<CanvasNode[]>(data.nodes as CanvasNode[]);
  const [edges, setEdges] = useState<CanvasEdge[]>(data.edges as CanvasEdge[]);
  const { setViewport } = useReactFlow<CanvasNode, CanvasEdge>();
  // console.log('nodes edges:>> ', nodes, edges);
  //update flow when tabs change
  useEffect(() => {
    setNodes((data?.nodes ?? []) as CanvasNode[]);
    setEdges(data?.edges ?? []);
    if (_reactFlowInstance) {
      setViewport(data?.viewport ?? { x: 140, y: 140, zoom: 0.5 });
      _reactFlowInstance.fitView();
    }
  }, [data, _reactFlowInstance, setEdges, setNodes, setViewport]);

  // 绑定快捷键
  const { keyBoardPanneRef, setLastSelection } = useKeyBoard(
    _reactFlowInstance,
    reactFlowWrapper
  );

  const onNodesChange = useCallback(
    (changes: NodeChange<CanvasNode>[]) =>
      setNodes((nds) => applyNodeChanges<CanvasNode>(changes, nds)),
    [setNodes]
  );
  const onEdgesChange = useCallback(
    (changes: EdgeChange<CanvasEdge>[]) =>
      setEdges((eds) => applyEdgeChanges<CanvasEdge>(changes, eds)),
    [setEdges]
  );
  const onConnect = useCallback(
    (params: Connection) => {
      takeSnapshot();
      let _nodes: CanvasNode[] = [];
      setNodes((x) => {
        _nodes = x;
        return x;
        // 触发此方法时，避免克隆节点。因为节点已经在组件内部被闭包捕获，直接更新节点会导致更新的是旧的节点，而不是最新的节点
        // return cloneDeep(x)
      });
      setEdges((eds) => {
        // 校验
        const _eds = filterUselessFlow(_nodes, eds);
        return addEdge(
          {
            ...params,
            type: "customEdge",
            // style: { stroke: "#024de3", strokeWidth: 2 },
            // className: 'stroke-foreground stroke-connection',
            animated: true,
          },
          _eds
        );
      });
    },
    [setEdges, setNodes, takeSnapshot]
  );

  // 拖拽结束样式
  const onDragOver = useCallback((event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.dataTransfer.types.some((t) => t === "flownodedata")) {
      event.dataTransfer.dropEffect = "move";
    } else {
      event.dataTransfer.dropEffect = "copy";
    }
  }, []);
  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      if (event.dataTransfer.types.some((t) => t === "flownodedata")) {
        takeSnapshot();
        const reactflowBounds =
          reactFlowWrapper.current!.getBoundingClientRect();
        const flowdata = JSON.parse(
          event.dataTransfer.getData("flownodedata")
        ) as { type: string; node?: WorkflowNode };

        const position = _reactFlowInstance!.screenToFlowPosition({
          x: event.clientX - reactflowBounds.left,
          y: event.clientY - reactflowBounds.top,
        });

        const nodeData = flowdata.node as FlowNodeData;
        const nodeId = `${nodeData.type}_${generateUUID(5)}`;
        nodeData.id = nodeId;
        // 增加节点
        setNodes((nds) => {
          const newName = autoNodeName(nds, nodeData.name);
          const newNode = initNode(nodeData);
          newNode.name = newName;
          return nds.concat({
            id: nodeId,
            type: "flowNode",
            position,
            data: newNode,
          });
        });
      } else if (event.dataTransfer.types.some((t) => t === "Files")) {
        // 拖拽上传
        // takeSnapshot();
        // uploadFlow(event.dataTransfer.files.item(0));
      }
    },
    // Specify dependencies for useCallback
    [setNodes, _reactFlowInstance, takeSnapshot]
  );

  const onEdgeSelect = (obj: EdgeSelectPayload) => {
    takeSnapshot();
    const { node, edgeId, position } = obj;
    const flowdata = cloneDeep(node) as { type: string; node: FlowNodeData };
    const nodeId = `${flowdata.node.type}_${generateUUID(5)}`;
    flowdata.node.id = nodeId;
    // 增加节点
    setNodes((nds) => {
      const newName = autoNodeName(nds, flowdata.node.name);
      const newNode = initNode(flowdata.node);
      newNode.name = newName;
      return nds.concat({
        id: nodeId,
        type: "flowNode",
        position: {
          x: position.x - 160,
          y: position.y - 100,
        },
        data: newNode,
      });
    });
    // 增加边
    setEdges((eds) => {
      const edge = eds.find((el) => el.id === edgeId)!;
      const leftEdge = {
        ...edge,
        selected: false,
        target: nodeId,
        id: `xy-edge__${edge.source}${edge.sourceHandle}-${nodeId}${edge.targetHandle}`,
      };
      const rightEdge = {
        ...edge,
        selected: false,
        source: nodeId,
        sourceHandle: "right_handle",
        id: `xy-edge__${nodeId}right_handle-${edge.target}${edge.targetHandle}`,
      };

      return eds.filter((el) => el.id !== edgeId).concat(leftEdge, rightEdge);
    });
  };

  // 监听来自自定义节点的Chang value
  useEffect(() => {
    // 定义事件监听器
    const handleNodeUpdate = (event: CustomEvent<NodeUpdateDetail>) => {
      const { nodeId, newData } = event.detail;
      // 根据 nodeId 和 newData 更新节点状态
      setNodes((nds) =>
        nds.map((node) =>
          node.id === nodeId
            ? ({ ...node, data: { ...node.data, ...newData } } as CanvasNode)
            : node
        )
      );
    };
    // del node
    const handleNodeDelete = (event: CustomEvent<string>) => {
      takeSnapshot();
      const nodeId = event.detail;
      setNodes((nodes) => nodes.filter((n) => n.id !== nodeId));
      setEdges((edges) =>
        edges.filter((ns) => ns.source !== nodeId && ns.target !== nodeId)
      );
    };

    // copy
    const handleCopy = async (event: CustomEvent<string[]>) => {
      const nodeIds = event.detail;
      const nodes = _reactFlowInstance!.getNodes() as CanvasNode[];
      // let edges = _reactFlowInstance.getEdges();

      const newNodes = await Promise.all(
        nodeIds.map(async (nodeId): Promise<CanvasNode> => {
          const node = nodes.find((n) => n.id === nodeId)!;
          const position = calculatePosition(nodes, {
            x: node.position.x + 100,
            y: node.position.y + 100,
          });
          if (node.type === "noteNode") {
            const newNodeId = `note_${generateUUID(5)}`;
            const nextNode: NoteCanvasNode = {
              id: newNodeId,
              type: "noteNode",
              data: {
                ...node.data,
                id: newNodeId,
              } as NoteNodeData,
              position,
              selected: false,
            };
            return nextNode;
          }
          const flowNode = node as FlowCanvasNode;
          const newNodeId = `${flowNode.data.type}_${generateUUID(5)}`;
          // id替换
          const data = JSON.parse(
            JSON.stringify(flowNode.data).replaceAll(nodeId, newNodeId)
          ) as FlowNodeData;
          // 复制报告节点中报告模板
          await copyReportTemplate(data);
          const nextNode: FlowCanvasNode = {
            id: newNodeId,
            type: "flowNode",
            position,
            data: {
              ...data,
              id: newNodeId,
            } as FlowNodeData,
            selected: false,
          };
          return nextNode;
        })
      );

      // 增加节点
      setNodes((nds) => {
        const _newNodes: CanvasNode[] = newNodes.map((node) => {
          if (node.type === "flowNode") {
            const flowNode = node as FlowCanvasNode;
            flowNode.data.name = autoNodeName(nds, flowNode.data.name);
            return flowNode;
          }
          return node;
        });
        const deselectedNodes = nds.map((e) => ({
          ...e,
          selected: false,
        })) as CanvasNode[];
        return deselectedNodes.concat(_newNodes);
      });
    };

    // add node by handle
    const handleAddNode = (event: CustomEvent<AddNodeByHandleDetail>) => {
      takeSnapshot();
      const { id, targetNode, isLeft, position } = event.detail;
      const newNode = cloneDeep(event.detail.newNode) as {
        type: string;
        node: FlowNodeData;
      };
      window.dispatchEvent(new CustomEvent("closeHandleMenu"));

      const nodeId = `${newNode.type}_${generateUUID(5)}`;
      newNode.node.id = nodeId;
      const reactflowBounds = reactFlowWrapper.current!.getBoundingClientRect();
      const pos = _reactFlowInstance!.screenToFlowPosition({
        x: position.x - reactflowBounds.left + (isLeft ? -300 : 80),
        y: position.y - reactflowBounds.top,
      });
      // 增加节点
      setNodes((nds) => {
        const newName = autoNodeName(nds, newNode.node.name);
        const _newNode = initNode(newNode.node);
        _newNode.name = newName;
        return nds.concat({
          id: nodeId,
          type: "flowNode",
          position: pos,
          data: _newNode,
        });
      });

      // let data: { type: string; node: WorkflowNode } = node
      // data.node.id = nodeId
      // // 增加边
      const edge = isLeft
        ? {
          animated: true,
          id: `xy-edge__${nodeId}right_handle-${targetNode.id}left_handle`,
          source: nodeId,
          sourceHandle: "right_handle",
          target: targetNode.id,
          targetHandle: "left_handle",
          type: "customEdge",
        }
        : {
          animated: true,
          id: `xy-edge__${targetNode.id}${id || "right_handle"}-${nodeId}left_handle`,
          source: targetNode.id,
          sourceHandle: id || "right_handle",
          target: nodeId,
          targetHandle: "left_handle",
          type: "customEdge",
        };
      setEdges((eds) => [edge, ...eds]);
    };

    // 删除输出节点连线
    const handleDelOutputEdge = (event: CustomEvent<OutputDelEdgeDetail>) => {
      const { nodeId } = event.detail;
      setEdges((eds) => eds.filter((ns) => ns.source !== nodeId));
    };

    // 监听自定义事件
    window.addEventListener("nodeUpdate", handleNodeUpdate as EventListener);
    window.addEventListener("nodeDelete", handleNodeDelete as EventListener);
    window.addEventListener("nodeCopy", handleCopy as unknown as EventListener);
    window.addEventListener("addNodeByHandle", handleAddNode as EventListener);
    window.addEventListener(
      "outputDelEdge",
      handleDelOutputEdge as EventListener
    );

    // 在组件卸载时移除事件监听
    return () => {
      window.removeEventListener(
        "nodeUpdate",
        handleNodeUpdate as EventListener
      );
      window.addEventListener("nodeDelete", handleNodeDelete as EventListener);
      window.removeEventListener(
        "nodeCopy",
        handleCopy as unknown as EventListener
      );
      window.removeEventListener(
        "addNodeByHandle",
        handleAddNode as EventListener
      );
      window.addEventListener(
        "outputDelEdge",
        handleDelOutputEdge as EventListener
      );
    };
  }, [_reactFlowInstance]);

  // 添加便签节点
  const handleAddNote = () => {
    takeSnapshot();
    const nodeId = `note_${generateUUID(5)}`;
    const reactflowBounds = reactFlowWrapper.current!.getBoundingClientRect();
    const pos = _reactFlowInstance!.screenToFlowPosition({
      x: reactflowBounds.width * 0.2,
      y: reactflowBounds.height * 0.9,
    });
    const position = calculatePosition(nodes, {
      x: pos.x + 50,
      y: pos.y + 50,
    });
    // 增加节点
    setNodes((nds) => {
      return nds.concat({
        id: nodeId,
        type: "noteNode",
        position,
        data: {
          id: nodeId,
          group_params: [],
          type: "note",
          value: "",
        },
      });
    });
  };
  // 选中节点
  const onSelectionChange = useCallback(
    (data: OnSelectionChangeParams<CanvasNode, CanvasEdge>) => {
      setLastSelection(data);
    },
    []
  );

  return {
    reactFlowWrapper,
    nodes,
    edges,
    keyBoardPanneRef,
    onNodesChange,
    onEdgesChange,
    onConnect,
    setViewport,
    onDragOver,
    onDrop,
    onSelectionChange,
    onEdgeSelect,
    setNodes,
    setEdges,
    createNote: handleAddNote,
  };
};

// 复制粘贴组件，支持跨技能粘贴
const useKeyBoard = (
  _reactFlowInstance: ReactFlowInstance<CanvasNode, CanvasEdge> | null,
  reactFlowWrapper: RefObject<HTMLDivElement | null>
) => {
  const keyBoardPanneRef = useRef<HTMLDivElement>(null); // 绑定快捷键
  const [lastSelection, setLastSelection] = useState<OnSelectionChangeParams<
    CanvasNode,
    CanvasEdge
  > | null>(null);
  const { setNodes, setEdges } = useReactFlow<CanvasNode, CanvasEdge>();

  useCopyPasteNode(
    keyBoardPanneRef.current,
    lastSelection,
    (newSelectNode, position) => {
      if (newSelectNode.nodes.some((node) => node.data.type === "start"))
        return;
      const bounds = reactFlowWrapper.current!.getBoundingClientRect();
      setNodes((nds) => {
        // TODO 合并到复制节点方法
        const newNodes = newSelectNode.nodes.map((node) => {
          const nodeId = `${node.data.type}_${generateUUID(5)}`;
          const newNode = JSON.parse(
            JSON.stringify(node).replaceAll(node.id, nodeId)
          );
          newNode.id = nodeId;
          newNode.data.id = nodeId;
          const newName = autoNodeName(nds, newNode.data.name);
          newNode.data.name = newName;
          // 复制报告节点中报告模板
          copyReportTemplate(newNode.data);
          // newNode.selected = false

          newNode.position = _reactFlowInstance!.screenToFlowPosition({
            x: position.x - bounds.left,
            y: position.y - bounds.top,
          });
          return newNode;
        });
        return [...newNodes, ...nds];
      });
    },
    (selectNode) => {
      // 删除线和node
      // takeSnapshot()
      const targetNodes = selectNode.nodes;
      const targetEdges = selectNode.edges;

      if (targetNodes.some((node) => node.data.type === "start")) return;
      setNodes((nodes) =>
        nodes.filter((n) => !targetNodes.some((el) => el.id === n.id))
      );
      setEdges((edges) =>
        edges.filter((ns) => !targetEdges.some((el) => el.id === ns.id))
      );
    },
    [_reactFlowInstance, setNodes]
  );

  return { keyBoardPanneRef, setLastSelection };
};
