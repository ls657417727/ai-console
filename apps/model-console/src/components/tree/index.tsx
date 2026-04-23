// src/components/Tree/Tree.tsx
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import TreeNode from './TreeNode';
import type { TreeDataNode, TreeProps } from './types';
import {
  calculateExpandedKeys, findNode,
  getAllChildKeys,
  getAllNodesKeys,
  getNodeChildren,
  getNodeKey,
  updateParentKeys
} from './utils';
import { check } from 'zod';

const DEFAULT_FIELD_NAMES = {
  key: 'id',
  title: 'label',
  children: 'children',
  parentKey: 'parentId'
};

/* export default */
const Tree = forwardRef(({
  treeData,
  treeDataMap = undefined,
  fieldNames = {},
  checkable = true,
  checkedKeys: controlledCheckedKeys,
  defaultCheckedKeys = [],
  onCheck,
  // onHalfChecks,

  noRenderNode = false,

  checkStrictly = true,

  selectable = false,
  selectedKeys: controlledSelectedKeys,
  defaultSelectedKeys = [],
  onSelect,

  defaultExpandedKeys = [],
  expandedKeys: controlledExpandedKeys,
  defaultExpandedAll = false,
  onExpand,

  searchValue = '',
  loadData,
  className,
}: TreeProps, ref) => {
  const { t } = useTranslation()
  const mergedFieldNames = { ...DEFAULT_FIELD_NAMES, ...fieldNames };
  // 处理 checkedKeys
  const [localCheckedKeys, setLocalCheckedKeys] = useState<Set<string | number>>(
    () => new Set(controlledCheckedKeys || defaultCheckedKeys)
  );
  const isControlledChecked = controlledCheckedKeys !== undefined;
  const finalCheckedKeys = isControlledChecked ? new Set(controlledCheckedKeys) : localCheckedKeys;
  // 处理 selectedKeys
  const [localSelectedKeys, setLocalSelectedKeys] = useState<Set<string | number>>(
    () => new Set(controlledSelectedKeys || defaultSelectedKeys)
  );
  const isControlledSelected = controlledSelectedKeys !== undefined;
  const finalSelectedKeys = isControlledSelected ? new Set(controlledSelectedKeys) : localSelectedKeys;

  // 处理 expandedKeys
  const [localExpandedKeys, setLocalExpandedKeys] = useState<Set<string | number>>(
    () => new Set(controlledExpandedKeys || defaultExpandedKeys)
  );
  const isControlledExpanded = controlledExpandedKeys !== undefined;
  const finalExpandedKeys = isControlledExpanded ? new Set<number | string>(controlledExpandedKeys) : localExpandedKeys;
  useEffect(() => {
    if (defaultExpandedAll) { //获取所有扩展的keys
      const expandedKeys = getAllNodesKeys(treeData, mergedFieldNames);
      setLocalExpandedKeys(new Set(expandedKeys))
      onExpand?.([...expandedKeys], { node: null, expanded: true })
    }
  }, [defaultExpandedAll, treeData])
  useEffect(() => {
    const defaultExpand = calculateExpandedKeys(treeData, [...Array.from(finalCheckedKeys), ...Array.from(finalSelectedKeys), ...Array.from(finalExpandedKeys)], mergedFieldNames)
    const expandedKeys = new Set([...defaultExpand, ...Array.from(finalExpandedKeys)])
    setLocalExpandedKeys(expandedKeys)
    onExpand?.([...expandedKeys], { node: null, expanded: true })
  }, [controlledSelectedKeys])
  const isMounted = useRef(false)
  // 默认选中
  // useEffect(() => {
  //   console.log('defaultCheckedKeys',defaultCheckedKeys)
  //   if (isMounted.current) {
  //     if (JSON.stringify(defaultCheckedKeys) !== JSON.stringify(finalCheckedKeys)) {
  //       setLocalCheckedKeys(new Set(controlledExpandedKeys || defaultCheckedKeys))
  //     }
  //   } else {
  //     isMounted.current = true;
  //   }
  // }, [defaultCheckedKeys])

  // 勾选处理--只能通过该方式改变选中
  const handleCheck = useCallback((key: string, node: TreeDataNode, checked: boolean) => {
    Promise.resolve().then(() => {
      const newKeys = new Set(finalCheckedKeys);
      const childKeys = getAllChildKeys(node, mergedFieldNames);
      // console.log('handleCheck',new Date().getTime())
      if (checked) {
        newKeys.add(key);
        finalCheckedKeys.add(key);
        checkStrictly && childKeys.forEach(k => newKeys.add(k));
      } else {
        newKeys.delete(key);
        finalCheckedKeys.delete(key);
        checkStrictly && childKeys.forEach(k => newKeys.delete(k));
      }
      const updatedKeys = checkStrictly ? updateParentKeys(key, newKeys as any, treeData, mergedFieldNames) : newKeys;
      const keyList = Array.from(updatedKeys);

      if (!isControlledChecked) {
        setLocalCheckedKeys(updatedKeys);
      }
      onCheck?.(keyList, { node });
    })
  }, [finalCheckedKeys, treeData, mergedFieldNames, isControlledChecked, onCheck]);
  const batchCheckKeys = useCallback((keys: any[]) => {
    if (!checkable) { //单选
      setLocalSelectedKeys(new Set())
      onSelect?.([], { node: null })
      return
    }
    const newKeys = new Set(keys);
    let updatedKeys = keys
    // 如果 updatedKeys 为空，minElement 会是 null
    if (checkStrictly && keys.length > 0) {
      const minElement =/*  keys.length === 1 ? { ...findNode(treeData, keys[0], mergedFieldNames, treeDataMap) } : */ updatedKeys
        .map(key => findNode(treeData, key, mergedFieldNames, treeDataMap))
        .reduce((min, current) => (current.level < min.level ? current : min));
      let upKeys = updateParentKeys(minElement.key, newKeys as any, treeData, mergedFieldNames)
      updatedKeys.push(...upKeys)
    }
    updatedKeys = [...new Set(updatedKeys)]
    if (!isControlledChecked) {
      setLocalCheckedKeys(new Set(updatedKeys));
    }
    onCheck?.(updatedKeys, { node: null })
  }, [finalCheckedKeys, treeData])
  // 计算半选状态
  const halfCheckedKeys = useMemo(() => {
    const visited = new Set<string | number>(); // ✅ 新增：记录已处理的 parentKey
    const halfKeys = new Set<string | number>();
    const findParentKeysFn = (nodes: TreeDataNode[], checkKeys: string | number = '') => {
      const findItem = findNode(nodes, checkKeys, mergedFieldNames, treeDataMap)
      const _parentKey = findItem?.[mergedFieldNames.parentKey] || ''
      if (_parentKey) {
        if (visited.has(_parentKey)) {
          return;
        }
        visited.add(_parentKey);
        const findParentItem = findNode(nodes, _parentKey, mergedFieldNames, treeDataMap);
        const children = getNodeChildren(mergedFieldNames, findParentItem);
        const allChecked = (children || []).every(child => finalCheckedKeys.has(getNodeKey(mergedFieldNames, child)));
        // const anyChecked = (children || []).some(child => finalCheckedKeys.has(getNodeKey(mergedFieldNames, child)));
        if (!allChecked) { //判断是否是所有子节点选择，选中了则不添加半选
          !halfKeys.has(_parentKey) && halfKeys.add(_parentKey);

        }
        findParentKeysFn(nodes, _parentKey);//是半选则继续向上查找
      }
    }
    const check = (nodes: TreeDataNode[]) => {
      finalCheckedKeys.forEach((checkKeys) => {
        findParentKeysFn(nodes, checkKeys)
      })
    }
    if (checkStrictly) {
      check(treeData)
    }
    // console.log('半选',halfKeys)
    // console.log('finalCheckedKeys',finalCheckedKeys)
    return halfKeys;
  }, [treeData, finalCheckedKeys, mergedFieldNames]);

  const handleExpand = useCallback((key: string) => {
    const newKeys = new Set(finalExpandedKeys);
    if (newKeys.has(key)) {
      newKeys.delete(key);
    } else {
      newKeys.add(key);
    }

    if (!isControlledExpanded) {
      setLocalExpandedKeys(newKeys);
    }

    const node = treeData.find(n => getNodeKey(mergedFieldNames, n) === key);
    onExpand?.(Array.from(newKeys), { node: node!, expanded: !finalExpandedKeys.has(key) });
  }, [finalExpandedKeys, treeData, mergedFieldNames, isControlledExpanded, onExpand]);

  const handleSelect = useCallback((key: string | number, node: TreeDataNode) => {
    const newKeys = new Set([key]); // 单选

    if (!isControlledSelected) {
      setLocalSelectedKeys(newKeys);
    }

    onSelect?.([key], { node });
  }, [isControlledSelected, onSelect]);
  // 外部调用节点状态
  useImperativeHandle(ref, () => ({
    getNode(id: string | number) {
      return findNode(treeData, id, mergedFieldNames, treeDataMap)
    },
    getCheckedKeys() {
      return [...finalSelectedKeys]
    },
    getCheckedNodes() {
      return [...finalCheckedKeys].map((item) => {
        return findNode(treeData, item, mergedFieldNames, treeDataMap)
      })
    },
    setChecked(key: string | number, newChecked: any) {
      // const newKeys = new Set([...finalCheckedKeys, ...localSelectedKeys]);
      const node = findNode(treeData, key, mergedFieldNames, treeDataMap)
      if (checkable) {
        handleCheck(key as string, node, newChecked)
      } else if (!checkable && selectable) {
        handleSelect(key, node)
      }
    },
    setSelectKey(key: string) {
      const node = findNode(treeData, key, mergedFieldNames, treeDataMap)
      !checkable && selectable && handleSelect(key, node)
    },
    setCheckedKeys(keys: string[]) {
      batchCheckKeys(keys)
    },
    clearCheckedKeys(keys?: string[]) {
      if (!keys || (keys && keys.length === 0)) {
        batchCheckKeys([])
      } else {
        const checkedKeys = new Set([]);
        const clearKeys = new Set([])
        const _keysSet = new Set(keys);
        finalCheckedKeys.forEach((value, key: any) => {
          // 没在清除队列
          if (!_keysSet.has(key)) {
            checkedKeys.add(key as never)
          } else {
            clearKeys.add(key as never)
          }
        })
        batchCheckKeys([...checkedKeys])
      }
    },
    /**获取半选 */
    getHalfCheckedKeys() {
      return Array.from(halfCheckedKeys)
    }
  }));
  return (
    <ul className={`w-full text-sm text-gray-700 select-none ${className}`}>
      {!noRenderNode && treeData.map(node => (
        <TreeNode
          key={getNodeKey(mergedFieldNames, node)}
          node={node}
          fieldNames={mergedFieldNames}
          level={0}
          expandedKeys={finalExpandedKeys}
          defaultExpandedAll={defaultExpandedAll}
          selectedKeys={finalSelectedKeys as any}
          checkedKeys={finalCheckedKeys as any}
          halfCheckedKeys={halfCheckedKeys}
          onNodeExpand={handleExpand as any}
          onNodeSelect={handleSelect}
          onNodeCheck={handleCheck as any}
          multiple={checkable || selectable === false}
          loadData={loadData}
          searchValue={searchValue}
        />
      ))}
      {treeData.length === 0 && <div className='px-3 py-2 text-sm text-muted-foreground text-center'>{t('common.noData')}</div>}
    </ul>
  );
})
export default memo(Tree)
