export {}

declare global {
  interface Window {
    DocsAPI?: any;
    editor?: any;
    serverConfig: {
      /**生产环境访问的baseURL */
      BASE_URL: string
      ATAI_DOMAIN:string
      CLIENT_DOMAIN:string
      CAS_PATH:string
    }
    SearchSkillsPage?: unknown
    errorAlerts: (errorList: string[]) => void
    _flow?: unknown
    libname?: string | [string, string]
    LibPage?: { page: number; type?: string }
    /**定义环境变量TS */
  }
  /**开发环境访问的baseURL*/
  declare const __APP_ENV__: {
    BASE_URL: string
  }
}

declare module '*.png' {
  const content: string
  export default content
}
declare module '*.svg' {
  const content: string
  export default content
}
declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    keepAlive?: boolean
  }
}
