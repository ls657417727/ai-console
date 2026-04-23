import type { ReactNode } from 'react'

export type Fields = {
  value: string
  /**显示的值，学工号一般 默认sourceUserId */
  showValue: string
  children: string
  label: string
  virtualOrg: (item: any) => string
  /**自定义搜索，用户源数据字段，默认[] */
  searchFields?:string[]
}
export type Props = {
  /**是否过滤掉 选中的数据，回显时树形数据是否存在选中的id ，默认false，不过滤*/
  isFilterSelectData?:boolean
  className?: string
  /**是否立刻初始化data数据,默认值true */
  initDataImmediately?: boolean
  /**缓存key，用于树数据的缓存 cacheOrgAndUserTreeByCurSystem:当前系统组织人员 */
  cacheKey?: 'cacheOrgTree' | 'cacheOrgAndUserTree' | 'cacheUser' | 'cacheOrgAndUserTreeByCurSystem' | undefined
  dataSource?: any[] | any
  treeRequest?: object | any
  /**默认值id */
  nodeKey?: string
  height?: number
  fields?: Fields
  /**是否多选模式,默认值：true */
  multiple?: boolean
  /**是否关联下级 默认值： true */
  checkStrictly?: boolean
  /**刷新清除选中值 默认false */
  refreshClearKeys?: boolean
  /**回显的数据 */
  selectedData?: any[] | number | string
  /**选项数据类型 1: key, 2: object */
  dataType?: 'key' | 'object'
  /**dataType为 object 类型 需要的字段，默认包含 nodeKey, label */
  selectedDataObjectField?: string[]
  /**每项高度 */
  itemSize?: number
  /**是否显示虚组织标识 默认值：true */
  virtualOrg?: boolean
  /**是否只能选叶子结点 默认值：false */
  onlySelectLeafNode?: boolean
  /**联动选择全部上级组织 checkStrictly=false 且 multiple=true 且 是用户叶子节 时有效，默认值false */
  linkageParent?: boolean
  /**是否开启 用户聚合 默认值true */
  userAggregation?: boolean
  /**显示用户标签的地方 selectBox :选择人员框  all ；全部 ，默认值selectBox*/
  userTagPlace?: 'selectBox' | 'all'
  /** 1: 组织与人员,人员不强关联自己组织 2：选组织与人员，选人员必须强关联自己的组织 3: 只选组织 4：只选人员,默认值 1 */
  mode?: 1 | 2 | 3 | 4 | '1' | '2' | '3' | '4'
  /**主题 default  orgUser */
  theme?: 'default' | 'orgUser'
  /**自定义 主题文本
   *
   * {
      // selectBox: {
      // 	title1: '选择人员或部门',
      // 	title2: '选择人员或部门',
      // 	title3: '选择人员',
      // 	title4: '选择部门',
      // 	titleRight: '重置',
      // 	placeholder: '输入组织或人员搜索',
      // },
      // selectOrgBox: {
      // 	title: '选择部门',
      // 	placeholder: '输入组织搜索',
      // 	dialogUnit: '人',
      // },
      // selectUserBox: {
      // 	title: '选择人员',
      // 	titleRight1: '切换人员平铺',
      // 	titleRight2: '切换组织聚合',
      // 	placeholder1: '输入组织搜索', // 平铺组织
      // 	placeholder2: '姓名或工号搜索', // 人员
      // },
    }
   */
  themeText?: object | any
  /**组织架构项自定义插槽渲染 */
  orgItemCellRender?: (...rest: any) => ReactNode
  /**组织架构项自定义插槽渲染 */
  userItemCellRender?: (...rest: any) => ReactNode
  itemCellRender?: (...rest: any) => ReactNode

  /**叶子结点判断 */
  leafNode?: (node: any) => boolean
  /**1,2,3组织 ,4：人员 5：组织 */
  isOrgFn?: (node: any) => boolean
  /**不可选择，如果默认选择了一些数据，则不能删除清除 */
  disabledFn?: (node: any) => boolean
  /**用户 tag； theme=orgUser 有效 */
  userTagFn?: (node: any) => any
  /**已选组织/标签点击弹窗的成员列表请求，返回用于弹窗展示的用户节点 */
  selectedOrgDialogUserRequest?: (node: any) => Promise<any[]>
  /**抛出事件 */
  onChange?: (...rest: any) => any
  onHalfChange?: (...rest: any) => any
  onUpdateSelectedData?: (...rest: any) => any
  onValidate?: (...rest: any) => any
  onTreeMapChange?: (...rest: any) => any
}
export default {
  initDataImmediately: {
    type: Boolean,
    default: true,
  },
  // 缓存key，用于树数据的缓存
  cacheKey: {
    type: String,
    default: '',
  },
  dataSource: {
    type: Array,
    default: () => [],
  },
  treeRequest: {
    type: Object,
    default: () => null,
  },
  nodeKey: {
    type: String,
    default: 'id',
  },
  heigth: {
    type: Number,
    default: 400,
  },
  fields: {
    type: Object,
    default: () => ({
      // value: 'id',
      // showValue: 'id',
      children: 'children',
      label: 'name',
      virtualOrg: (item: any) => (item.physical === false ? '[虚] ' : ''),
    }),
  },
  isOrgFn: {
    type: Function,
    //  4：人员 5：组织
    default: (node: any) => {
      return node.dataType == 5
    },
  },
  // 是否多选模式
  multiple: {
    type: Boolean,
    default: true,
  },
  // 是否关联下级
  checkStrictly: {
    type: Boolean,
    default: true,
  },
  // 回显的数据
  selectedData: {
    type: [Array, Number, String],
    default: () => [],
  },
  // 选项数据类型 1: key, 2: object
  dataType: {
    type: String,
    default: 'key',
  },
  // dataType为 object 类型 需要的字段，默认包含 nodeKey, label
  selectedDataObjectField: {
    type: Array,
    default: ['nodeType', 'parentId', 'entityType', 'dataType'],
  },
  // 每项高度
  itemSize: {
    type: Number,
    default: 40,
  },
  // 是否显示虚组织标识
  virtualOrg: {
    type: Boolean,
    default: true,
  },
  // 是否只能选叶子结点
  onlySelectLeafNode: {
    type: Boolean,
    default: false,
  },
  // 叶子结点判断
  leafNode: {
    type: Function,
    default: (node: any) => {
      return !node.children || node.children?.length == 0
    },
  },
  mode: {
    type: [String, Number],
    default: 1, // 1: 组织与人员,人员不强关联自己组织 2：选组织与人员，选人员必须强关联自己的组织 3: 只选组织 4：只选人员
  },
  // 不可选择
  disabledFn: {
    type: Function,
    default: (node: any) =>
      node.hasPermission == undefined ? false : !node.hasPermission,
  },
  // 联动选择全部上级组织 checkStrictly=false 且 multiple=true 且 是用户叶子节 时有效
  linkageParent: {
    type: Boolean,
    default: false,
  },
  // 是否开启 用户聚合
  userAggregation: {
    type: Boolean,
    default: true,
  },
  userTagPlace: {
    type: String,
    default: 'selectBox', // 显示用户标签的地方 selectBox :选择人员框  all ；全部
  },
  // 用户 tag； theme=orgUser 有效
  userTagFn: {
    type: Function,
    // default: (node) => {
    // 	return [{ type: 'warning', text: '后台加入' }];
    // },
  },
  // 主题 default  orgUser
  theme: {
    type: String,
    default: 'orgUser',
  },
  // 自定义 主题文本
  themeText: {
    type: Object,
    default: () => ({
      // selectBox: {
      // 	title1: '选择人员或部门',
      // 	title2: '选择人员或部门',
      // 	title3: '选择人员',
      // 	title4: '选择部门',
      // 	titleRight: '重置',
      // 	placeholder: '输入组织或人员搜索',
      // },
      // selectOrgBox: {
      // 	title: '选择部门',
      // 	placeholder: '输入组织搜索',
      // 	dialogUnit: '人',
      // },
      // selectUserBox: {
      // 	title: '选择人员',
      // 	titleRight1: '切换人员平铺',
      // 	titleRight2: '切换组织聚合',
      // 	placeholder1: '输入组织搜索', // 平铺组织
      // 	placeholder2: '姓名或工号搜索', // 人员
      // },
    }),
  },
}
