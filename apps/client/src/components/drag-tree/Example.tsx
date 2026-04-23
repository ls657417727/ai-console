
import { useState } from 'react';
import DragTree from '@/components/drag-tree';
export default function TreeDnD() {
  // ✅ 初始树数据（children 永远保留）
  const [tree, setTree] = useState([
    {
      id: '1',
      name: '文件夹 A',
      child: [
        { id: '2', name: '文件 1' },
        { id: '3', name: '文件 2' },
      ],
    },
    {
      id: '4',
      name: '文件夹 B',
      child: [
        {
          id: '5',
          name: '子文件夹 B1',
          child: [
            { id: '6', name: '文件 3' },
            { id: '7', name: '文件 4' },
          ],
        },
        { id: '8', name: '文件 5' },
      ],
    },
  ]);
  const DragChange = (val: any) => {
    setTree(val)
  }
  return (
    <div className="pt-4 h-[calc(100%-40px)]  overflow-y-auto select-none">
      <DragTree treeData={tree} onChange={DragChange} fieldNames={{ key: 'id', children: 'child' }}></DragTree>
    </div>
  );
}
