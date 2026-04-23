import { useEffect, useState } from 'react';
import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, Select, SelectTrigger, SelectItem, SelectContent } from '@gce/ui';
import { Input } from '@gce/ui/components/input';
import { useTranslation } from 'react-i18next';
interface IProps {
  /** 当前页码 */
  page: number,
  /** limit */
  pageSize: number,
  pageSizes?: number[],
  /** item total */
  total: number,
  /** 最多同时显示 item 数 */
  maxVisiblePages?: number,
  /** Function to handle page change */
  onChange?: (p: number, size: number) => void,
  className?: string,
  /** 是否开启跳转页功能 */
  showJumpInput?: boolean
  /**显示分页大小 */
  showPageSize?: boolean
  /**是否显示total */
  showTotal?: boolean
}
/**该项目分页 */
const AutoPagination = ({ page, pageSize, showTotal = true, pageSizes = [10, 20, 30, 50, 100], showPageSize = true, total, maxVisiblePages = 5, className, onChange, showJumpInput = true }: IProps) => {
  const { t } = useTranslation();
  const totalPages = Math.ceil(total / pageSize);
  const [jumpPage, setJumpPage] = useState<string>("");
  const [size, setPageSize] = useState<number>(pageSize);
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== page) {
      onChange?.(newPage, size);
    }
  };
  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    onChange?.(1, newSize);
  }
  const handleJumpPage = () => {
    const pageNum = parseInt(jumpPage, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      handlePageChange(pageNum);
    }
  };

  const handleJumpInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setJumpPage(e.target.value);
  };

  const handleJumpInputBlur = () => {
    handleJumpPage();
  };

  const renderPaginationItems = () => {
    const items = [];
    const startPage = Math.max(1, page - Math.floor(maxVisiblePages / 2));
    const endPage = Math.min(totalPages || 1, startPage + maxVisiblePages - 1);

    if (page !== 1) {
      items.push(
        <PaginationItem key="start">
          <PaginationLink href="javascript:;" onClick={() => handlePageChange(1)}>
            <ChevronsLeft />
          </PaginationLink>
        </PaginationItem>
      );
    }

    items.push(
      <PaginationItem key="previous">
        <PaginationPrevious href="javascript:;"
          className={page === startPage ? 'text-gray-400' : ''}
          onClick={() => handlePageChange(page - 1)} />
      </PaginationItem>
    );

    for (let i = startPage; i <= endPage; i++) {
      items.push(
        <PaginationItem key={i}>
          <PaginationLink href="javascript:;"
            size="default"
            className={`h-8 min-w-8 px-2 whitespace-nowrap ${page === i ? 'font-bold' : 'text-gray-500'}`}
            onClick={() => handlePageChange(i)} isActive={i === page}>
            {i}
          </PaginationLink>
        </PaginationItem>
      );
    }

    items.push(
      <PaginationItem key="next">
        <PaginationNext href="javascript:;"
          className={page === endPage ? 'text-gray-400' : ''}
          onClick={() => handlePageChange(page + 1)} />
      </PaginationItem>
    );

    if (page !== totalPages) {
      items.push(
        <PaginationItem key="end">
          <PaginationLink href="javascript:;" onClick={() => handlePageChange(totalPages)} >
            <ChevronsRight />
          </PaginationLink>
        </PaginationItem>
      );
    }

    return items;
  };
  // 渲染总数
  const renderPaginationTotals = () => {
    const start = Math.min((page - 1) * size + 1, total);
    const end = Math.min(page * size, total);
    return (<PaginationItem key="total">
      <div className="flex items-center text-sm px-2">
        {t('pagination.bomly')} {start} - {end} {t('pagination.items')} <span className='mx-2'>/</span> {t('pagination.total')} {total} {t('pagination.items')}
      </div>
    </PaginationItem>
    );
  }
  useEffect(() => {
    const totalPages = Math.ceil(total / size);
    if (page > totalPages && totalPages > 0) {
      // 当前页 > 最大页数 → 跳到最大页
      onChange?.(totalPages, size);
    } else if (totalPages === 0 && page > 1) {
      // 没有数据了，但 page 不是 1 → 回到第一页
      onChange?.(1, size);
    }
  }, [total])
  return (
    <Pagination className={className}>
      <PaginationContent className='flex-wrap'>
        {showTotal && renderPaginationTotals()}
        {renderPaginationItems()}
        {/* pageSize */}
        {showPageSize && (
          <PaginationItem key="pageSize">
            <div className="flex items-center text-sm gap-1">
              <Select value={String(size || "")} onValueChange={(e) => handlePageSizeChange(Number(e))}>
                <SelectTrigger
                  className="px-3 h-8 focus-visible:ring-0 border-b1 shadow-none rounded-md py-[6px] w-full"
                >{/* focus-visible:ring-0 取消聚焦可见性 */}
                  {`${size}${t('pagination.items')}/${t('pagination.page')} `}
                </SelectTrigger>
                <SelectContent className='w-10'>
                  {pageSizes?.map((option, index) => (
                    <SelectItem className='cursor-pointer' key={index} value={String(option)}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </PaginationItem>
        )}
        {/* Conditionally render the "Jump to Page" input */}
        {showJumpInput && (
          <PaginationItem key="jump">
            <div className="flex items-center text-sm gap-1">
              <span>{t('pagination.jumpTo')}</span>
              <Input
                type="number"
                className="w-[40px] h-6 text-center p-0"
                value={jumpPage}
                onChange={handleJumpInputChange}
                onBlur={handleJumpInputBlur}
                onKeyDown={(e) => e.key === 'Enter' && handleJumpPage()}
              />
              <span>{t('pagination.page')}</span>
            </div>
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
};

export default AutoPagination;
