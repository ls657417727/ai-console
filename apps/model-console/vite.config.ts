import path from 'path'
import { loadEnv, type ConfigEnv, type Plugin, type UserConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import fs from 'fs/promises'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import tsconfigPaths from 'vite-tsconfig-paths'

const copyVditorAssets = (): Plugin => ({
  name: 'copy-vditor-assets',
  apply: 'build',
  async buildStart() {
    const root = process.cwd()
    const src = path.resolve(root, 'node_modules/vditor/dist')
    const dest = path.resolve(root, 'public/vditor/dist')
    try {
      await fs.mkdir(path.dirname(dest), { recursive: true })
      await fs.cp(src, dest, { recursive: true, force: true })
    } catch (error) {
      this.warn(`copy-vditor-assets failed: ${(error as Error).message}`)
    }
  },
})

// https://vite.dev/config/
export default ({ mode }: ConfigEnv): UserConfig => {
  const env = loadEnv(mode, process.cwd())
  const target = env.VITE_PROXY_TARGET
  const fileTarget = env.VITE_FILE_PROXY_TARGET
  const app_env = { BASE_URL: env.VITE_APP_API_BASE_URL }
  const apiRoutes = ['/atai-agent/system', '/atai-agent-training','/atai-agent-serve']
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
  // 代理文件地址（如知识库文件预览）
  if (fileTarget) {
    proxyTargets['/atai'] = {
      target: fileTarget,
      changeOrigin: true,
      withCredentials: true,
      secure: false,
    }
  }
  return {
    resolve: {
      dedupe: ['react', 'react-dom', 'react/jsx-runtime'],
    },
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
      copyVditorAssets(),
      createSvgIconsPlugin({
        iconDirs: [path.resolve(process.cwd(), 'src/assets/svgs')],
        symbolId: 'icon-[dir]-[name]',
      }),
      tsconfigPaths(),
    ],
    server: {
      host: '0.0.0.0',
      port: 3004,
      proxy: {
        ...proxyTargets,
      },
    },
    define: {
      'process.env': loadEnv(mode, process.cwd()),
      __APP_ENV__: JSON.stringify(app_env),
    },
  }
}
