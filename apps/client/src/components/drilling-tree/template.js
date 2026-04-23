/**
 * 标签成员多组织 不级联
 * 使用场景：9、普通标签成员选择 11.群聊管理通讯录权限 12.会议管理app角色管理选择成员
 */
const treeBind1 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 1,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),

  // 用户 tag
  userTagFn: (data) => {
    return [{ type: 'warning', text: '后台加入' }];
  },

  // 是否开启 用户聚合
  userAggregation: true,

  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 人员组织选择半选 级联
 * 使用场景：8.自定义同步任务
 */
const treeBind2 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: true,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 1,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,
  // 不可选择的判断函数
  disabledFn: (data) => false,
  // 是否开启 用户聚合
  userAggregation: true,
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 人员单选
 * 使用场景：2.家属新增选关联教师
 */
const treeBind3 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 4,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 人员多选 只选人员 开启聚合
 * 使用场景：1.中心库、虚拟组织，手动设置负责人-选人
 */
const treeBind4 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 4,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),
  // 是否开启 用户聚合
  userAggregation: true,
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 人员多选 只选人员
 * 使用场景：1.中心库、虚拟组织，手动设置负责人-选人
 */
const treeBind5 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 4,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 组织选择 不级联
 */
const treeBind6 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 3,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 组织选择 级联
 */
const treeBind7 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: true,
  // 是否关联下级
  checkStrictly: true,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 3,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => false,
  // 主题 default  orgUser
  theme: 'orgUser',
};

/**
 * 组织选择 单选
 */
const treeBind8 = {
  // 是否在初始化时立即加载数据
  // initDataImmediately: true,
  // 数据源
  dataSource: [treeData['data']],
  // 树请求配置
  // treeRequest: null,
  // 树高度
  // heigth: 400,

  // 字段配置，用于定义节点数据结构
  fields: {
    value: (data) => (data.nodeType !== 4 ? data.id : data.sourceId),
    // value: 'sourceId',
    // value: 'id',
    label: 'name',
    children: 'children',
    virtualOrg: (data) => (data.nodeType === 2 ? '[虚] ' : ''),
  },
  // 是否多选模式
  multiple: false,
  // 选项数据类型 1: key, 2: object
  dataType: 'key',
  // 是否显示虚组织标识
  virtualOrg: true,

  // 1: 组织与人员 3: 只选组织 4：只选人员
  mode: 3,
  // 判断是否为组织的函数
  isOrgFn: (data) => data.nodeType !== 4,

  // 是否只能选叶子结点
  onlySelectLeafNode: false,
  // 叶子结点判断
  // leafNode: (data) => !data.children || data.children?.length == 0,
  leafNode: (data) => data.nodeType === 4,

  // 不可选择的判断函数
  disabledFn: (data) => (data.hasPermission == undefined ? false : !data.hasPermission),
  // 主题 default  orgUser
  theme: 'orgUser',
};
