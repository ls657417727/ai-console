// src/components/Tree/types.ts
export type TreeDataNode = {
  [key: string]: any;
};

export type FieldNames = {
  key?: string;
  title?: string;
  children?: string;
};

export type TreeProps = {
  /**树型数据 */
  treeData: TreeDataNode[];
  fieldNames?: FieldNames;
  className?: string;
  /**树形数据处理后的map对象 */
  treeDataMap?: Map<string, any>;
  /**严格模式，是否关联子级父级，默认 true */
  checkStrictly?: boolean;
  /**不渲染节点，默认 false */
  noRenderNode?: boolean;
  /**是否多选 默认 true */
  checkable?: boolean;
  /**绑定的多选的值 */
  checkedKeys?: (string | number)[];
  /**绑定的多选的默认值 */
  defaultCheckedKeys?: string[];
  /**多选事件 */
  onCheck?: (checkedKeys: (string | number)[], info: { node: TreeDataNode | null }) => void;
  /**获取半选状态的集合 */
  // onHalfChecks?: (checkedKeys: (string | number)[]) => void;
  /**是否单选，默认 false */
  selectable?: boolean;
  /**单选的值，数组长度为1 */
  selectedKeys?: (string | number)[];
  /**默认绑定的单选的值 */
  defaultSelectedKeys?: (string | number)[];
  /**单选事件 */
  onSelect?: (selectedKeys: (string | number)[], info: { node: TreeDataNode | null }) => void;
  /**默认扩展的keys */
  defaultExpandedKeys?: (string | number)[];
  /**可控的扩展keys */
  expandedKeys?: (string | number)[];
  /**默认展开所有 */
  defaultExpandedAll?: boolean;
  /**扩展事件 */
  onExpand?: (expandedKeys: (string | number)[], info: { node: TreeDataNode | null; expanded: boolean }) => void;
  /**搜索值 */
  searchValue?: string;
  /**加载数据-远程 */
  loadData?: (node: TreeDataNode) => Promise<void>;
};
