// @ts-nocheck
import React, { useState } from 'react';
import Tree from '..'; // 使用我们之前写的 Tree 组件（需支持 loadData）
// 模拟后端接口
const mockApi = {
  // 根节点
  'root': ['province-beijing', 'province-shanghai', 'province-guangdong'],

  // 省级 -> 市级
  'province-beijing': ['city-beijing-dongcheng', 'city-beijing-xicheng'],
  'province-shanghai': ['city-shanghai-pudong', 'city-shanghai-minhang'],
  'province-guangdong': ['city-guangzhou', 'city-shenzhen'],

  // 市级 -> 区级（仅广州演示）
  'city-guangzhou': ['district-tianhe', 'district-yuexiu'],
  'city-shenzhen': ['district-nanshan', 'district-futian'],
};

// 节点标题映射
const titleMap = {
  'province-beijing': '北京市',
  'province-shanghai': '上海市',
  'province-guangdong': '广东省',
  'city-beijing-dongcheng': '东城区',
  'city-beijing-xicheng': '西城区',
  'city-shanghai-pudong': '浦东新区',
  'city-shanghai-minhang': '闵行区',
  'city-guangzhou': '广州市',
  'city-shenzhen': '深圳市',
  'district-tianhe': '天河区',
  'district-yuexiu': '越秀区',
  'district-nanshan': '南山区',
  'district-futian': '福田区',
};
export default function AsyncLoadTree() {
  const [treeData, setTreeData] = useState<any[]>([
    { id: 'root', name: '中国', isLeaf: false }, // 根节点
  ]);
  /*
  //tree会卡顿 模拟异步加载
    const loadData = (node) => {
      const fieldsChild = fields['children']
      const fieldsKey = fields['value']
      return new Promise<{ id: string; name: string; isLeaf?: boolean }[]>((resolve) => {
        const key = node[fieldsKey];
        setTimeout(() => {
          const childs = treeMap.get(key)[fieldsChild] || [];
          // const children = childKeys.map((childKey) => ({
          // 	id: childKey,
          // 	name: titleMap[childKey] || childKey,
          // 	isLeaf: !mockApi[childKey], // 如果没有子级，则为叶子节点
          // }));
          childs.map((node) => ({
            ...node,
            [fieldsChild]:[],
            isLeaf:(node[fieldsChild] || []).length === 0
          }))
          resolve(childs);
        }, 200); // 模拟网络延迟
      });
    };
    // 处理节点展开
    const handleLoadData = async (node) => {
      const fieldsChild = fields['children']
      const children = await loadData(node);
      if (children.length === 0) return;
      // 更新 treeData：找到当前 node，设置 children
      const updateTree = (nodes) => {
        return nodes.map((n,index) => {
          if (n.id === node.id) {
            return { ...n, [fieldsChild]: children }; // 注意：字段名要匹配 fieldNames.children
          }
          if (n[fieldsChild]) {
            return { ...n, [fieldsChild]: updateTree(n[fieldsChild]) };
          }
          return n;
        })};

      console.log('updateTree(root)',updateTree(root))
      setRootFn([...updateTree(root)]);
    };


  */
  // 模拟异步加载
  const loadData = (node) => {
    return new Promise<{ id: string; name: string; isLeaf?: boolean }[]>((resolve) => {
      const key = node.id;
      console.log('Loading children for:', key);

      setTimeout(() => {
        const childKeys = mockApi[key] || [];
        const children = childKeys.map((childKey) => ({
          id: childKey,
          name: titleMap[childKey] || childKey,
          isLeaf: !mockApi[childKey], // 如果没有子级，则为叶子节点
        }));
        resolve(children);
      }, 800); // 模拟网络延迟
    });
  };

  // 处理节点展开
  const handleLoadData = async (node) => {
    console.log('handleLoadData', handleLoadData)
    const children = await loadData(node);
    if (children.length === 0) return;

    // 更新 treeData：找到当前 node，设置 children
    const updateTree = (nodes) =>
      nodes.map((n) => {
        if (n.id === node.id) {
          return { ...n, nodes: children }; // 注意：字段名要匹配 fieldNames.children
        }
        if (n.nodes) {
          return { ...n, nodes: updateTree(n.nodes) };
        }
        return n;
      });
    setTreeData(updateTree(treeData));
  };

  return (
    <div className="p-4 max-w-md mx-auto border rounded-sm shadow bg-white">
      <h3 className="text-lg font-medium mb-3 text-gray-800">异步加载示例</h3>

      <Tree
        treeData={treeData}
        fieldNames={{ key: 'id', title: 'name', children: 'nodes' }}
        checkable={false}
        selectable

        // 🔥 核心：异步加载函数
        loadData={handleLoadData}

        // 可选：默认展开根
        defaultExpandedKeys={[]}

        // 可选：搜索
        searchValue=""
      />
    </div>
  );
}
