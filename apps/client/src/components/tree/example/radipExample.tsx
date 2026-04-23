// @ts-nocheck
import React, { useState } from 'react';
import Tree from '..'; // 引入我们之前写的完整 Tree 组件

function SingleSelectTreeExample() {
  const [selectedKeys, setSelectedKeys] = useState<string[]>(['1-3']);

  // 模拟数据：字段名为 id/name/nodes
  const treeData = [
    {
      id: '1',
      name: '前端开发',
      nodes: [
        { id: '1-1', name: 'React' },
        { id: '1-2', name: 'Vue.js' },
        { id: '1-3', name: 'Angular' },
      ],
    },
    {
      id: '2',
      name: '后端开发',
      nodes: [
        { id: '2-1', name: 'Node.js' },
        { id: '2-2', name: 'Python' },
        { id: '2-3', name: 'Java' },
      ],
    },
    {
      id: '3',
      name: '设计',
      nodes: [
        { id: '3-1', name: 'UI 设计' },
        { id: '3-2', name: 'UX 研究' },
      ],
    },
  ];

  const handleSelect = (keys: string[], info: { node: any }) => {
    // keys 是数组，但我们只取第一个（单选）
    const selectedKey = keys[0];
    console.log('Selected Node:', info.node);
    setSelectedKeys([selectedKey]); // 只保留一个
  };

  return (
    <div className="p-4 max-w-md mx-auto border rounded-lg shadow-sm bg-white">
      <h3 className="text-lg font-medium mb-3 text-gray-800">请选择一项</h3>

      <Tree
        treeData={treeData}
        fieldNames={{ key: 'id', title: 'name', children: 'nodes' }}

        // 🔶 关键：关闭多选框，开启可选择
        checkable={false}           // 不显示复选框
        selectable={true}           // 允许点击选择

        selectedKeys={selectedKeys} // 受控选中项
        onSelect={handleSelect}     // 点击回调

        // 可选：添加搜索
        searchValue=""
      />

      {selectedKeys.length > 0 && (
        <div className="mt-4 p-3 bg-blue-50 rounded text-sm text-blue-800">
          已选择: <strong>{selectedKeys[0]}</strong>
        </div>
      )}
    </div>
  );
}

export default SingleSelectTreeExample;
