
import type { Props } from './type'
import SvgIcon from '../common/svg-icon'
import { useTreeMap, getValue, type TREE, ROOT_ID } from './data';
import { UserCard } from './components/UserCard';
import { OrgCard } from './components/OrgCard'
import { Card } from './components/Card';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { globalCacheData, setGlobalCacheData, resetGlobalCacheData } from './global';
import { cloneDeep as deepClone } from 'lodash-es';
import './css/index.scss'
import './css/icon.css'
import { Input } from '@gce/ui/components/input';
import EmptyComp from '../common/empty-comp';
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import Tree from '../tree';
import Dialog from '../common/dialog';
import { useTranslation } from "react-i18next";
import { FixedSizeList as VirtualList } from 'react-window';
import Loading from '../common/loading';
import changeSvg from './icon/change.svg'
import { ChevronLeft } from 'lucide-react';
import OrgSvg from './icon/org.svg'
import UserSvg from './icon/user.svg'
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
/**
 *
 * @param cacheKey 定义 cacheOrgTree 缓存组织树  cacheOrgAndUserTree 缓存组织树和人员  cacheUser 缓存人员
 *
 * @returns
 */
const DATASOURCE_STATIC_DEFAULT: [] = [] //解决datasource监听引用值变化的问题
const DrillingTree = ({ initDataImmediately = true, cacheKey = undefined, dataSource = DATASOURCE_STATIC_DEFAULT, treeRequest = null, nodeKey = 'id', height = 400, fields = {
  showValue: 'sourceUserId', value: 'id', children: 'children', label: 'name', searchFields: [], virtualOrg: (item) => item.physical === false ? '[虚] ' : '',
},
  onTreeMapChange = undefined, refreshClearKeys = false,
  multiple = true, checkStrictly = true, selectedData = [], isFilterSelectData = false, dataType = 'key', selectedDataObjectField = ['nodeType', 'parentId', 'entityType', 'dataType'], itemSize = 40, virtualOrg = true, onlySelectLeafNode = false, mode = 1,
  linkageParent = false, userAggregation = true, userTagPlace = 'selectBox', theme = 'orgUser', themeText = {}, className = '', userTagFn = () => { }, leafNode = node => {
    return !node.children || node.children?.length == 0
  }, disabledFn = node => {
    return node?.hasPermission == undefined ? false : !node?.hasPermission
  }, isOrgFn = (node) => {
    return node.dataType == 5
  }, selectedOrgDialogUserRequest = undefined, onUpdateSelectedData = undefined, onChange = undefined, onValidate = undefined, onHalfChange = undefined, orgItemCellRender = undefined, userItemCellRender = undefined, itemCellRender = undefined
}: Props
) => {
  const { t, i18n } = useTranslation()
  // 判断当前语言是否为英文
  const isEnglish = i18n.language.startsWith('en'); // 推荐
  if (!fields.virtualOrg) {
    // 设置国际化
    fields.virtualOrg = (item) => item.physical === false ? t('components.drillingTree.xu') : ''
  }
  const emptyCompClass = `absolute top-[70%] translate-y-[-50%] left-0 pt-0 h-[50%] overflow-visible`
  // 定义一个布尔类型的响应式引用变量loading，用于控制加载状态的显示与隐藏
  const [loading, setLoading] = useState(false);
  const [halfCheckKeys, setHalfCheckChange] = useState([])
  // 使用 useTreeMap 钩子初始化树形结构数据
  const { treeMap, tree, fieldTreeList, initTree, keyword, setTree, setKeyword } = useTreeMap({
    // 只选组织时，不把用户节点加到组织树
    isInstall: mode === 3 ? isOrgFn : undefined,
    // 指定字段进行数据转换
    transformation: {
      // value: nodeKey || 'id',
      ...fields,
      value: fields.value ?? (nodeKey || 'id'), // 仅当 fields.value 不存在时用默认值
    },
  });
  useEffect(() => {
    onTreeMapChange?.(treeMap)
  }, [treeMap])
  // 定义一个引用类型的响应式引用变量treeRef，用于获取el-tree组件的引用，以便于后续操作
  const treeRef = useRef<any>(null);
  const [elTreeBind, setElTreeBind] = useState<any>(null);

  const _checkStrictly = useMemo(() => (multiple ? checkStrictly : false), [multiple, checkStrictly]); // 多选时，支持级联，否则不支持
  // 定义一个变量，用于停止监视selectedData的变化
  // 初始值为undefined，将在后续逻辑中根据需要被赋值为一个函数
  let [stopWatchSelectedData, setStopWatchSelectedData] = useState<undefined | Function>(undefined);
  // 计算属性：获取当前选中的树节点的键值数组
  // const checkedKeys = useMemo<string[]>(() => treeRef.current?.getCheckedKeys() || [], [elTreeBind]);
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])

  // 计算属性：获取当前选中的树节点对象数组
  const checkedLists = useMemo<any[]>(() => {
    // return checkedKeys.map((item) => treeRef.current?.getNode(item))
    // return checkedKeys.map((item) => (treeMap.get(item)))
    return checkedKeys.map((item) => (getNode(item)))
  }, [elTreeBind, checkedKeys]);

  // 计算属性：提取选中节点的data属性数组
  const checkedDatas = useMemo<any[]>(() => checkedLists?.map((item) => item?.data), [checkedLists]);

  // 计算属性：创建一个Map，用于快速查找选中的节点对象
  const checkedMap = useMemo(() => new Map(checkedLists?.map((item) => [item?.id, item])), [checkedLists]);

  // 计算属性：创建一个Map，用于快速查找半选中的节点对象
  const HalfCheckedNodes = useMemo(() => {
    return new Map(halfCheckKeys?.map((item) => [item, getNode(item)]) || [])
  }, [elTreeBind, checkedLists, halfCheckKeys]);


  // 当前选中节点的ID
  const [currentNodeId, setCurrentNodeId] = useState(ROOT_ID);
  const [currentNode, setCurrentNode] = useState<TREE | undefined>(undefined)
  // 根据当前选中节点的ID计算当前节点的信息
  useEffect(() => {
    Promise.resolve().then(() => {
      if (currentNodeId === tree?.id) {
        // 映射并过滤树的子节点，确保它们都有效
        const children = tree.children.map((item) => { return getNode(item.id) }).filter(Boolean);
        // 返回根节点及其处理后的子节点
        setCurrentNode({ ...tree, key: tree.id, children } as TREE);
      }
      // 否则，直接获取当前选中节点的信息
      setCurrentNode(getNode(currentNodeId));
      getHalfCheckFn()
    })
  }, [currentNodeId, tree, elTreeBind])
  // 计算当前节点的路径信息
  const currentPath = useMemo(() => {
    // 获取当前节点的路径，不包括树的根节点
    const paths = getPath(currentNode, true);
    // 将树的根节点添加到路径的最前面
    paths.unshift({ ...tree, key: tree?.id });
    return paths;
  }, [currentNode, tree]);

  // 计算当前节点路径上的所有用户节点
  const currentPathUser = useMemo(() => getChildrenKey(currentNode, false, 'user', false), [currentNode]);

  // 根据当前路径上的用户节点计算当前路径的状态
  const currentPathState = useMemo(() => {
    if (currentPathUser.every((key) => checkedMap.has(key))) {
      return 1;
    }
    if (currentPathUser.some((key) => checkedMap.has(key))) {
      return -1;
    }
    return 0;
  }, [currentPathUser, checkedMap]);

  // 定义一个计算属性列表，用于显示当前路径上的用户节点
  const list = useMemo<any[]>(() => {
    // 当存在搜索关键字时
    if (keyword) {
      // 根据关键字过滤节点，返回匹配节点的数组，如果没有匹配结果则返回空数组
      return fieldTreeList?.map((item) => getNode(item.id))?.filter(Boolean) || [];
    }
    // 当不存在搜索关键字时
    // 使用Map对象筛选当前节点的子节点，去除重复项，并将其转换为数组形式返回
    // 这里使用Map的目的是确保子节点的唯一性，避免重复的子节点出现在列表中
    //@ts-ignore
    return [...new Map(currentNode?.children?.map((child) => [child.key, child]) || []).values()];
  }, [currentNode, fieldTreeList]);
  // const hasSetSelected = useRef(false); // 用于控制只执行一次（替代 stopWatch）
  useEffect(() => {
    initDataImmediately && initData()
  }, [dataSource]);
  useEffect(() => {
    // 只有 selectedData 存在、tree 已准备好、且未设置过时才执行  && !hasSetSelected.current
    if (selectedData && (selectedData as string | any[]).length > 0 && tree) {
      const keys = getDefaultSelectKeys();
      !isFilterSelectData && setTreeBind(keys)
      // console.log('keys', keys, treeMap)
      // 回显过滤掉不在组织树里面的id，防止删除用户
      isFilterSelectData && setTreeBind(keys.filter((key) => treeMap.get(key) ? true : false));
      // hasSetSelected.current = true;
    }
  }, [selectedData, tree]); // 依赖 selectedData 和 tree 状态
  const { message } = useToast()
  /**
   * 处理节点选中状态变化的函数
   * @param {string | string[]} id - 节点的ID，或者ID数组
   * @param {boolean | undefined} checked - 节点的选中状态，如果未定义，则切换当前状态
   */
  const onClickChecked = (id: string | string[], checked: boolean | undefined = undefined, isAllChildFlag = false) => {
    // 根据传入的checked参数和当前选中状态计算新的选中状态
    // console.log('id', id, checkedKeys)
    // console.log('是否可选择',isSelect(id as string))
    // console.log('是否全选child',isAllChildFlag)
    const currentChecked = checkedMap.has(id)
    const newChecked = checked !== undefined ? checked : !currentChecked;
    // console.log('是否选中',newChecked)

    // 如果id是一个数组，则遍历数组中的每个id调用onClickChecked
    if (Array.isArray(id)) {
      if (isAllChildFlag) {
        const _checked = id.filter((key) => isSelect(key));
        // const _checked = id
        //不能选中的keys，不能清除
        // const noSelectKeys = id.filter((key) => !isSelect(key));
        // 全选
        if (newChecked) {
          treeRef.current?.setCheckedKeys([...new Set([..._checked, ...checkedKeys])], newChecked)
        } else {
          // 清除id选中的,_checked不为空才清除
          id.length > 0 && _checked.length > 0 && treeRef.current?.clearCheckedKeys(_checked);
        }
      } else {
        id.map((_) => onClickChecked(_, checked));
      }
      return;
    }

    // 判断是否可选择
    if (!isSelect(id)) {

      return;
    }

    // 如果不支持多选，则先清除所有选中状态，再设置当前节点的选中状态
    if (!multiple) {
      // 清除上一个值
      treeRef.current?.setCheckedKeys([]);
      treeRef.current?.setChecked(id, newChecked);
      if (checkedKeys.includes(id)) {
        // 清除
        treeRef.current?.setCheckedKeys([]);
      }
      return;
    } else {
      // 如果支持多选，则直接设置当前节点的选中状态
      treeRef.current?.setChecked(id, newChecked);
      // 联动选择全部上级组织 checkStrictly=false 且 multiple=true 且 未被选中 且 是用户叶子节 时有效
      // console.log(!currentChecked && linkageParent && !checkStrictly && multiple)
      if (!currentChecked && linkageParent && !checkStrictly && multiple) {
        const node = getNode(id)
        if (isOrgFn && !isOrgFn(getData(node))) {
          const ids = getPath(node)?.map((_node) => _node.key).filter(Boolean);
          onClickChecked(ids, true);
        }
      }
    }
  };
  const [root, setRoot] = useState<TREE[]>([])
  // 定义一个可变的响应式引用变量scrollRef，用于后续的滚动操作
  const scrollRef = useRef<any>(null);

  /**
   * 处理节点点击事件的函数
   * 当点击没有子节点的节点时，函数不会进行任何操作
   * 如果节点有子节点，则更新当前选中节点的ID，并平滑滚动到指定位置
   * 如果当前有搜索关键词，则清空关键词
   *
   * @param {Object} node - 被点击的节点信息，包含节点的关键字和子节点等信息
   */
  const onClickNode = (node: any) => {
    // 检查节点是否有子节点，如果没有则直接返回，不执行后续操作
    if (!node.children?.length) {
      return;
    }
    // currentNodeId = node.key;
    setCurrentNodeId(() => {
      setTimeout(() => {
        // 调用scrollRef的scrollTo方法，平滑滚动到指定位置
        scrollRef.current?.scrollTo?.({
          left: 99999,
          behavior: 'smooth',
        });
      }, 0);
      return node.key
    })

    // 如果存在搜索关键词，清空关键词
    if (keyword) {
      // keyword = '';
      setKeyword('')
    }
  };

  /**
   * 获取子节点key
   * @param node
   * @param containCurrent 是否包含当前节点
   * @param type 获取节点类型
   * @param containChildren 是否包含子节点
   */
  function getChildrenKey(node: any, containCurrent = false, type = 'org', containChildren = true) {
    const list = new Set<string>();
    const getFn = (_node: any) => {
      const data = getData(_node);
      if (containChildren && _node.children && Array.isArray(_node.children)) {
        _node.children.map(getFn);
      }
      if (data && type === 'org' && !isOrgFn?.(data)) {
        return;
      }
      if (data && type === 'user' && isOrgFn?.(data)) {
        return;
      }
      isSelect(_node.key) && list.add(_node.key);
    };
    if (containCurrent) {
      getFn(node);
    } else {
      node?.children?.map(getFn);
    }
    return [...Array.from(list)];
  };

  /**
   * 根据节点ID获取节点实例
   * @param {string} id - 节点的唯一标识符
   * @returns {Object|null} - 返回找到的节点实例或null
   */
  function getNode(id: string) {
    if (treeMap.size) {
      // return treeMap.get(id) || (null as any) //不存在该数据
      if (id === ROOT_ID) {
        return tree
      }
      return treeMap.get(id) || ({
        id: id,
        key: id,
        name: id,
        label: id,
        children: [],
        data: {
          id: id,
          name: id
        }
      }) //不存在该数据显示id
    }
    // return treeRef.current?.getNode(id)
  };

  /**
   * 获取指定节点的父节点信息
   * @param {string} id - 节点的唯一标识符
   * @returns {Array} - 包含父节点信息的数组，每个父节点包括id、label和path属性
   */
  function getParent(id: string) {
    // 获取父节点ID数组，若无父节点则为空数组
    const parentIds = [...(treeMap.get(id)?.parentIds || [])];
    // 根据父节点ID获取节点实例，并过滤掉无效节点
    const nodes = parentIds.map((id) => getNode(id)).filter(Boolean);
    // 构建并返回父节点信息数组
    return nodes.map((node: any) => ({
      id: node.key as string,
      label: getLabel(node) as string,
      path: getPath(node, true)?.map(getLabel) as string[],
    }));
  };

  /**
   * 获取从根节点到指定节点的路径
   * @param {Object} node - 节点实例
   * @param {boolean} [containCurrent=false] - 是否包含当前节点在路径中
   * @returns {Array} - 节点路径数组，包含从根节点到当前节点的所有节点
   */
  function getPath(node: any, containCurrent = false) {
    // 如果指定的节点不存在，则返回空数组
    if (!getNode(node?.key)) {
      return [];
    }
    // 定义获取节点路径的递归函数
    const getFn = (_node: any) => {
      const path: (typeof node)[] = [];
      if (_node) {
        _node.id !== tree.id && path.push(_node);
        if (_node?.parent) {
          path.push(...getFn(_node.parent));
        }
      }
      return path;
    };
    // 根据containCurrent参数决定是否包含当前节点在路径中
    if (containCurrent) {
      return getFn(node).reverse();
    }
    return getFn(node?.parent).reverse();
  }
  ;
  //tree会卡顿 模拟异步加载
  const loadData = (node: any) => {
    const fieldsChild = fields['children']
    const fieldsKey = fields['value']
    return new Promise<{ id: string; name: string; isLeaf?: boolean }[]>((resolve) => {
      const key = node[fieldsKey];
      setTimeout(() => {
        const childs = treeMap.get(key)?.[fieldsChild as keyof TREE] || [];
        // const children = childKeys.map((childKey) => ({
        // 	id: childKey,
        // 	name: titleMap[childKey] || childKey,
        // 	isLeaf: !mockApi[childKey], // 如果没有子级，则为叶子节点
        // }));
        const _ = childs.map((node: any) => ({
          ...node,
          [fieldsChild]: [],
          isLeaf: (node[fieldsChild] || []).length === 0
        }))
        resolve(_);
      }, 200); // 模拟网络延迟
    });
  };
  // 处理节点展开
  const handleLoadData = async (node: any) => {
    const fieldsChild = fields['children']
    const fieldsId = fields['value']
    const children = await loadData(node);
    if (children.length === 0) return;
    // 更新 treeData：找到当前 node，设置 children
    const updateTree = ((nodes: any) => {
      return nodes.map((n: any, index: number) => {
        if (n[fieldsId] === node[fieldsId]) {
          return { ...n, [fieldsChild]: children }; // 注意：字段名要匹配 fieldNames.children
        }
        if (n[fieldsChild]) {
          return { ...n, [fieldsChild]: updateTree(n[fieldsChild]) };
        }
        return n;
      })
    });
    setRootFn([...updateTree(root)]);
  };
  /**
   * 设置树形控件的绑定数据
   * 此函数用于配置elTree组件的属性，以展示树形结构的数据
   *
   * @param {string[]} defaultCheckedKeys - 初始选中的节点键值数组，默认为空数组
   */
  const setTreeBind = (defaultCheckedKeys: string[] = []) => {
    // 配置elTree组件的绑定属性
    // elTreeBind = {
    // 	data: tree?.children || [],
    // 	showCheckbox: true,
    // 	defaultCheckedKeys,
    // 	// 根据_checkStrictly的值决定是否严格遵守父子节点选中状态
    // 	checkStrictly: !_checkStrictly,
    // };
    Promise.resolve().then(() => {
      // 判断选中的值是否相等，相等就不设置值
      if (JSON.stringify(defaultCheckedKeys) !== JSON.stringify(checkedKeys)) {
        setCheckedKeys(defaultCheckedKeys)
      }
      // console.log('defaultCheckedKeys',defaultCheckedKeys)
      setElTreeBind({
        data: [tree],
        checkable: multiple,
        selectable: !multiple
        // defaultCheckedKeys,
        // checkedKeys:defaultCheckedKeys,
        // 根据_checkStrictly的值决定是否严格遵守父子节点选中状态
        // checkStrictly: !_checkStrictly,
      })

    })

  };
  /**
   * 初始化函数
   * @param {object} data - 树结构的数据
   * 该函数负责启动加载状态，重新初始化树结构，并根据传入的数据设置默认选中的项
   */
  useEffect(() => {
    if (!stopWatchSelectedData) {
      onUpdateSelectedData?.(dataType == 'object' ? getSelectData() : getSelectKeys())
      // emit('update:selectedData',dataType == 'object' ? getSelectData() : getSelectKeys());
      // emit('validate');
      onValidate?.()
      // emit('change', getSelectKeys(), getSelectData());
      onChange?.(getSelectKeys(), getSelectData())
    }

  }, [checkedKeys])

  useEffect(() => {
    if (!stopWatchSelectedData) {
      onValidate?.()
      onHalfChange?.(halfCheckKeys)
    }

  }, [halfCheckKeys])
  const setRootFn = (data: any = undefined) => {
    if (!data) {
      const children = fields['children']
      const _root = {
        ...tree,
        [children]:
          tree[children as keyof TREE].map((node: any) => {
            return {
              ...node,
              [children]: []
            }
          })
      }
      setRoot([_root])
    } else {
      // 添加元素
      setRoot(data)
    }

  }
  const init = async (data: any) => {
    // 设置加载状态为true
    // loading.value = true;
    setLoading(true)
    // 先停止监听
    setStopWatchSelectedData(() => { })
    // elTreeBind.value = undefined;
    setElTreeBind(undefined)
    // 初始化树结构
    initTree(data);

    // 设置当前节点ID
    // currentNodeId.value = tree!.id;
    tree?.id && setCurrentNodeId(tree.id)
    // 设置树结构绑定的数据
    setTreeBind(getDefaultSelectKeys());

    setRootFn()
    setStopWatchSelectedData(undefined)
    // 监听选中数据变化
    // stopWatchSelectedData = watch(
    // 	() => checkedKeys.value,
    // 	() => {
    // 		emit('update:selectedData', dataType == 'object' ? getSelectData() : getSelectKeys());
    // 		emit('validate');
    // 		emit('change', getSelectKeys(), getSelectData());
    // 	},
    // );

    // nextTick(() => {
    // 	loading.value = false;
    // });
    Promise.resolve().then(() => {
      setLoading(false)
    })
  };
  // 已选组织-------------------------------------------
  const [keywordOrgName, setKeywordOrgName] = useState('');
  const AllCheckedOrgMap = useMemo(() => {
    const map = new Map();
    checkedMap?.forEach((data, key) => {
      if (isOrgFn?.(data?.data)) {
        map.set(key, getNode(key));
      }
    });
    return map;
  }, [checkedMap]);
  const checkedOrg = useMemo(() => {
    if (!keywordOrgName) {
      return AllCheckedOrgMap;
    }
    const map = new Map();
    AllCheckedOrgMap?.forEach((data, key) => {
      if (data?.label?.includes(keywordOrgName)) {
        map.set(key, data);
      }
    });
    return map;
  }, [keywordOrgName, AllCheckedOrgMap]);

  // 已选组织-------------------------------------------

  // 已选用户-------------------------------------------
  const [keywordOrgName2, setKeywordOrgName2] = useState('');
  const [keywordUserName, setKeywordUserName] = useState('');
  const [keywordUserName2, setKeywordUserName2] = useState('');

  const [userViewType, setUserViewType] = useState(false);
  const [checkedUserParentId, setCheckedUserParentId] = useState('');
  // watch(
  // 	() => [userViewType.value, checkedUserParentId.value],
  // 	() => {
  // 		keywordOrgName2.value = '';
  // 		keywordUserName.value = '';
  // 		keywordUserName2.value = '';
  // 	},
  // );

  // 已选用户视图
  const AllCheckedUserMap = useMemo(() => {
    const map = new Map();
    checkedMap?.forEach((data, key) => {
      if (!isOrgFn?.(data?.data)) {
        map.set(key, getNode(key));
      }
    });
    return map;
  }, [checkedMap]);
  const checkedUser = useMemo(() => {
    if (!keywordUserName2) {
      return AllCheckedUserMap;
    }
    const map = new Map();

    AllCheckedUserMap?.forEach((data, key) => {
      if (data?.label?.includes(keywordUserName2)) {
        map.set(key, data);
      }
      if (String(data?.key || '')?.includes(keywordUserName2)) {
        map.set(key, data);
      }
      const flag = (fields?.searchFields || [])?.some((searchField) => {
        if ((data?.data?.[searchField] || '').includes(keywordUserName2)) {
          return true
        }
      })
      if (flag) {
        map.set(key, data);
      }
    });

    return map;
  }, [keywordUserName2, AllCheckedUserMap]);

  // 已选 组织视图
  const AllCheckedUserParent = useMemo(() => {
    const map = new Map();
    const orgUser = new Map<string, Set<string>>();
    const getOrgUsers = (id: string) => {
      return orgUser.get(id);
    };
    checkedUser?.forEach((node, key) => {
      const parentNodes = [...(node?.parentIds || [])]?.map(getNode) as any;
      parentNodes?.map((parentNode: any) => {
        map.set(parentNode.key, parentNode);
        if (!orgUser.has(parentNode.key)) {
          orgUser.set(parentNode.key, new Set());
        }
        orgUser.get(parentNode.key)?.add(key);
      });
    });
    return { map, getOrgUsers };
  }, [checkedUser]);
  const getUsers = (id: string) => new Map([...(AllCheckedUserParent.getOrgUsers(id)?.values() || [])].map(getNode).map((node: any) => [node.key, node]));

  const checkedUserParent = useMemo(() => {
    if (!keywordOrgName2) {
      return AllCheckedUserParent.map;
    }
    const map = new Map();
    AllCheckedUserParent?.map?.forEach((data, key) => {
      if (data?.label?.includes(keywordOrgName2)) {
        map.set(key, data);
      }
    });
    return map;
  }, [keywordOrgName2, AllCheckedUserParent]);

  // 已选 组织用户视图
  const AllcheckedParentUsers = useMemo(() => {
    return getUsers(checkedUserParentId)
  }, [checkedUserParentId, AllCheckedUserMap]); //修改无法更新列表的问题
  //组织聚合下面的人员列表
  const checkedParentUsers = useMemo(() => {
    if (!keywordUserName) {
      return AllcheckedParentUsers;
    }
    const map = new Map();
    AllcheckedParentUsers?.forEach((data, key) => {
      if (data?.label?.includes(keywordUserName)) {
        map.set(key, data);
      }
      if (String(data?.key || '')?.includes(keywordUserName)) {
        map.set(key, data);
      }
      const flag = (fields?.searchFields || [])?.some((searchField) => {
        if ((data?.data?.[searchField] || '').includes(keywordUserName)) {
          return true
        }
      })
      if (flag) {
        map.set(key, data);
      }
    });
    return map;
  }, [AllcheckedParentUsers, keywordUserName]);

  /**虚拟滚动 */
  const virtualOrgFiled = useMemo(() => fields.virtualOrg, [fields]);


  const resetTreeHandle = () => {
    cacheKey && setGlobalCacheData(cacheKey, null);
    initData();
  };

  const blockStyle = useMemo(() => {
    const _mode = mode;
    return {
      width: _mode == 1 || _mode == 2 ? `calc(33.33% - 40px)` : `calc(50% - 40px)`,
    };
  }, [mode]);

  function getData(node: any) {
    return node?.data
  };
  function getLabel(node: any) {
    if (node.key === tree?.id) {
      return t('common.all');
    }
    // 虚拟组织
    const _virtualOrg = virtualOrg && node ? virtualOrgFiled?.(node?.data) : '';

    const { label } = node;
    return _virtualOrg + label;
  };
  const isAllChecked = (node: any) => {
    const keys = getChildrenKey(node, false);
    return keys.every((key) => checkedMap.has(key));
  };
  const isAllCheckedUser = (node: any) => {
    const keys = getChildrenKey(node, false, 'user', true)
    return keys.every((key) => checkedMap.has(key));
  };
  const getDefaultSelectKeys = () => {
    const _selectedData: any[] = Array.isArray(selectedData) ? selectedData : [selectedData];
    let isObjectInEchoData = typeof _selectedData[0] == 'object';
    // @ts-ignore
    const getKeyFn = (item: any) => getValue<string>(item, fields || nodeKey || 'id');
    let keysSet = isObjectInEchoData ? new Set(_selectedData?.map(getKeyFn)) : new Set(_selectedData);
    return [...keysSet.values()];
  };
  /**
   * 判断是否可选择
   * @param key 节点key
   */
  function isSelect(key?: string): boolean {
    const node = getNode(key as string);
    if (!node) {
      return false;
    }
    const status: boolean[] = [];
    // 不可选择的判断函数
    if (disabledFn) {
      status.push(!disabledFn(getData(node)) ? true : false);
    }
    // 非级联下 只能选叶子结点 同时是叶子节点
    if (!_checkStrictly && onlySelectLeafNode) {
      status.push(leafNode(getData(node)) ? true : false);
    }

    // 只选组织 同时是组织
    if (mode === 3) {
      status.push(isOrgFn?.(getData(node)) ? true : false);
    }

    // 只选人员 同时不是组织
    if (mode === 4) {
      status.push(!isOrgFn?.(getData(node)) ? true : false);
    }
    // return status.some((item) => item);
    return status.every((item) => item);
  };

  // 已选部门弹窗
  const dialogRef = {
    current: {
      show() {
        setDialogRefOpen(true)
      }
    }
  };
  const [dialogRefOpen, setDialogRefOpen] = useState(false)
  const [dialogNode, setDialogNode] = useState<any>();
  const [keywordUserNameDialog, setKeywordUserNameDialog] = useState('');
  const [AllDdialogUserList, setAllDdialogUserList] = useState<any[]>([]);
  const dialogUserList = useMemo(() => {
    if (!keywordUserNameDialog) {
      return AllDdialogUserList;
    }
    const map = new Map();
    AllDdialogUserList?.map((node) => {
      if (node?.label?.includes(keywordUserNameDialog)) {
        map.set(node.key, node);
      }
      if (String(node?.key || '')?.includes(keywordUserNameDialog)) {
        map.set(node.key, node);
      }
      const flag = (fields?.searchFields || [])?.some((searchField) => {
        if ((node?.data?.[searchField] || '').includes(keywordUserNameDialog)) {
          return true
        }
      })
      if (flag) {
        map.set(node.key, node);
      }
    });
    return [...map.values()];
  }, [keywordUserNameDialog, AllDdialogUserList]);
  const canOpenSelectedOrgDialog = multiple && (mode != 3 || Boolean(selectedOrgDialogUserRequest))
  const onClickOrg = async (node: any) => {
    if (!canOpenSelectedOrgDialog) {
      return
    }
    setDialogNode(node)
    setKeywordUserNameDialog('')
    let dialogUsers: any[] = []
    if (selectedOrgDialogUserRequest) {
      try {
        const response = await selectedOrgDialogUserRequest(node)
        dialogUsers = Array.isArray(response) ? response : []
      } catch {
        dialogUsers = []
      }
    } else {
      dialogUsers = getChildrenKey(node, true, 'user')?.map(getNode) || []
    }
    setAllDdialogUserList(dialogUsers)
    dialogRef.current?.show()
  };
  const getSelectData = () => checkedDatas;
  const getSelectKeys = () => {
    return multiple ? checkedKeys : checkedKeys.length ? checkedKeys[0] : '';
  };
  const clearSelectData = () => {
    // elTreeBind.value = undefined;
    setElTreeBind(undefined);
    setTreeBind();
  };

  const themeTextDefault = {
    selectBox: {
      title1: t('common.pleaseSelect'),
      title2: t('common.pleaseSelect'),
      title3: t('common.pleaseSelect'),
      title4: t('common.pleaseSelect'),
      titleRight: t('components.drillingTree.reset'),
      placeholder1: t('components.drillingTree.placeholderKeyword'),
      placeholder2: t('components.drillingTree.placeholderKeyword'),
      placeholder3: t('components.drillingTree.placeholderKeyword'),
      placeholder4: t('components.drillingTree.placeholderKeyword'),
    },
    selectOrgBox: {
      title: t('components.drillingTree.hasSelect'),
      placeholder: t('components.drillingTree.placeholderKeyword'),
      dialogUnit: '',
    },
    selectUserBox: {
      title: t('components.drillingTree.hasSelect'),
      titleRight1: t('components.drillingTree.switchFlat'),
      titleRight2: t('components.drillingTree.switchPoly'),
      placeholder1: t('components.drillingTree.placeholderKeyword'), // 平铺组织
      placeholder2: t('components.drillingTree.placeholderKeyword'), // 人员
    },
  };
  const themeTextOrgUser = {
    selectBox: {
      title1: t('components.drillingTree.selectPersonOrOrg'),
      title2: t('components.drillingTree.selectPersonOrOrg'),
      title3: t('components.drillingTree.selectOrg'),
      title4: t('components.drillingTree.selectPerson'),
      titleRight: t('components.drillingTree.reset'),
      placeholder1: t('components.drillingTree.placeHolderOrgorPerson'),
      placeholder2: t('components.drillingTree.placeHolderOrgorPerson'),
      placeholder3: t('components.drillingTree.placeholderKeyword'),
      placeholder4: t('components.drillingTree.placeholderKeyword'),
    },
    selectOrgBox: {
      title: t('components.drillingTree.hasOrg'),
      placeholder: t('components.drillingTree.placeholderOrg'),
      dialogUnit: t('components.drillingTree.person'),
    },
    selectUserBox: {
      title: t('components.drillingTree.hasPerson'),
      titleRight1: t('components.drillingTree.switchPeosonFlag'),
      titleRight2: t('components.drillingTree.switchOrgPoly'),
      placeholder1: t('components.drillingTree.placeholderOrg'), // 平铺组织
      placeholder2: t('components.drillingTree.placeholderUserNameOrStudentId'), // 人员
    },
  };
  const getThemeText = () => {
    if (theme === 'orgUser') {
      return themeTextOrgUser;
    }
    return themeTextDefault;
  };
  const _themeText = useMemo(() => ({
    selectBox: {
      ...(getThemeText()?.selectBox || {}),
      ...(themeText?.selectBox || {}),
    },
    selectOrgBox: {
      ...(getThemeText()?.selectOrgBox || {}),
      ...(themeText?.selectOrgBox || {}),
    },
    selectUserBox: {
      ...(getThemeText()?.selectUserBox || {}),
      ...(themeText?.selectUserBox || {}),
    },
  }), [themeText]);

  const initData = () => {
    //初始化清除选中
    if (refreshClearKeys) {
      setCheckedKeys([])
    }

    // 优先使用传入的数据
    if (dataSource && dataSource?.length) {
      setLoading(true)
      const data = dataSource;
      init(data);
      setLoading(false)
      return;
    }
    // 如果缓存中有 就取缓存中的数据
    if (cacheKey && globalCacheData[cacheKey]) {
      const data = deepClone(globalCacheData[cacheKey]);
      init(data);
      treeRequest.callbackFn && treeRequest.callbackFn(data);
      return;
    }
    if (treeRequest) {
      // loading = true;
      setLoading(true)
      const params = {
        ...treeRequest.params,
      };
      treeRequest
        ?.httpFn(params)
        .then((res: any) => {
          if (!res.error) {
            const path = treeRequest.responsePath;
            let data: any;
            let lastData;
            res = res || {}
            if (path) {
              const pathList = path.split('.');
              pathList.forEach((p: string) => {
                data = data ? data[p] : res[p];
              });
            }
            lastData = data ? data : res;
            if (treeRequest.responseDataFilterFn) {
              lastData = treeRequest.responseDataFilterFn(lastData);
            }
            init(lastData);
            cacheKey && setGlobalCacheData(cacheKey, deepClone(lastData));
            treeRequest.callbackFn && treeRequest.callbackFn(lastData);
          }

        })
        .finally(() => {
          // loading = false;
          setLoading(false)
        });
    }
  };

  const getHalfCheckFn = () => {
    // 获取半选
    Promise.resolve().then(() => {
      if (multiple && _checkStrictly) {
        const halfCheckedKeys = treeRef.current?.getHalfCheckedKeys() || []
        handleOnHalfCheckChange(halfCheckedKeys)
      }
    })
  }
  const handleOnHalfCheckChange = (keys: any) => {
    setHalfCheckChange(prev => {
      if (prev.length === keys.length && prev.every((k, i) => k === keys[i])) {
        return prev; // 避免触发渲染
      }
      return keys;
    });
  }
  const handleOnCheckChange = (checks: any[]) => {
    setCheckedKeys([...checks])
    getHalfCheckFn()
  }
  // 左边列表
  const renderListItem = useCallback(({ data, index, style }: any) => {
    const item = data[index] as any
    if (!item) return <></>
    //判断列表是否有多选
    const currentListIsSelect = (data || []).some((ele: any) => {
      return (multiple && (isOrgFn?.(getData(ele)) ? mode != 4 : mode != 3)) || ((!multiple && (isOrgFn?.(getData(ele)) ? mode != 4 : mode != 3)))
    });
    return <div className="node-list-item" onClick={() => onClickNode(item)} key={'list' + index} data-index={index} style={style}>
      <div className={`item-left ml-[-5px] ${(item.data.children || []).length && _checkStrictly ? 'not-org' : ''}`}>
        <div onClick={(e) => { e.stopPropagation(); isSelect(item.key) && onClickChecked(item.key) }} className={`select-btn ${currentListIsSelect ? 'w-[26px]' : ""}`}>
          {multiple && (isOrgFn?.(getData(item)) ? mode != 4 : mode != 3) ?
            <i className={`iconfont txt c-55bc8a ${checkedMap.has(item.key) ? 'icon-xuanzhong' : ''} ${!HalfCheckedNodes.has(item.key as never) && !checkedMap.has(item.key) ? 'icon-weixuanzhong' : ''}
										${HalfCheckedNodes.has(item.key as never) ? 'icon-banxuanzhongshousuo1-shi icons' : ''} ${!isSelect(item.key) ? 'check-disabled' : ''}
									`} />
            : (!multiple && (isOrgFn?.(getData(item)) ? mode != 4 : mode != 3)) && <i
              className={`txt iconfont ${checkedMap.has(item.key) ? 'icon-radio-checked c-55bc8a' : ''} ${!checkedMap.has(item.key) ? 'icon-weixuanzhong1 c-55bc8a' : ''}
									${!isSelect(item.key) ? 'check-disabled' : ''}`} />
          }
        </div>
        <div className="item-text-con">
          {/* <slot name="itemCell" :item="getData(item)" :isSearch="keyword !== ''"> */}
          {itemCellRender ? itemCellRender({
            data: getData(item),
            path: getPath(item, isOrgFn?.(getData(item)))?.map(getLabel),
            parents: keyword ? getParent(item.key) : [],
            isSearch: keyword !== '',
            tags: userTagPlace === 'all' ? userTagFn?.(item?.data?.data) : [],
            orgSvg: OrgSvg,
            userSvg: UserSvg
          }) :
            theme === 'default' ?
              <Card
                noPath
                keyword={keyword}
                path={getPath(item, isOrgFn?.(getData(item)))?.map(getLabel)}
                label={getLabel(item)}
                id={item.key} /> :
              isOrgFn?.(getData(item)) ?
                <OrgCard
                  noPath
                  keyword={keyword}
                  itemSize={itemSize}
                  path={getPath(item, isOrgFn?.(getData(item)))?.map(getLabel)}
                  label={getLabel(item)}
                  id={item.key} /> :
                <UserCard
                  itemSize={itemSize}
                  path={getPath(item)?.map(getLabel)}
                  parents={keyword ? getParent(item.key) : []}
                  label={getLabel(item)}
                  id={item?.showId || item?.data?.showId}
                  tags={userTagPlace === 'all' ? userTagFn?.(item?.data?.data) : []} />
          }
        </div>
      </div>

      <div className="item-right" style={{ flexShrink: 0 }}>
        {(multiple && isOrgFn?.(getData(item)) && (getChildrenKey(item, false, 'user', true)?.length > 0 || getChildrenKey(item)?.length > 0)) &&
          <DropdownMenu.Root >
            {((mode == 1 || mode == 4) && (getChildrenKey(item, false, 'user', true)?.length > 0) || multiple && !_checkStrictly && mode != 4 && getChildrenKey(item, false)?.length > 0) && <DropdownMenu.Trigger asChild>
              <span className="item-right">
                {t('common.operations')} </span>
            </DropdownMenu.Trigger>}
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="dark:text-white z-50 min-w-[8rem] max-w-[20rem]  overflow-hidden rounded-sm border bg-popover p-1 text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2">
                {(mode == 1 || mode == 4) && (getChildrenKey(item, false, 'user', true)?.length > 0) && <>
                  {!isAllCheckedUser(item) ? <DropdownMenu.Item className='relative select-none items-center rounded-sm px-2 py-1.5 transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-sm outline-none cursor-pointer' onClick={(e) => { e.stopPropagation(); onClickChecked(getChildrenKey(item, false, 'user', true), true, true) }}>
                    {t('components.drillingTree.selectAllChildPerson')}{linkageParent ? t('components.drillingTree.selectAllChildPersonAndOrg') : ''}
                  </DropdownMenu.Item>
                    :
                    <DropdownMenu.Item className='relative select-none items-center rounded-sm px-2 py-1.5 transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-sm outline-none cursor-pointer' onClick={(e) => { e.stopPropagation(); onClickChecked(getChildrenKey(item, false, 'user', true), false, true) }}>
                      <span style={{ color: ' #cf7318' }}>{t('components.drillingTree.cancelSelectAllChildPerson')}{linkageParent ? t('components.drillingTree.selectAllChildPersonAndOrg') : ''}</span>
                    </DropdownMenu.Item>
                  }
                </>}
                {multiple && !_checkStrictly && mode != 4 && getChildrenKey(item, false)?.length > 0 && <>
                  {!isAllChecked(item) ? <DropdownMenu.Item className='relative select-none items-center rounded-sm px-2 py-1.5 transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-sm outline-none cursor-pointer' onClick={(e) => { e.stopPropagation(); onClickChecked(getChildrenKey(item), true, true) }}>
                    {t('components.drillingTree.selectAllChildOrg')}	</DropdownMenu.Item>
                    :
                    <DropdownMenu.Item className='relative select-none items-center rounded-sm px-2 py-1.5 transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 text-sm outline-none cursor-pointer' onClick={(e) => { e.stopPropagation(); onClickChecked(getChildrenKey(item), false, true) }}>
                      <span style={{ color: ' #cf7318' }}>{t('components.drillingTree.cancelSelectAllChildOrg')}</span>

                    </DropdownMenu.Item>
                  }

                </>}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>}
        {item.children && item.children.length > 0 && <i className="iconfont icon-z043" />}
      </div>
    </div>
  }, [checkedKeys, list, halfCheckKeys]);
  // 已选组织
  const renderOrgItem = useCallback(({ data, index, style }: any) => {
    const item = data[index] as any
    if (!item) return <> </>

    return <div onClick={() => onClickOrg(item)} key={'three' + index + item.id} className="node-list-item" style={style} data-index={index}>
      <div className="item-left">
        <div className="item-text-con">
          {orgItemCellRender ? orgItemCellRender({
            data: getData(item),
            path: getPath(item, true)?.map(getLabel),
            orgSvg: OrgSvg,
            userSvg: UserSvg
          }) :
            theme === 'default' ?
              <Card path={getPath(item, true)?.map(getLabel)} label={getLabel(item)} id={item.key} />
              :
              <OrgCard itemSize={itemSize} path={getPath(item, true)?.map(getLabel)} label={getLabel(item)} id={item.key} />
          }
          {/* {theme === 'default' ?
						<Card path={getPath(item, true)?.map(getLabel)} label={getLabel(item)} id={item.key} />
						:
						<OrgCard itemSize={itemSize} path={getPath(item, true)?.map(getLabel)} label={getLabel(item)} id={item.key} />
					} */}
          {/* <slot name="orgItemCell" :item="getData(item)"></slot> */}
        </div>
      </div>
      <i className={cn("item-right iconfont icon-shanchu", !isSelect(item.key) && 'cursor-not-allowed opacity-40')} onClick={(e) => { e.stopPropagation(); onClickChecked(item.key, false) }}></i>
    </div>

  }, [checkedKeys, checkedOrg, halfCheckKeys]);
  // 已选用户 组织聚合
  const renderUserParentItem = useCallback(({ data, index, style }: any) => {
    const item = data[index]
    if (!item) return <></>
    return <div onClick={() => { setCheckedUserParentId(item.key) }} key={'four' + index} className="node-list-item" style={style} data-index={index}>
      <div className="item-left w-[80%]">
        {orgItemCellRender ? orgItemCellRender({
          data: getData(item),
          path: getPath(item, true)?.map(getLabel),
          orgSvg: OrgSvg,
          userSvg: UserSvg
        }) :
          theme === 'default' ?
            <Card
              path={getPath(item, true)?.map(getLabel)}
              label={`(${getUsers(item.key).size}${_themeText.selectOrgBox.dialogUnit}) ` + getLabel(item)}
              id={item.key} />
            :
            <OrgCard
              itemSize={itemSize}
              path={getPath(item, true)?.map(getLabel)}
              label={`(${getUsers(item.key).size}${_themeText.selectOrgBox.dialogUnit}) ` + getLabel(item)}
              id={item.key} />
        }
      </div>
      <div className="item-right">
        <i
          className="iconfont icon-shanchu"
          style={{ paddingRight: ' 15px', fontSize: '16px' }}
          onClick={(e) => { e.stopPropagation(); _checkStrictly ? onClickChecked(item.key, false) : onClickChecked([...getUsers(item.key).keys()], false) }}></i>
        <i className="iconfont icon-z043" />
      </div>
    </div>

  }, [checkedKeys, checkedUserParent, halfCheckKeys]);
  // 已选用户 组织聚合下面的用户
  const renderParentUsersItem = useCallback(({ data, index, style }: any) => {
    const item = data[index]
    if (!item) return <></>
    return <div className="node-list-item" key={'five' + index} style={style} data-index={index}>
      <div className="item-left">
        <div className="item-text-con">
          {userItemCellRender ? userItemCellRender({
            data: getData(item),
            path: getPath(item)?.map(getLabel),
            parents: getParent(item.key),
            tags: userTagPlace === 'selectBox' ? userTagFn?.(item?.data?.data) : [],
            orgSvg: OrgSvg,
            userSvg: UserSvg
          }) :
            theme === 'default' ?
              <Card path={getPath(item)?.map(getLabel)} label={getLabel(item)} id={item.key} />
              :
              <UserCard
                itemSize={itemSize}
                path={getPath(item)?.map(getLabel)}
                label={getLabel(item)}
                id={item?.showId || item?.data?.showId}
                parents={getParent(item.key)}
                tags={userTagPlace === 'selectBox' ? userTagFn?.(item?.data?.data) : []} />
          }
          {/* <slot name="userItemCell" :item="getData(item)"></slot>  */}
        </div>
      </div>
      <div className="item-right">
        <i className={cn("item-right iconfont icon-shanchu", !isSelect(item.key) && 'cursor-not-allowed opacity-40')} onClick={() => { onClickChecked(item.key, false) }}></i>
      </div>
    </div>

  }, [checkedKeys, checkedParentUsers, halfCheckKeys]);
  // 已选用户
  const renderUserItem = useCallback(({ data, index, style }: any) => {
    const item = data[index]
    if (!item) return <></>
    return <>
      <div className="node-list-item" key={'six' + index} style={style} data-index={index}>
        <div className="item-left">
          <div className="item-text-con">
            {userItemCellRender ? userItemCellRender({
              data: getData(item),
              path: getPath(item)?.map(getLabel),
              parents: getParent(item.key),
              tags: userTagPlace === 'selectBox' ? userTagFn?.(item?.data?.data) : [],
              orgSvg: OrgSvg,
              userSvg: UserSvg
            }) :
              theme === 'default' ?
                <Card path={getPath(item)?.map(getLabel)} label={getLabel(item)} id={item.key} />
                :
                <UserCard
                  itemSize={itemSize}
                  path={getPath(item)?.map(getLabel)}
                  label={getLabel(item)}
                  id={item?.showId || item?.data?.showId}
                  parents={getParent(item.key)}
                  tags={userTagPlace === 'selectBox' ? userTagFn?.(item?.data?.data) : []} />
            }

          </div>
        </div>
        <div className="item-right">
          <i className={cn("item-right iconfont icon-shanchu", !isSelect(item.key) && 'cursor-not-allowed opacity-40')}
            onClick={() => { onClickChecked(item.key, false) }}></i>
        </div>
      </div>
    </>

  }, [checkedKeys, checkedUser, halfCheckKeys]);
  //组织下面的用户列表弹窗
  const renderUserDialogItem = useCallback(({ data, index, style }: any) => {
    const node = data[index]
    if (!node) return <></>
    return <>
      <div className="node-list-item cursor-default" key={'seven' + index} style={style} data-index={index}>
        <div className="item-left">
          <div className="item-text-con">
            {userItemCellRender ? userItemCellRender({
              data: getData(node),
              path: getPath(node)?.map(getLabel),
              parents: getParent(node.key),
              tags: userTagPlace === 'all' ? userTagFn?.(node?.data?.data) : [],
              orgSvg: OrgSvg,
              userSvg: UserSvg
            }) :
              theme === 'default' ?
                <Card path={getPath(node)?.map(getLabel)} label={getLabel(node)} id={node.key} /> :
                <UserCard
                  itemSize={itemSize}
                  path={getPath(node)?.map(getLabel)}
                  label={getLabel(node)}
                  id={node?.showId || node?.data?.showId}
                  parents={getParent(node.key)}
                  tags={userTagPlace === 'all' ? userTagFn?.(node?.data?.data) : []} />
            }
          </div>
        </div>
      </div>
    </>

  }, [dialogUserList, dialogRefOpen]);
  return <div className={`relative ${className} text-sm dark:text-[#fff]`}>
    <Loading loading={loading}></Loading>
    {<div className="drilling—tree-container-v2 legoDrillingTreeV2Card">
      <div className="block" style={blockStyle}>
        <div className="flex mb-[12px]">
          <span>{_themeText.selectBox['title' + mode]}</span>
        </div>

        <div className={`mb-3 ${cacheKey && isEnglish ? 'pb-4' : ''} search-box justify-between`}>
          <Input className="" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder={_themeText.selectBox['placeholder' + mode]}></Input>
          {/* <BSvgIcon @click="resetTreeHandle" className="reset" name="_icons/shuaxin" title="刷新获取最新数据。"></BSvgIcon> */}
          <span onClick={resetTreeHandle} title={t('components.drillingTree.updateGetData')}>
            <SvgIcon name='shuaxin' className='pl-1	 cursor-pointer' size={24} ></SvgIcon>
          </span>
          {cacheKey && <i className="tip">{t('components.drillingTree.cacheDesc')}</i>}
        </div>
        <div className='flex'>
          <div ref={scrollRef} className="scroll overflow-x-auto">
            <div className="tree-path">
              {currentPath.map((item, index) => {
                return <span
                  key={'one' + index}
                  onClick={() => { onClickNode(item) }}
                  className={`tree-path-item ${!keyword ? '' : 'none'} ${item.key === currentNodeId ? 'path-item-active text-primary' : ''}`}
                >
                  {index !== 0 && <i className="iconfont icon-z043"></i>}
                  <span>
                    {getLabel(item)}
                  </span>
                </span>
              })}

              <span className={`tree-path-item path-item-active ${!keyword ? 'hidden' : 'inline'}`}>
                <span> {t('components.drillingTree.searchResult')} </span>
              </span>
            </div>
          </div>
          {(!keyword && multiple && (mode == 1 || mode == 2 || mode == 4) && currentNode && currentPathUser?.length) ? <span
            onClick={() => onClickChecked(currentPathUser, !Boolean(currentPathState > 0), true)}
            className='relative top-1 cursor-pointer'
            style={{ marginLeft: 'auto', paddingLeft: '16px', flexShrink: 0 }}>
            <i
              className={`iconfont txt c-55bc8a pointer ${currentPathState === 1 ? 'icon-xuanzhong' : ''}  ${currentPathState === 0 ? 'icon-weixuanzhong' : ''}
						${currentPathState === -1 ? 'icon-banxuanzhongshousuo1-shi icons' : ''}
						`}
            />
          </span> : ''}
        </div>
        <div style={{ height: height + 'px' }}>
          {<VirtualList
            itemCount={list.length}
            itemSize={itemSize}
            itemData={list}
            width='100%'
            height={(list.length ? height : 0)}
          >
            {renderListItem}
          </VirtualList>}
          {!list.length && <EmptyComp className={`${emptyCompClass}`} />}
        </div>

      </div>
      {(mode == 1 || mode == 2 || mode == 3) &&
        <div className="block" style={blockStyle}>
          <div className='flex mb-[12px]'>
            <span>{_themeText.selectOrgBox.title}</span>
          </div>
          <Input value={keywordOrgName} onChange={(e) => setKeywordOrgName(e.target.value)} className=" " placeholder={_themeText.selectOrgBox.placeholder} />
          <div className="tree-path flex" >
            <span> {t('components.drillingTree.hasSelect1')} ({AllCheckedOrgMap.size}) </span>
            {multiple && <span onClick={() => { _checkStrictly ? clearSelectData() : onClickChecked([...checkedOrg.keys()], false, true) }} className="pointer ml-auto text-error"
            >{t('components.drillingTree.clear')}</span>}
          </div>
          <div style={{ height: height + 'px' }}>
            <VirtualList
              itemCount={checkedOrg.size}
              itemSize={itemSize}
              itemData={[...checkedOrg.values()]}
              width='100%'
              height={(checkedOrg.size ? height : 0)}
            >
              {renderOrgItem}
            </VirtualList>
            {!checkedOrg.size && <EmptyComp className={`${emptyCompClass}`} />}
          </div>

        </div>}

      {multiple && userViewType && userAggregation && mode != 3 ?
        <div className="block" style={blockStyle}>
          <div className="flex mb-[12px]">
            <span>{_themeText.selectUserBox.title}</span>
            <div onClick={() => setUserViewType(!userViewType)} className="pointer ml-auto flex gap-1 items-center" >
              <img src={changeSvg} className='mt-[2px]' style={{ width: '18px', height: '16px' }} />
              <span className='text-primary'>{_themeText.selectUserBox.titleRight1}</span>
            </div>
          </div>
          {!checkedUserParentId && <Input
            value={keywordOrgName2}
            onChange={(e) => setKeywordOrgName2(e.target.value)}
            className=" "
            placeholder={_themeText.selectUserBox.placeholder1}></Input>
          }
          {checkedUserParentId && <Input
            value={keywordUserName}
            onChange={(e) => setKeywordUserName(e.target.value)}
            className=" "
            placeholder={_themeText.selectUserBox.placeholder2}></Input>}
          <div className="tree-path flex">
            {checkedUserParentId && <div onClick={() => setCheckedUserParentId('')} className={`cursor-pointer flex items-center`} >
              <ChevronLeft className='hover:text-primary text-primary/80' size={18} />
            </div>}
            <span>
              {checkedUserParentId ? getNode(checkedUserParentId)?.label : t('components.drillingTree.hasSelect1')}
              ({checkedUserParentId ? AllcheckedParentUsers.size : AllCheckedUserMap.size}{_themeText.selectOrgBox.dialogUnit})
            </span>
            {multiple && checkedUserParentId ? <span
              onClick={() => { _checkStrictly ? onClickChecked(checkedUserParentId, false) : onClickChecked([...checkedParentUsers.keys()], false, true) }}
              className="pointer ml-auto text-error"
            >{t('components.drillingTree.clear')}</span>
              :
              multiple && <span
                onClick={() => { _checkStrictly ? clearSelectData() : onClickChecked([...AllCheckedUserMap.keys()], false, true) }}
                className="pointer ml-auto text-error"
              >{t('components.drillingTree.clear')}</span>
            }
          </div>
          <div style={{ height: height + 'px' }}>
            {!checkedUserParentId && <VirtualList
              itemCount={checkedUserParent.size}
              itemSize={itemSize}
              itemData={[...checkedUserParent.values()]}
              width='100%'
              height={(checkedUserParent.size ? height : 0)}
            >
              {renderUserParentItem}
            </VirtualList>}
            {checkedUserParentId && <VirtualList
              itemCount={checkedParentUsers.size}
              itemSize={itemSize}
              itemData={[...checkedParentUsers.values()]}
              width='100%'
              height={(checkedParentUsers.size ? height : 0)}
            >
              {renderParentUsersItem}
            </VirtualList>}
            {!checkedUser.size && <EmptyComp className={`${emptyCompClass}`}></EmptyComp>}
          </div>

        </div>
        : mode != 3 &&
        <div className="block" style={blockStyle}>
          <div className='flex mb-[12px]'>
            <span>{_themeText.selectUserBox.title}</span>
            {multiple && userAggregation &&
              <div onClick={() => setUserViewType(!userViewType)} className="pointer ml-auto flex gap-1 items-center">
                <img src={changeSvg} className='mt-[2px]' style={{ width: '18px', height: ' 16px' }} />
                <span className='text-primary'>
                  {_themeText.selectUserBox.titleRight2}
                </span>
              </div>
            }
          </div>
          <Input className=" " value={keywordUserName2} onChange={(e) => setKeywordUserName2(e.target.value)} placeholder={_themeText.selectUserBox.placeholder2}></Input>
          <div className="tree-path flex">
            <div>{t('components.drillingTree.hasSelect1')}({AllCheckedUserMap.size}{_themeText.selectOrgBox.dialogUnit})</div>
            {multiple && <span className='pointer text-error' onClick={() => { _checkStrictly ? clearSelectData() : onClickChecked([...AllCheckedUserMap.keys()], false, true) }}
              style={{ marginLeft: 'auto' }}
            >{t('components.drillingTree.clear')}</span>}
          </div>
          <div style={{ height: height + 'px' }}>
            <VirtualList
              itemCount={checkedUser.size}
              itemSize={itemSize}
              itemData={[...checkedUser.values()]}
              width='100%'
              height={(checkedUser.size ? height : 0)}
            >
              {renderUserItem}
            </VirtualList>
            {!checkedUser.size && <EmptyComp className={`${emptyCompClass}`}></EmptyComp>}
          </div>

        </div>
      }
      {canOpenSelectedOrgDialog &&
        <Dialog
          open={dialogRefOpen}
          setOpen={setDialogRefOpen}
          title={dialogNode?.label + `（${dialogUserList?.length}${_themeText.selectOrgBox.dialogUnit}）`}
          className='w-[600px] max-h-[auto]'
          boxClassName={`overflow-hidden flex-col`}
        >
          <div className='drilling—tree-container-v2 legoDrillingTreeV2Card h-[350px]!'>
            <div className="block w-full flex flex-col ">
              <Input
                value={keywordUserNameDialog}
                onChange={(e) => setKeywordUserNameDialog(e.target.value)}
                className="mb-2"
                placeholder={t('components.drillingTree.placeholderUserNameOrStudentId')}></Input>
              <div className='overflow-hidden relative'>
                <VirtualList
                  itemCount={dialogUserList.length}
                  itemSize={itemSize}
                  itemData={dialogUserList}
                  width='100%'
                  height={280}
                >
                  {renderUserDialogItem}
                </VirtualList>
                {!dialogUserList.length && <EmptyComp className={`${emptyCompClass} h-full`}></EmptyComp>}
              </div>

            </div>
          </div>

        </Dialog>
      }
    </div>}
    {/* {JSON.stringify(checkedKeys)} */}
    {elTreeBind && <Tree {...elTreeBind} key={elTreeBind} ref={treeRef}
      noRenderNode={true}
      // loadData={handleLoadData}
      treeData={tree[fields.children as keyof TREE]}
      // 是否关联父级子级选中
      checkStrictly={_checkStrictly}
      treeDataMap={treeMap}
      checkedKeys={checkedKeys}
      fieldNames={{
        key: 'id',
        title: 'label',
        children: fields.children || 'children',
      }}
      className="hidden"
      onCheck={handleOnCheckChange} //多选
      onSelect={handleOnCheckChange} //单选
    />
    }
  </div>
}
export default DrillingTree
