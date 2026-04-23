import { isNotEmpty } from '@/lib/utils'
import objectPath from 'object-path';
import { useMemo, useState } from 'react';

type OPTIONS = {
  isInstall?: Function;
  transformation?: {
    value?: string | Function;
    showValue?: string | Function;
    label?: string | Function;
    children?: string | Function;
    disabled?: string | Function;
    /**自定义搜索，源数据 */
    searchFields?: string[]
  };
};
export type TREE = {
  id: string;
  showId?: string;
  label: string;
  children: TREE[];
  disabled?: boolean;
  parentIds?: Set<string>;

  data?: any;
};
export const getValue = <T>(data: any, key: string | number | Function): T => {
  if (typeof key === 'function') {
    return key(data);
  }
  return objectPath.get(data, key);
};
export const ROOT_ID = '3gu839g5ug2j482u42-gj43jhjh06='
export const useTreeMap = (opt: OPTIONS) => {
  const options = {
    isInstall: undefined,
    ...opt,
    transformation: {
      value: 'id',
      showValue: undefined,
      label: 'name',
      children: 'children',
      // disabled: (data) => data.nodeType !== 4,
      disabled: (data: any) => false,
      ...opt.transformation,
    },
  };

  const getRootNode = () => ({
    id: ROOT_ID,
    key: ROOT_ID,
    label: '全部',
    name: '全部',
    children: [],
    parent: null,
  });

  const [tree, setTree] = useState<TREE>(getRootNode);
  const [treeMap, setTreeMap] = useState(new Map<string, TREE>());
  const [keyword, setKeyword] = useState('');
  const fieldTreeList = useMemo(() => {
    const list: TREE[] = [];
    const searchFields = options.transformation.searchFields;
    treeMap.forEach((item: any, key) => {
      const flag = searchFields?.some((key) => {
        if ((item?.data?.[key] || '').includes(keyword)) {
          return true
        }
      })
      if (flag || item?.label?.includes(keyword) || String(item?.id)?.includes(keyword) || String(item?.showId)?.includes(keyword)) {
        list.push(item);
      }

    });
    return list;
  }, [keyword, treeMap]);
  const initTreeMap = (data: any, parentNode: any, level = 0) => {

    const children = getValue(data, options.transformation.children);
    const node = {
      id: getValue<string>(data, options.transformation.value),
      key: getValue<string>(data, options.transformation.value),
      showId: getValue<string>(data, options.transformation?.showValue || options.transformation.value),
      label: getValue<string>(data, options.transformation.label),
      [options.transformation.label as string]: getValue<string>(data, options.transformation.label),
      children: [],
      disabled: getValue<boolean>(data, options.transformation.disabled),
      parentIds: new Set([parentNode.id]),
      parentId: parentNode.id,
      data,
      parent: parentNode,
      level: level //层级
    };
    if (options?.isInstall && !options?.isInstall?.(data)) {
      return;
    }
    // 可能id为 int 0
    if (!isNotEmpty(node.id)) {
      return;
    }
    if (treeMap.has(node.id)) {
      const item = treeMap.get(node.id);
      item?.parentIds?.add(parentNode.id);
      if (item?.parentIds) {
        node.parentIds = item.parentIds;
      }
    } else {
      treeMap.set(node.id, node);
    }
    parentNode.children.push(node);
    if (children && Array.isArray(children)) {
      children?.map((child) => initTreeMap(child, node, level + 1));
    }
  };

  const initTree = (data: any) => {
    treeMap.clear();
    const root = getRootNode()
    const node = Array.isArray(data) ? data : [data];
    Object.assign(tree, root)
    setTree(tree)
    node?.map((child) => initTreeMap(child, root));
    setTreeMap(new Map<string, TREE>(treeMap))
    console.log('tree', treeMap)
  };

  return { tree, setTree, treeMap, fieldTreeList, initTree, keyword, setKeyword };
};
