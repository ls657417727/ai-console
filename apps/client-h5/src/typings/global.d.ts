import type { DialogService } from '@/components/ui/dialog'

export { }

declare global {
  declare const __APP_ENV__: {
    BASE_URL: string
  }
  declare const $dialog: DialogService

  interface Window {
    BASE_URL?: string
    $dialog: DialogService
    VConsole: any

    serverConfig: {
      BASE_URL?: string
      ATAI_DOMAIN?: string
      CLIENT_DOMAIN?: string
      CLIENT_H5_DOMAIN?: string
      CAS_PATH: string
    }
  }
}
