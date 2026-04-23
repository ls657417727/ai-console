
import i18next from "i18next"
import { useTranslation } from "react-i18next"

export const useDataOptions = () => {
  const { t } = useTranslation()
  const systemTypes = [
    { label: t('page.system.systemConfig.systemCong'), value: 'SYSTEM' },
    { label: t('common.custom'), value: 'CUSTOM' }
  ]

  return {
    systemTypes
  }
}
