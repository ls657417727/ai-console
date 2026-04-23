import { useCallback, useEffect, useState } from "react";
import { type Edge, type Node, useReactFlow } from "@xyflow/react";
import { cloneDeep } from "lodash-es";

type FlowSnapshot<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  nodes: NodeType[];
  edges: EdgeType[];
};

export function useUndoRedo<NodeType extends Node = Node, EdgeType extends Edge = Edge>(
  maxHistorySize = 100
) {
  const [past, setPast] = useState<FlowSnapshot<NodeType, EdgeType>[]>([]); // 过去的历史记录（past）
  const [future, setFuture] = useState<FlowSnapshot<NodeType, EdgeType>[]>([]); // 和未来的历史记录（future)
  const { setNodes, setEdges, getNodes, getEdges } =
    useReactFlow<NodeType, EdgeType>();

  /**
   * 快照功能
   * 将上一次的状态保存到 past 中，并清空 future
   * if max = 2: [1,x,x] -> [x, x]
   * [x,x,new]
   */
  const takeSnapshot = useCallback(() => {
    setPast((old) => {
      const newPast = old.slice(
        old.length - maxHistorySize + 1,
        old.length
      );
      newPast.push({
        nodes: cloneDeep(getNodes()),
        edges: cloneDeep(getEdges()),
      });
      return newPast;
    });
    setFuture([]);
  }, [setPast, setFuture, getNodes, getEdges, maxHistorySize]);

  /**
   * 撤销
   * 将状态恢复到 past 中的上一个状态，并将当前状态保存到 future 中
   * past [x,x,x,del]
   * future [x,x,x,add当前]
   * undoCall(del)
   */
  const undo = useCallback(() => {
    const pastState = past[past.length - 1];

    if (pastState) {
      setPast((old) => {
        // let newPast = cloneDeep(old);
        let newPast = old.slice(0, old.length - 1);
        return newPast;
      });
      setFuture((old) => {
        // let newFuture = cloneDeep(old);
        let newFuture = old;
        newFuture.push({
          nodes: cloneDeep(getNodes()),
          edges: cloneDeep(getEdges()),
        });
        return newFuture;
      });
      setNodes(pastState.nodes);
      setEdges(pastState.edges);
    }
  }, [past, setFuture, setPast, getNodes, getEdges, setNodes, setEdges]);
  /**
   * 重做
   * 将状态恢复到 future 中的下一个状态，并将当前状态保存到 past 中
   * past [x,x,x,add当前]
   * future [x,x,x,del]
   * redoCall(del)
   */
  const redo = useCallback(() => {
    const futureState = future[future.length - 1];

    if (futureState) {
      setFuture((old) => {
        // let newFuture = cloneDeep(old);
        let newFuture = old.slice(0, old.length - 1);
        return newFuture;
      });
      setPast((old) => {
        // let newPast = cloneDeep(old);
        let newPast = old;
        newPast.push({
          nodes: cloneDeep(getNodes()),
          edges: cloneDeep(getEdges()),
        });
        return newPast;
      });
      setNodes(futureState.nodes);
      setEdges(futureState.edges);
    }
  }, [future, setFuture, setPast, getNodes, getEdges, setNodes, setEdges]);

  // 快捷键
  useEffect(() => {
    const keyDownHandler = (event: KeyboardEvent) => {
      if (event.key === "z" && (event.ctrlKey || event.metaKey) && event.shiftKey) {
        redo();
      } else if (event.key === "y" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        redo();
      } else if (event.key === "z" && (event.ctrlKey || event.metaKey)) {
        undo();
      }
    };

    document.addEventListener("keydown", keyDownHandler);
    return () => document.removeEventListener("keydown", keyDownHandler);
  }, [undo, redo]);

  return {
    clean: () => {
      setPast([]);
      setFuture([]);
    },
    takeSnapshot
  }
}
