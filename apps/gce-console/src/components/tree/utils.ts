// src/components/Tree/utils.ts
import type { FieldNames, TreeDataNode } from './types';

const DEFAULT_FIELD_NAMES = {
  key: 'key',
  title: 'title',
  children: 'children',
};

export function getProp(fieldNames: FieldNames, node: TreeDataNode, prop: 'key' | 'title' | 'children'): any {
  const fields = { ...DEFAULT_FIELD_NAMES, ...fieldNames };
  return node?.[fields[prop]] || [];
}

export function getNodeKey(fieldNames: FieldNames, node: TreeDataNode): string | number {
  // return String(getProp(fieldNames, node, 'key'));
  return getProp(fieldNames, node, 'key');
}

export function getNodeTitle(fieldNames: FieldNames, node: TreeDataNode): React.ReactNode {
  return getProp(fieldNames, node, 'title') || 'Unnamed';
}

export function getNodeChildren(fieldNames: FieldNames, node: TreeDataNode, deep = false): TreeDataNode[] {
  return getProp(fieldNames, node, 'children') || [];
}
export function getAllNodesKeys(nodes: TreeDataNode[], fieldNames: FieldNames) {
  const result: (string | number)[] = [];
  (nodes || []).forEach((node) => {
    result.push(getNodeKey(fieldNames, node))
    result.push(...getAllChildKeys(node, fieldNames));
  })
  return result
}
export function getAllChildKeys(node: TreeDataNode, fieldNames: FieldNames): (string | number)[] {
  const children = getNodeChildren(fieldNames, node);

  const keys: (string | number)[] = [];
  for (const child of children) {
    const childKey = getNodeKey(fieldNames, child);
    keys.push(childKey);
    keys.push(...getAllChildKeys(child, fieldNames));
  }
  return keys;
  // return []
}

export function getParentKey(
  targetKey: string,
  tree: TreeDataNode[],
  fieldNames: FieldNames
): string | number | undefined {
  const fields = { ...DEFAULT_FIELD_NAMES, ...fieldNames };
  for (const node of tree) {
    const children = node[fields.children];
    if (children) {
      if (children.some((child: any) => getNodeKey(fieldNames, child) === targetKey)) {
        return getNodeKey(fieldNames, node);
      }
      const parent = getParentKey(targetKey, children, fieldNames);
      if (parent) return parent;
    }
  }
}
// 预处理：构建父节点映射 和 子节点 keys 映射
function buildTreeCache(
  tree: TreeDataNode[],
  fieldNames: FieldNames
): {
  parentMap: Map<string | number, string | number>;
  childKeysMap: Map<string | number, (string | number)[]>;
  treeMap: Map<string | number, TreeDataNode>;
} {
  //预处理数据
  const parentMap = new Map<string | number, string | number>();
  const childKeysMap = new Map<string | number, (string | number)[]>();
  const treeMap = new Map<string | number, TreeDataNode>()
  const traverse = (nodes: TreeDataNode[], parentKey?: string | number) => {
    for (const node of nodes) {
      const key = getNodeKey(fieldNames, node);
      treeMap.set(key, node)
      if (parentKey !== undefined) {
        parentMap.set(key, parentKey);
      }
      const subKeys = getAllChildKeys(node, fieldNames);
      childKeysMap.set(key, subKeys);
      // 继续遍历子节点
      const children = getNodeChildren(fieldNames, node) || [];
      if (children.length > 0) {
        traverse(children, key);
      }
    }
  };

  traverse(tree);
  return { parentMap, childKeysMap, treeMap };
}
export function updateParentKeys(
  checkKeys: string,
  keys: Set<string>,
  tree: TreeDataNode[],

  fieldNames: FieldNames
): Set<string | number> {
  const { parentMap, childKeysMap, treeMap } = buildTreeCache(tree, fieldNames)
  // console.log('parentMap', parentMap)
  // console.log('childKeysMap', childKeysMap)
  // console.log('treeMap', treeMap)
  const currentNode = findNode(tree, checkKeys, fieldNames);
  const newKeys = new Set<string | number>(keys);
  const parentKey = parentMap.get(checkKeys) // getParentKey(checkKeys, tree, fieldNames);
  // 重置当前节点的半选
  currentNode?.halfChecked && delete currentNode.halfChecked;
  const run = (parentKey?: string | number) => {
    if (parentKey) {
      // const node = findNode(tree, parentKey, fieldNames)
      const node = treeMap.get(parentKey) || {}
      // const subChilds = getAllChildKeys(node, fieldNames)
      const subChilds = childKeysMap.get(getNodeKey(fieldNames, node)) || [] //getAllChildKeys(node, fieldNames)
      const isAllChecked = subChilds.every((k) => newKeys.has(k))
      const isHalfChecked = subChilds.some((k) => newKeys.has(k))
      if (isAllChecked) {
        newKeys.add(parentKey)
        node.halfChecked && delete node.halfChecked
      } else if (isHalfChecked) {
        node.halfChecked = true;
      } else {
        node.halfChecked && delete node.halfChecked
        newKeys.delete(parentKey)
      }
    }
    // const ppKeys = getParentKey(parentKey, tree, fieldNames)
    const ppKeys = parentMap.get(parentKey as string | number) //getParentKey(parentKey, tree, fieldNames)
    if (ppKeys) {
      run(ppKeys)
    }
  }
  const update = (nodes: TreeDataNode[]) => {
    for (const node of nodes) {
      const nodeKey = getNodeKey(fieldNames, node);
      const children = getNodeChildren(fieldNames, node);
      if (children.length > 0) {
        const allChecked = children.every(child => newKeys.has(getNodeKey(fieldNames, child)));
        const anyChecked = children.some(child => newKeys.has(getNodeKey(fieldNames, child)));
        if (allChecked) {
          newKeys.add(nodeKey);
        } else {
          newKeys.delete(nodeKey);
        }
        update(children);
      }
      node.halfChecked && delete node.halfChecked
    }
  };
  // 先向下找
  update(tree);
  // 在向上找
  run(parentKey)

  return newKeys;
}

/**
 * 查找从根到目标节点的路径
 * @returns 路径上的所有 key 数组（包含自身），找不到返回 null
 */
export function findNodePath(
  tree: any[],
  targetKey: string | number,
  fieldNames: { key: string; children: string }
): string[] | null {
  const { key: keyField, children: childrenField } = fieldNames;

  function search(nodes: any[], path: string[]): string[] | null {
    for (const node of nodes) {
      const k = node[keyField];
      const children = node[childrenField] || [];
      const currentPath = [...path, k];

      if (k === targetKey) {
        return currentPath;
      }

      if (children.length > 0) {
        const result = search(children, currentPath);
        if (result) return result;
      }
    }
    return null;
  }

  return search(tree, []);
}

export function calculateExpandedKeys(
  treeData: any[],
  targetKeys: (string | number)[], // 可以是 selectedKeys 或 checkedKeys
  fieldNames: { key: string; children: string }
): string[] {
  const expandedKeysSet = new Set<string>();
  targetKeys.forEach(key => {
    const path = findNodePath(treeData, key, fieldNames);
    if (path) {
      // 加入路径上除最后一个（自己）外的所有父级
      path.slice(0, -1).forEach(k => expandedKeysSet.add(k));
    }
  });

  return Array.from(expandedKeysSet);
}
/**获取目标节点 */
/** 获取目标节点 */
export function findNode(
  treeData: any[] = [],
  key: string | number,
  fieldNames: FieldNames,
  treeDataMap: any = undefined
): any | undefined {
  if (treeDataMap && (treeDataMap.get(key))) {
    return treeDataMap.get(key)
  }
  for (const item of treeData) {
    const children = item[fieldNames.children || ''] || [];
    const itemKey = item[fieldNames.key || ''];

    if (itemKey === key) {
      return item; // ✅ 直接返回，终止递归
    }

    if (children && children.length) {
      const found = findNode(children, key, fieldNames, treeDataMap);
      if (found) {
        return found; // ✅ 找到就立即返回
      }
    }
  }
  return undefined; // 没找到
}


// 在 TreeNode 组件内部（或提取到 utils）
export function hasMatchingDescendant(
  node: TreeDataNode,
  fieldNames: FieldNames,
  searchValue: string
): boolean {
  if (!searchValue.trim()) return true;

  const title = getNodeTitle(fieldNames, node);
  if (String(title).toLowerCase().includes(searchValue.toLowerCase())) {
    return true;
  }

  const children = getNodeChildren(fieldNames, node);
  return children.some(child =>
    hasMatchingDescendant(child, fieldNames, searchValue)
  );
}
