import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Generates page numbers for pagination with ellipsis
 * @param currentPage - Current page number (1-based)
 * @param totalPages - Total number of pages
 * @returns Array of page numbers and ellipsis strings
 *
 * Examples:
 * - Small dataset (≤5 pages): [1, 2, 3, 4, 5]
 * - Near beginning: [1, 2, 3, 4, '...', 10]
 * - In middle: [1, '...', 4, 5, 6, '...', 10]
 * - Near end: [1, '...', 7, 8, 9, 10]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
  const maxVisiblePages = 5 // Maximum number of page buttons to show
  const rangeWithDots = []

  if (totalPages <= maxVisiblePages) {
    // If total pages is 5 or less, show all pages
    for (let i = 1; i <= totalPages; i++) {
      rangeWithDots.push(i)
    }
  } else {
    // Always show first page
    rangeWithDots.push(1)

    if (currentPage <= 3) {
      // Near the beginning: [1] [2] [3] [4] ... [10]
      for (let i = 2; i <= 4; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      // Near the end: [1] ... [7] [8] [9] [10]
      rangeWithDots.push('...')
      for (let i = totalPages - 3; i <= totalPages; i++) {
        rangeWithDots.push(i)
      }
    } else {
      // In the middle: [1] ... [4] [5] [6] ... [10]
      rangeWithDots.push('...')
      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    }
  }

  return rangeWithDots
}

/**
 * 将一维数组转换为树形结构
 * @param items 一维数组
 * @param options 配置选项
 * @param options.idKey 节点ID的字段名，默认 'id'
 * @param options.parentIdKey 父节点ID的字段名，默认 'parentId'
 * @param options.childrenKey 子节点数组的字段名，默认 'children'
 * @param options.rootParentValue 根节点的父ID值，默认 null
 * @returns 树形结构数组
 */
type TreeStructureResult<T> = {
  rootNodes: Array<T & { [key: string]: any }>;
  itemMap: Map<any, T & { [key: string]: any }>;
};
export function arrayToTree<T extends Record<string, any>>(
  items: T[],
  options: {
    idKey?: keyof T;
    parentIdKey?: keyof T;
    childrenKey?: string;
    rootParentValue?: any;
    filter?: (item: T) => boolean;
  } = {}
): TreeStructureResult<T> {
  // 设置默认配置
  const {
    idKey = 'id',
    parentIdKey = 'parentId',
    childrenKey = 'children',
    rootParentValue = null,
    filter
  } = options;

  // 先过滤数据（如果有过滤函数）
  const filteredItems = filter ? items.filter(filter) : [...items];

  // 创建节点映射表，方便快速查找
  const itemMap = new Map<any, T & { [key: string]: any }>();

  // 初始化所有节点，添加children属性
  const treeNodes = filteredItems.map(item => {
    const node = { ...item };
    node[childrenKey] = [];
    itemMap.set(node[idKey], node);
    return node;
  });

  // 构建树形结构
  const rootNodes: Array<T & { [key: string]: any }> = [];

  for (const node of treeNodes) {
    const parentId = node[parentIdKey];
    const parentNode = itemMap.get(parentId);

    if (parentNode) {
      // 如果找到父节点，添加到父节点的children中
      parentNode[childrenKey].push(node);
    } else if (parentId === rootParentValue) {
      // 如果是根节点，添加到根节点数组
      rootNodes.push(node);
    }
    // 如果既不是根节点也找不到父节点，则忽略该节点
  }

  return {rootNodes, itemMap};
}
