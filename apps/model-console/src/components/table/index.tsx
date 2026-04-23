import { useEffect, useRef, useState, useMemo, useDeferredValue, useCallback, memo, isValidElement, cloneElement, type ReactElement, useLayoutEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Checkbox, ScrollArea, ScrollBar, isNotEmpty } from "@gce/ui"
import { ChevronDown, ChevronRight } from "lucide-react"
import type { DataTableProps } from "./type.ts"
import EmptyComp from "@/components/common/empty-comp.js"
import { cn, formatDate } from "@/lib/utils"
import AutoPagination from "@/components/pagination/auto-pagination"
import Loading from "../common/loading.js"
import LineClampTooltip from "../common/line-clamp-tooltip"

// number \ string 转化 px
const dealPx = (pxValue?: string | number) => {
  if (!pxValue) {
    return 'auto'
  }
  const value = parseFloat(String(pxValue))
  if (Number.isNaN(value)) {
    return 'auto'
  }
  return value + 'px'
}
// 获取单元格样式
const getStyleCell = (column: any) => {
  return { width: dealPx(column.width), maxWidth: dealPx(column.width), minWidth: dealPx(column.minWidth) }
}

// 子组件：抽离行渲染以支持 React.memo
const TableBodyRow = memo(({
  record,
  columns,
  index,
  rowKey,
  rowSelection,
  isSelected,
  onCheckedChange,
  onRowClick,
  treeTable,
  expanded,
  toggleExpand,
  headerTextAlign,
  groupHoverBg
}: any) => {
  const recordKey = typeof rowKey === "function" ? rowKey(record) : record[rowKey] || index.toString();

  const renderCellContent = (column: any) => {
    const _coverTime = ['createTime', 'updateTime'];
    const value = record[column.dataIndex];
    let content = _coverTime.includes(column.dataIndex) ? formatDate(value) : value;

    if (column.render) {
      content = column.render(value, record, index);
      return content
    }
    return isNotEmpty(content) ? record[column.dataIndex] : '-'; //无自定义渲染，为空设置为 '-'
  };

  return (
    <TableRow
      className='group hover:bg-transparent h-[54px]'
      onClick={(e) => onRowClick(record, e)}
    >
      {rowSelection && (
        <TableCell className={cn(`sticky left-0 text-${headerTextAlign} bg-background z-[2] w-[40px] text-center`, groupHoverBg)}>
          <Checkbox
            disabled={rowSelection?.disabledFn?.(record) || false}
            checked={isSelected}
            onCheckedChange={(checked) => onCheckedChange(checked, record)}
            onClick={(e) => e.stopPropagation()} // 阻止行点击
          />
        </TableCell>
      )}

      {columns.map((column: any, columnIndex: number) => {
        const content = renderCellContent(column);
        // 只有字符串或数字才显示原生 title
        const isSimpleValue = typeof content === 'string' || typeof content === 'number';

        // 树形缩进样式
        const treeStyle = columnIndex === 0 && treeTable ? { paddingLeft: `${record.depth * 1.5}rem` } : {};

        return (
          <TableCell
            key={column.key || columnIndex}
            style={getStyleCell(column)}
            className={cn(
              groupHoverBg,
              'break-all z-1',
              `max-w-[300px]`,
              column.fixed === 'left' ? 'sticky left-0 z-[2] bg-background' : '',
              column.fixed === 'right' ? 'sticky right-0 z-[2] bg-background' : '',
              `text-${column.align || headerTextAlign} ${column.className || ''}`
            )}
          >
            <div
              style={treeStyle}
              className={cn(
                "flex items-center gap-1",
                (column.align || headerTextAlign) === 'center' ? "justify-center" :
                  (column.align || headerTextAlign) === 'right' ? "justify-end" : "justify-start"
              )}
            >
              {columnIndex === 0 && treeTable && record.hasChildren && (
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(recordKey);
                  }}
                  className="cursor-pointer inline-block shrink-0"
                >
                  {expanded.has(recordKey) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </span>
              )}
              {isSimpleValue ? (
                <LineClampTooltip lines={2} className="break-all">
                  {String(content)}
                </LineClampTooltip>
              ) : (
                <div className="break-all line-clamp-2">{content}</div>
              )}
            </div>
          </TableCell>
        );
      })}
    </TableRow>
  );
});

TableBodyRow.displayName = "TableBodyRow";

// 主组件
export default function TableCom<T extends Record<string, any>>({
  data,
  columns = [],
  loading = false,
  pagination,
  headerTextAlign = 'left',
  rowKey = "id",
  emptyText = <EmptyComp />,
  className = "",
  boxClassName = '',
  rowSelection = undefined,
  treeTable = false,
  defaultExpandAll = false,
  showJumpInput = false,
  onRowSelectionChange = () => { },
  onRowClick = () => { },
}: DataTableProps<T>) {
  const isSelectKeys: boolean = (rowSelection as any)?.selectKeys ? true : false

  const init = useRef(true);
  const deferredData = useDeferredValue(data);
  const hasIncomingData = data.length > 0;
  const deferredIsStaleAtEmpty =
    deferredData !== data && deferredData.length === 0 && hasIncomingData;
  const visualLoading = loading || deferredIsStaleAtEmpty;

  // 使用 Set 优化查询性能
  const [selectedRowKeys, setSelectedRowKeys] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  // 辅助函数：统一获取 ID
  const getRecordId = useCallback((record: T, index: number): string => {
    if (typeof rowKey === "function") {
      return (rowKey as (record: T) => string)(record);
    }
    // 否则当作 key 处理
    return String(record[rowKey as string] || index.toString());
  }, [rowKey]);

  // 扁平化树结构逻辑
  const flatData = useMemo(() => {
    const result: any[] = [];
    const flatten = (nodes: any[], depth = 0) => {
      nodes.forEach((node, idx) => {
        const id = getRecordId(node, result.length);
        const hasChildren = !!(node.children && node.children.length > 0);

        // 浅拷贝对象，避免污染原始数据
        const item = { ...node, depth, hasChildren, _innerId: id };
        result.push(item);

        if (hasChildren && expanded.has(id)) {
          flatten(node.children, depth + 1);
        }
      });
    };

    if (treeTable) {
      flatten(deferredData);
      return result;
    }
    return deferredData.map((item, idx) => ({ ...item, _innerId: getRecordId(item, idx) }));
  }, [deferredData, expanded, treeTable, getRecordId]);

  // 派生全选状态
  const isAllChecked = useMemo(() => {
    // 禁用的不判断 全选
    const enableData = flatData.filter((item) => !(rowSelection as any)?.disabledFn?.(item))
    return flatData.length > 0 && enableData.length && enableData.every(item => selectedRowKeys.has(item._innerId));
  }, [flatData, selectedRowKeys]);

  const isIndeterminate = useMemo(() => {
    // 禁用的不判断 半选
    const enableData = flatData.filter((item) => !(rowSelection as any)?.disabledFn?.(item))
    const selectedInCurrentPage = enableData.filter(item => selectedRowKeys.has(item._innerId)).length;
    return selectedInCurrentPage > 0 && selectedInCurrentPage < enableData.length;
  }, [flatData, selectedRowKeys]);

  // 事件处理（useCallback 缓存）
  const toggleExpand = useCallback((id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const onHandleSelectionChange = useCallback((newKeys: Set<string>) => {
    setSelectedRowKeys(newKeys);
    // 回调通知外部，过滤出对应的原始对象
    const selectedRows = flatData.filter(item => newKeys.has(item._innerId));
    onRowSelectionChange(selectedRows);
    if (typeof rowSelection === 'object') {
      rowSelection?.onRowSelectionChange?.(selectedRows);
    }
  }, [flatData, onRowSelectionChange]);

  const onCheckedChange = useCallback((checked: boolean | 'indeterminate', record?: any) => {
    // console.log('selectKeys',checked,record)
    if (record) {
      // 单行操作
      const id = record._innerId;
      const next = new Set(selectedRowKeys);
      checked ? next.add(id) : next.delete(id);
      onHandleSelectionChange(next);
    } else {
      // 全选操作
      if (checked === true) {
        const next = new Set(selectedRowKeys);
        flatData.forEach(item => {
          if (!(rowSelection as any)?.disabledFn?.(item)) {
            next.add(item._innerId)
          }
        });
        onHandleSelectionChange(next);
      } else {
        const next = new Set(selectedRowKeys);
        flatData.forEach(item => {
          if (!(rowSelection as any)?.disabledFn?.(item)) {
            next.delete(item._innerId)
          }
        });
        // flatData.forEach(item => next.delete(item._innerId));
        onHandleSelectionChange(next);
      }
    }
  }, [flatData, selectedRowKeys, onHandleSelectionChange]);

  // 初始化展开逻辑
  useEffect(() => {
    if (treeTable && defaultExpandAll && init.current) {
      const allIds: string[] = [];
      const getIds = (list: any[]) => {
        list.forEach((item, idx) => {
          if (item.children?.length) {
            allIds.push(getRecordId(item, idx));
            getIds(item.children);
          }
        });
      };
      getIds(deferredData);
      setExpanded(new Set(allIds));
    }
    init.current = false;
  }, [deferredData, treeTable, defaultExpandAll, getRecordId]);
  const clearCheckedKeys = () => {
    if (!isSelectKeys) { //外部没有配置值，清空选中
      setSelectedRowKeys(new Set());
    }
  }
  // 数据变化清空选择（可选需求，根据业务决定）
  useEffect(() => {
    clearCheckedKeys()
  }, [deferredData]);
  useEffect(() => {
    if (typeof rowSelection === 'object') {
      setSelectedRowKeys(new Set(rowSelection?.selectKeys as string[] || []))
    }
  }, [(rowSelection as any)?.selectKeys]) //回显,会出现刷新数据清空选择的问题
  const groupHoverBg = 'group-hover:bg-[rgb(232,239,253)] dark:group-hover:bg-[rgb(24,24,24)] transition-colors';
  // 为空态组件透传 loading，便于内部自行处理显示
  const renderEmptyText = useMemo(() => {
    return isValidElement(emptyText)
      ? cloneElement(emptyText as ReactElement<any>, { loading: visualLoading })
      : emptyText;
  }, [emptyText, visualLoading]);

  return (
    <div className={cn("h-full flex flex-col gap-4 relative w-full flex-1 overflow-hidden", boxClassName)}>
      <ScrollArea
        type='auto'
        className="gce-table-scroll-area flex-1 bg-background rounded-[6px] border-[1px] relative [container-type:inline-size] contain-inline-size [will-change:width]"
      >
        <Table
          boxClassName="overflow-visible h-full bg-transparent rounded-none border-0 relative"
          className={cn("min-w-max", className)}
        >
          <TableHeader className="sticky top-0 z-[10] bg-layout h-[48px]">
            <TableRow className="hover:bg-transparent">
              {rowSelection && (
                <TableHead className={cn("sticky left-0 bg-layout z-[11] w-[40px] text-center")}>
                  <Checkbox
                    checked={isIndeterminate ? 'indeterminate' : Boolean(isAllChecked)}
                    disabled={flatData.length === 0}
                    onCheckedChange={(e) => onCheckedChange(e)}
                  />
                </TableHead>
              )}
              {columns.map((column, idx) => (
                <TableHead
                  key={column.key || idx}
                  style={getStyleCell(column)}
                  className={cn(
                    "font-[500] text-text-primary text-sm max-w-[350px] truncate",
                    column.fixed === 'left' ? "sticky left-0 z-[11] bg-layout" : "",
                    column.fixed === 'right' ? "sticky right-0 z-[11] bg-layout" : "",
                    `text-${column.align || headerTextAlign}`,
                    column.className
                  )}
                >
                  {column.title}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>

          <TableBody>
            {flatData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length + (rowSelection ? 1 : 0)}
                  className="p-0"
                >
                  {/*
                  - sticky left-0: 吸附在滚动窗口最左侧
                  - w-[100cqw]: 强制宽度等于“滚动容器”的可视宽度，忽略表格实际宽度
                  - flex justify-center: 在可视宽度内水平居中
                */}
                  <div className="sticky left-0 flex items-center justify-center w-[100cqw] h-full">
                    {!visualLoading && renderEmptyText}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              flatData.map((record, index) => (
                <TableBodyRow
                  key={record._innerId}
                  record={record}
                  index={index}
                  columns={columns}
                  rowKey="_innerId"
                  rowSelection={rowSelection}
                  isSelected={selectedRowKeys.has(record._innerId)}
                  onCheckedChange={onCheckedChange}
                  onRowClick={onRowClick}
                  treeTable={treeTable}
                  expanded={expanded}
                  toggleExpand={toggleExpand}
                  headerTextAlign={headerTextAlign}
                  groupHoverBg={groupHoverBg}
                />
              ))
            )}
          </TableBody>
        </Table>
        <ScrollBar orientation='horizontal' />
      </ScrollArea>

      <Loading loading={visualLoading} className={pagination ? 'h-[calc(100%-52px)]' : ''} />

      {pagination && (
        <div className="bg-background w-full flex-shrink-0">
          <AutoPagination
            className="justify-end w-full"
            page={pagination.current}
            pageSize={pagination.pageSize}
            total={pagination.total}
            onChange={(page, size) => {
              clearCheckedKeys(); // 换页清空
              pagination.onChange(page, size);
            }}
            showJumpInput={showJumpInput}
          />
        </div>
      )}
    </div>
  );
}
