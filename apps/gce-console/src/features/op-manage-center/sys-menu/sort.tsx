
import { useEffect, useState } from 'react';
import { useTranslation } from "react-i18next"
import { useToast } from "@/hooks/use-toast"
import DragTree from '@/components/drag-tree';
import { sysMenuTreeGet, type SysMenuTreeVO, sysMenuSortPost } from '@/servers';
import BreadcrumbComp from '@/components/breadcrumb';
import SvgIcon from '@/components/common/svg-icon';
import { TableLayout } from '@/components/table/table-layout';
import { ViewLayout } from '@/components/layout/view-layout';
export default function TreeDnD() {
  const { t } = useTranslation()
  const { message } = useToast()
  // ✅ 初始树数据（children 永远保留）
  const [tree, setTree] = useState<SysMenuTreeVO[]>([]);
  const handleDragChange = async (val: any[], active: any, over: any) => {
    const menuList = val;
    const { id } = active
    // 当前拖拽的元素
    const dragItem = findTreeItem(menuList, id);
    // 父级
    const parentItem = dragItem.parentId && findTreeItem(menuList, dragItem.parentId);
    const params = {
      parentId: dragItem.parentId || '',
      ids: parentItem ? parentItem.children.map((item: any) => item.id) : menuList.map((item) => item.id)
    }
    const treeBack = [...tree]

    setTree(menuList)

    const { error } = await sysMenuSortPost(params);
    if (!error) {
      message({
        description: t('page.system.menu.sortSuccess'),
        // title: t('common.tip'),
        variant: 'success'
      })
    } else {
      setTree(treeBack)
    }
  }
  // 通过id找树型中的数据
  const findTreeItem = (list: any[], id: string) => {
    let findItem: any = undefined
    list.find((item: any) => {
      if (item.id === id) {
        findItem = item;
        return true
      } else {
        findItem = findTreeItem(item.children || [], id)
        if (findItem) return true
      }
    })
    return findItem
  }
  const getListAPI = async () => {
    const { error, data } = await sysMenuTreeGet({});
    if (!error) {
      setTree(data?.content || [])
    }
  }
  useEffect(() => {
    getListAPI()
  }, [])

  return <ViewLayout
    header={
      <BreadcrumbComp backUrl='/menu' className='mb-4' list={[
        {
          name: t('page.system.menu.title'),
          to: '/menu',
        },
        {
          name: t('page.system.menu.dragsort'),
          to: '/menu/sort',
        },
      ]}></BreadcrumbComp>
    }>
    <div className='flex-1 flex flex-col gap-1 overflow-hidden select-none'>
      <div className='flex items-center gap-2 p-2'>
        <SvgIcon size={24} name='info-tip'></SvgIcon>
        <span className='text-text-regular'>{t('page.system.menu.sortTips')}</span>
      </div>
      <div className='px-2 flex-1 overflow-auto'>
        <DragTree treeData={tree} onChange={handleDragChange} rowHeight={36} fieldNames={{ key: 'id', title: 'name', icon: 'icon_url', children: 'children' }}></DragTree>
      </div>
    </div>
  </ViewLayout>
}
