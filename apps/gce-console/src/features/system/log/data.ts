
import { useTranslation } from "react-i18next"

/**为了国际化响应封装hooks */
export const useDataOptions = () => {
  const { t } = useTranslation()

  const systemUserTypes = [
    { label: t('page.system.log.userTypes.admin'), value: '0' },
    { label: t('page.system.log.operateTypes.casUser'), value: '1' },
    { label: t('page.system.log.userTypes.customUser'), value: '2' },
  ]

  const loginResults = [
    { label: t('page.system.log.loginResults.loginSuccess'), value: '0' },
    { label: t('page.system.log.loginResults.usernameOrPwdError'), value: '1' },
    { label: t('page.system.log.loginResults.disabled'), value: '2' },
    { label: t('page.system.log.loginResults.expire'), value: '3' },
    { label: t('page.system.log.loginResults.imgCodeNoExit'), value: '4' },
    { label: t('page.system.log.loginResults.imgCodeError'), value: '5' },
  ]

  const operateTypes = [
    { label: t('page.system.log.operateTypes.query'), value: '1' },
    { label: t('common.add'), value: '2' },
    { label: t('page.system.log.operateTypes.modify'), value: '3' },
    { label: t('common.delete'), value: '4' },
    { label: t('common.export'), value: '5' },
    { label: t('common.import'), value: '6' },
    { label: t('common.enable'), value: '7' },
    { label: t('common.disable'), value: '8' },
    { label: t('page.system.log.operateTypes.other'), value: '0' },
  ]


  const userTypes = [
    { label: t('page.system.log.userTypes.admin'), value: '0' },
    { label: t('page.system.log.userTypes.user'), value: '1' },
    { label: t('page.system.log.userTypes.backEndAdmin'), value: '2' },
  ]

  return {
    userTypes,
    systemUserTypes,
    operateTypes,
    loginResults
  }
}
