import path from 'path'
import { loadEnv, type ConfigEnv, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import tsconfigPaths from 'vite-tsconfig-paths'

// const baseLinkUrl = 'http://172.16.13.100:31901' // Development environment
const baseLinkUrl = 'http://127.0.0.1:7860' // Development environment

const target = process.env.VITE_PROXY_TARGET || baseLinkUrl

const apiRoutes = ['^/api/', '/health']

let proxyTargets = apiRoutes.reduce(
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

proxyTargets['/api'] = {
  target: baseLinkUrl,
  changeOrigin: true,
  withCredentials: true,
  secure: false,
}

proxyTargets['/bisheng'] = {
  target: baseLinkUrl,
  changeOrigin: true,
  withCredentials: true,
  secure: false,
}

proxyTargets['/tmp-dir'] = proxyTargets['/bisheng']

proxyTargets['/custom_base/api'] = {
  target,
  changeOrigin: true,
  withCredentials: true,
  secure: false,
  rewrite: (path: string) => path.replace(/^\/custom_base\/api/, '/api'),
  configure: (proxy: any) => {
    proxy.on('proxyReq', (proxyReq: any) => {
      console.log('Proxying request to:', proxyReq.path)
    })
  },
}

const app_env = { BASE_URL: '' }

// https://vite.dev/config/
export default ({ mode }: ConfigEnv): UserConfig => {
  return {
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
      createSvgIconsPlugin({
        iconDirs: [path.resolve(process.cwd(), 'src/assets/svgs')],
        symbolId: 'icon-[dir]-[name]',
      }),
      tsconfigPaths(),
    ],
    server: {
      host: '0.0.0.0',
      port: 3001,
      proxy: {
        ...proxyTargets,
      },
    },
    define: {
      'process.env': loadEnv(mode, process.cwd()),
    },
  }
}
