// @ts-nocheck
import { useEffect, useState } from 'react';
import Tree from '..';
export default function App() {
  const [checkedKeys, setCheckedKeys] = useState<string[]>(['1-1']);
  useEffect(() => {
    // console.log(checkedKeys,'checkedKeys')
  }, [checkedKeys])
  const treeData = [
    {
      id: '1',
      name: '前端',
      nodes: [
        { id: '1-1', name: 'React' },
        { id: '1-2', name: 'Vue' },
      ],
    },
    {
      id: '2',
      name: '后端',
      nodes: [
        { id: '2-1', name: 'java' },
        { id: '2-2', name: 'Python' },
      ],
    },
  ];
  const onCheckChange = (checkKeys, { node, halfChecksKeys }) => {
    setCheckedKeys(checkKeys);
    console.log('选择的', node, checkKeys)
  }
  const onExpand = (checkKeys, info) => {

    console.log('expand扩展的', checkKeys, info)
  }
  const onHalfCheckChange = (checkKeys) => {
    console.log('半选值', checkKeys)
  }
  return (
    <div className="p-4 max-w-md mx-auto border rounded-lg shadow-sm bg-white">
      <h3 className="text-lg font-medium mb-3 text-gray-800">请选择多项</h3>
      <Tree
        treeData={treeData}
        fieldNames={{ key: 'id', title: 'name', children: 'nodes' }}
        checkable
        checkedKeys={checkedKeys}
        onCheck={(checkedKes, info) => { onCheckChange(checkedKes, info as any) }}
        onHalfChecks={(checkedKes) => onHalfCheckChange(checkedKes)}

        onExpand={(checkedKes, info) => { onExpand(checkedKes, info as any) }}
      />
    </div>

  );
}
