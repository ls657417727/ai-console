import logo from '@/assets/imgs/logo.png'

const LayoutLoading = () => {
  return (
    <div className='flex h-screen w-screen items-center justify-center bg-slate-50'>
      <style>{`
        @keyframes scan-vertical {
          0% { transform: translateY(-100%); opacity: 0; }
          50% { opacity: 1; }
          100% { transform: translateY(100%); opacity: 0; }
        }
        @keyframes slow-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes reverse-spin {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        .animate-slow-spin { animation: slow-spin 8s linear infinite; }
        .animate-reverse-spin { animation: reverse-spin 4s linear infinite; }
        .animate-scan { animation: scan-vertical 2s ease-in-out infinite; }
      `}</style>

      <div className='relative flex flex-col items-center gap-12'>
        <div className='relative flex items-center justify-center'>

          {/* 1. 最外层：极细装饰环（刻度感） */}
          <div className='absolute h-56 w-56 rounded-full border border-slate-200/60 animate-slow-spin'>
            <div className='absolute top-0 left-1/2 -translate-x-1/2 w-1 h-3 bg-blue-400/40 rounded-full' />
          </div>

          {/* 2. 中间层：双色断点轨道 */}
          <div className='absolute h-44 w-44 rounded-full border-[1.5px] border-transparent border-t-blue-500/80 border-r-blue-500/20 animate-spin' />
          <div className='absolute h-44 w-44 rounded-full border-[1.5px] border-transparent border-b-indigo-400/80 border-l-indigo-400/20 animate-reverse-spin' />

          {/* 3. 内层：毛玻璃质感底座 */}
          <div className='absolute h-32 w-32 rounded-full bg-white/40 backdrop-blur-sm border border-white shadow-xl shadow-blue-500/5' />

          {/* 4. Logo 容器 */}
          <div className='relative z-10 p-4'>
            <img
              src={logo}
              className='h-13 w-auto opacity-90'
              alt='Loading'
            />
            {/* 科技扫描线 */}
            <div className="absolute inset-0 overflow-hidden rounded-xl pointer-events-none">
              <div className="w-full h-1/2 bg-gradient-to-b from-transparent via-blue-400/20 to-transparent animate-scan" />
            </div>
          </div>

          {/* 5. 装饰小点（四个象限） */}
          {[0, 90, 180, 270].map((deg) => (
            <div
              key={deg}
              className="absolute w-1.5 h-1.5 bg-blue-500/30 rounded-full"
              style={{ transform: `rotate(${deg}deg) translateY(-110px)` }}
            />
          ))}
        </div>

        {/* 文字部分：更现代的字体处理 */}
        <div className='flex flex-col items-center gap-3'>
          <span className='text-slate-400 font-light tracking-[0.4em] text-[10px] uppercase'>
            System Processing
          </span>
          <div className='flex gap-1'>
            <div className='w-1 h-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.3s]' />
            <div className='w-1 h-1 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]' />
            <div className='w-1 h-1 rounded-full bg-blue-500 animate-bounce' />
          </div>
        </div>
      </div>
    </div>
  );
};


export default LayoutLoading;
