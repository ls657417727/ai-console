import blueBgImg from '@/assets/imgs/blue-bg.png'
import star1 from '@/assets/imgs/star-1.png'
import star2 from '@/assets/imgs/star-2.png'

export function StartBg() {
  return (
    <div className='w-full relative'>
      <img src={blueBgImg} className='w-full h-[130px]' alt="" />
      <div className='w-[1220px] h-full absolute top-0 left-[50%] translate-x-[-50%] flex overflow-hidden'>
        <div className='flex-1 h-full'>
          <img src={star1} className='w-full h-auto' alt="" />
        </div>
        <div className='flex-1 h-full'>
          <img src={star2} className='w-full h-auto' alt="" />
        </div>
      </div>
    </div>
  )
}
