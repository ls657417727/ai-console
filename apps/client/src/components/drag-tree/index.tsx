import { type CollisionDetection, DndContext, closestCenter, rectIntersection, pointerWithin, PointerSensor, KeyboardSensor, useSensor, useSensors, } from '@dnd-kit/core';
import {
  arrayMove, SortableContext, verticalListSortingStrategy, useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Loader, ArrowLeft } from 'lucide-react';
import SvgIcon from '../common/svg-icon';
import EmptyComp from '../common/empty-comp';
import { cn } from '@/lib/utils';
type FieldsName = {
  icon?: string;
  key: string;
  title?: string;
  children?: string;
}

type DragTreeProps = {
  /**树型数据 */
  treeData: any[],
  /**拖拽结束后改变的顺序 */
  onChange?: (exchange: any[], active?: any, over?: any) => void,
  /**默认展开 */
  defaultExpandedKeys?: string[],
  defaultExpandedAll?: boolean,
  /**自定义字段名 */
  fieldNames?: FieldsName,
  /** 行高 px*/
  rowHeight?: number
}
const DEFAULT_FIELDNAMES = {
  icon: 'icon',
  key: 'id',
  title: 'name',
  children: 'children'
}
/**适合同层拖拽排序，不能跨层级 */
const DragTree = ({
  rowHeight = undefined,
  treeData,
  onChange,
  fieldNames,
  defaultExpandedAll = false,
  defaultExpandedKeys = []
}: DragTreeProps) => {
  const lastFieldNames = Object.assign({}, DEFAULT_FIELDNAMES, fieldNames || DEFAULT_FIELDNAMES)
  const lastExpandKeys = defaultExpandedKeys || []
  // ✅ 展开状态：只控制是否渲染子节点
  const [expandedKeys, setExpandedKeys] = useState(new Set(lastExpandKeys));
  // ✅ 扁平化：用于排序，但保留 hasChildren 信息
  // const [flattenedItems,setFlatEnedItems] = useState([]);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor)
  );
  let outFlat: any[] = []
  const [dragId, setDragId] = useState<any>('');
  const flattenedItems = useMemo(() => {
    outFlat = []
    collect(treeData);
    return outFlat
  }, [treeData, expandedKeys])
  // ✅ 切换展开状态
  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  function collect(nodes: any[], depth = 0, parentId = null) {
    nodes.forEach((node) => {
      const key = node[lastFieldNames.key]
      outFlat.push({
        icon: node[lastFieldNames.icon],
        [lastFieldNames.key]: key,
        depth,
        parentId,
        hasChildren: !!node[lastFieldNames.children]?.length, // ✅ 关键：基于原始数据判断
      });

      // 仅当展开时，递归子节点（用于拖拽排序）
      if (node[lastFieldNames.children]?.length && expandedKeys.has(key)) {
        collect(node[lastFieldNames.children], depth + 1, key);
      }
    });
  };
  let dragStartNodeIndex = 0
  const handleDragStart = (event: any) => {
    // console.log('event',event)
    setDragId(event.active.id)
  }
  const handleDragMove = (event: any) => {

  }
  const getHasChildrenData = (treeData: any[], result: any[] = []) => {
    treeData.forEach((item) => {
      const _childs = item[fieldNames?.children as string]
      if (_childs && _childs.length > 0) {
        result.push(item)
        getHasChildrenData(_childs, result)
      }
    })
  }
  // ✅ 拖拽结束：仅重新排序，不修改 children 结构
  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setDragId(null) //拖拽结束，清除拖拽id
    if (!over) return;
    const oldIndex = flattenedItems.findIndex((item) => item[lastFieldNames.key] === active['id']);
    const newIndex = flattenedItems.findIndex((item) => item[lastFieldNames.key] === over['id']);
    if (oldIndex === newIndex) return;

    const { index: activeIndex, path: activePath, parent: activeParentNode } = findNodeIndexAndPathOptimized(treeData, active['id'], lastFieldNames) || {}
    const { index: overIndex, path: overPath, parent: overParentNode } = findNodeIndexAndPathOptimized(treeData, over['id'], lastFieldNames) || {}
    // 超出跨层级不排序
    if (activeParentNode?.[lastFieldNames.key] !== overParentNode?.[lastFieldNames.key]) {
      return
    }
    const sortedIds = flattenedItems.map((item) => item[lastFieldNames.key]);
    const newOrder = arrayMove(sortedIds, oldIndex, newIndex);

    // ✅ 重建树：保持每个节点的 children 不变，只调整顺序
    const keyToNode = new Map();
    const buildMap = (nodes: any[]) => {
      nodes.forEach((node) => {
        keyToNode.set(node[lastFieldNames.key], { ...node });
        if (node[lastFieldNames.children]) buildMap(node[lastFieldNames.children]);
      });
    };
    buildMap(treeData);

    // 按新顺序重组树
    const result: any[] = [];
    const parentMap = new Map(); // parentId -> children array

    newOrder.forEach((key) => {
      const node = keyToNode.get(key);
      if (!node) return;

      const parentId = flattenedItems.find((item) => item[lastFieldNames.key] === key)?.parentId;
      if (parentId === null || parentId === undefined) {
        result.push(node);
      } else {
        if (!parentMap.has(parentId)) {
          parentMap.set(parentId, []);
        }
        parentMap.get(parentId).push(node);
      }
    });

    // 将子节点重新挂载回父节点
    parentMap.forEach((children, parentId) => {
      const parent = keyToNode.get(parentId);
      if (parent) {
        parent[lastFieldNames.children] = children;
      }
    });
    onChange?.([...result], active, over)
  };
  const isDragArea = (item: any) => {
    if (dragId) {
      const { parent: parentNode } = findNodeIndexAndPathOptimized(treeData, dragId, lastFieldNames) || {};
      if (parentNode) {
        const childrenIds = (parentNode[lastFieldNames.children] || []).map((item: any) => item[lastFieldNames.key])
        if (childrenIds.includes(item[lastFieldNames.key])) {
          return true
        }
      } else {
        // 跟节点
        const roots = treeData.map((item) => item[lastFieldNames.key])
        if (roots.includes(item[lastFieldNames.key])) {
          return true
        }
      }
    } else {
      return false
    }

  }
  const [isFirst, setFirst] = useState(false)
  useEffect(() => {
    if (defaultExpandedAll && flattenedItems.length > 0 && !isFirst) {
      const result: any[] = []
      getHasChildrenData(treeData, result)
      const ids = result.map((item) => item[fieldNames?.key as string])
      setExpandedKeys(new Set(ids))
      setFirst(true)
    }
  }, [treeData])
  return <>
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      onDragStart={handleDragStart}
      onDragOver={handleDragMove}
    >
      <SortableContext items={flattenedItems.map((item) => item[lastFieldNames.key])} strategy={verticalListSortingStrategy}>
        <ul className="tree-root list-none p-0 m-0">
          {flattenedItems.map((item) => (
            <div key={item[lastFieldNames.key]} className={cn(isDragArea(item) && 'bg-layout')}>
              <TreeNode
                className={cn('my-0 transition-opacity',isDragArea(item) && 'opacity-80',dragId === item[lastFieldNames.key] && 'opacity-100')}
                fieldNames={lastFieldNames}
                rowHeight={rowHeight}
                node={item}
                key={item[lastFieldNames.key]}
                id={item[lastFieldNames.key]}
                title={getTitleByKey(treeData, item[lastFieldNames.key], lastFieldNames)}
                depth={item.depth}
                hasChildren={item.hasChildren}
                defaultExpandedAll={defaultExpandedAll}
                expandedKeys={expandedKeys}
                onToggle={() => toggleExpand(item[lastFieldNames.key])}
              />
            </div>
          ))}
          {flattenedItems.length === 0 && <EmptyComp></EmptyComp>}
        </ul>
      </SortableContext>
    </DndContext>
  </>

}
export default DragTree

// ✅ 从树中查找 title（因为 tree 是结构化的）
function getTitleByKey(nodes: any[], key: string, lastFieldNames: FieldsName): string {
  for (const node of nodes) {
    if (node[lastFieldNames.key] === key) return node[lastFieldNames.title as string];
    if (node[lastFieldNames.children as string]) {
      const found = getTitleByKey(node[lastFieldNames.children as string], key, lastFieldNames);
      if (found) return found;
    }
  }
  return '';
}
type TreeNodeProps = {
  id: string | number,
  key: string | number,
  title: string,
  depth: number,
  hasChildren: boolean,
  expandedKeys: Set<string | number>,
  defaultExpandedAll: boolean,
  rowHeight?: number,
  onToggle: Function,
  node: any,
  fieldNames: FieldsName
  className?: string;
}
// ✅ 树节点组件
function TreeNode({ className = '', id, key, title, depth, hasChildren, expandedKeys, defaultExpandedAll = false, rowHeight = undefined, onToggle, node, fieldNames = DEFAULT_FIELDNAMES }: TreeNodeProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    marginLeft: `${depth * 32}px`,
    height: rowHeight ? rowHeight + 'px' : ''
  };
  const isExpanded = hasChildren && (expandedKeys.has(id));
  return (
    <li
      key={id}
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={cn("tree-node text-sm text-text-primary font-[400] p-1 my-1 rounded hover:bg-[#E8EFFD] dark:hover:bg-[rgba(0,0,0,0.35)] flex items-center", className)}
    >

      {/* ✅ 只有真正有子节点的才显示 +/- */}
      {hasChildren && (
        <div onClick={(e) => { e.stopPropagation(); onToggle(); }}>
          {isExpanded ? <ChevronDown size={18}></ChevronDown> : <ChevronRight size={18}></ChevronRight>}
        </div>
      )}
      {/* 拖拽手柄 */}
      <div
        {...listeners}
        className="drag-handle w-full h-5 mr-2 px-1 cursor-move active:cursor-grabbing flex items-center"
        onClick={(e) => e.stopPropagation()}
      >
        {node['icon'] && <SvgIcon name={node['icon']} className='mr-1'></SvgIcon>}
        <span className="truncate">{title}</span>
      </div>
    </li>
  );
}
/**找同级下标和路径，以及父节点 */
function findNodeIndexAndPathOptimized(
  tree: any[],
  targetKey: string,
  fieldNames: FieldsName,
  parentPath: string[] = [],
  parent: any | null = null
): { index: number; path: string[], parent: any | null } | null {
  for (let i = 0; i < tree.length; i++) {
    const node = tree[i];
    const currentPath = [...parentPath, node[fieldNames.key]];

    if (node[fieldNames.key] === targetKey) {
      return {
        index: i,        // 当前节点在父 children 中的索引
        path: currentPath,
        parent: parent,
      };
    }

    if (node[fieldNames.children as string] && Array.isArray(node[fieldNames.children as string])) {
      const result = findNodeIndexAndPathOptimized(
        node[fieldNames.children as string],
        targetKey,
        fieldNames,
        currentPath,
        node
      );
      if (result) return result;
    }
  }
  return null;
}
