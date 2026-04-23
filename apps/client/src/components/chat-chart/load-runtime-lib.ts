type LoadableRuntimeLib = 'mermaid' | 'echarts'

const libPromises = new Map<LoadableRuntimeLib, Promise<any>>()

const getRuntimeLibSrc = (lib: LoadableRuntimeLib) => {
  const base = `${import.meta.env.BASE_URL}vditor/dist/js`
  if (lib === 'mermaid') return `${base}/mermaid/mermaid.min.js`
  return `${base}/echarts/echarts.min.js`
}

export const loadRuntimeLib = async (lib: LoadableRuntimeLib) => {
  const existing = (window as any)[lib]
  if (existing) return existing

  const pending = libPromises.get(lib)
  if (pending) return pending

  const src = getRuntimeLibSrc(lib)
  const script = document.createElement('script')
  script.src = src
  script.type = 'module'
  script.setAttribute('data-atai-runtime-lib', lib)

  const promise = new Promise<any>((resolve, reject) => {
    script.onload = () => {
      const timer = window.setInterval(() => {
        const loaded = (window as any)[lib]
        if (!loaded) return
        window.clearInterval(timer)
        resolve(loaded)
      }, 100)
    }
    script.onerror = () => reject(new Error(`Failed to load ${lib} from ${src}`))
  })

  libPromises.set(lib, promise)
  document.head.appendChild(script)
  return promise
}
