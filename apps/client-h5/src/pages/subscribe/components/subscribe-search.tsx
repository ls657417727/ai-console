import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import SearchPng from '@/assets/imgs/agent/search-jianbian.png'
type SubscribeSearchProps = {
  keyword: string
  onChange: (value: string) => void
}

export default function SubscribeSearch({
  keyword,
  onChange,
}: SubscribeSearchProps) {
  return (
    <div className='relative'>
      {/* <Search className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#7A5CFF]' /> */}
      <img src={SearchPng} className='pointer-events-none z-1 absolute left-3 top-1/2 size-5 -translate-y-1/2' />
      <Input
        value={keyword}
        placeholder='请输入'
        className='h-9 rounded-[8px] border-transparent bg-background pl-10 pr-4 text-sm text-[#22262B] shadow-none placeholder:text-[#9399A1] focus-visible:ring-[#165DFF]'
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
    </div>
  )
}
