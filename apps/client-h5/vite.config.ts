import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { visualizer } from 'rollup-plugin-visualizer'
import tsconfigPaths from 'vite-tsconfig-paths'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import path from 'path'
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_PROXY_TARGET
  const apiRoutes = ['/atai-agent/system', '/atai-agent-platform']

  const proxyTargets = apiRoutes.reduce(
    (proxyObj, route) => {
      proxyObj[route] = {
        target: target,
        changeOrigin: true,
        withCredentials: true,
        secure: false,
        ws: true,
      }
      return proxyObj
    },
    {} as Record<string, any>
  )

  return {
    plugins: [
      react(),
      tailwindcss(),
      tsconfigPaths(),
      visualizer({
        open: false, // 构建完成后自动打开浏览器
        gzipSize: true, // 显示 gzip 压缩后的大小
        brotliSize: true,
        filename: 'build.html', // 生成的文件名
      }),
      createSvgIconsPlugin({
        iconDirs: [path.resolve(process.cwd(), 'src/assets/svgs')],
        symbolId: 'icon-[dir]-[name]',
      }),
    ],
    resolve: {
      // Make all shadcn/Radix dependencies in h5 share the same React runtime.
      dedupe: ['react', 'react-dom', 'react/jsx-runtime'],
    },
    server: {
      host: '0.0.0.0',
      port: 3002,
      proxy: {
        ...proxyTargets,
      },
    },
    define: {
      'process.env': loadEnv(mode, process.cwd()),
      __APP_ENV__: JSON.stringify({
        BASE_URL: env.VITE_APP_API_BASE_URL ?? '',
      }),
    },
  }
})
