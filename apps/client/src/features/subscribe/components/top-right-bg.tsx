import BgPng from '@/assets/imgs/bg-right-top-subscribe.png'


export default function TopRightBgSubscribe({className=''}) {
  return (
    <div className={"absolute right-[-32px]  max-w-[50%] top-[-24px] z-1 flex justify-end "+className}>
      <img src={BgPng} alt="bg" className="h-[220px]" />
    </div>
  )
}
