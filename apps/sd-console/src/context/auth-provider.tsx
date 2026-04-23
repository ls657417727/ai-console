import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  getInfoApiV1UserInfoGet,
  getPageTbMenuApiV1MenuGetPageTbMenuGet,
} from '@/servers'
import { arrayToTree } from '@/lib/utils'

export type AuthProviderState = {
  userInfo: any
  menus: any
  buttonPermissions: any
  isAuthenticated: () => boolean
  isMenusFetched: boolean
  isUserInfoFetched: boolean
}

const initialState: AuthProviderState = {
  userInfo: {},
  menus: [],
  buttonPermissions: {},
  isAuthenticated: () => false,
  isUserInfoFetched: false,
  isMenusFetched: false,
}

const AuthContext = createContext<AuthProviderState>(initialState)

export function AuthProvider({ children }: Common.ReactNode) {
  const [userInfo, _setUserInfo] = useState<any>({})
  const [menus, _setMenus] = useState<any>([])
  const [buttonPermissions, _setButtonPermissions] = useState<{
    [key: string]: any
  }>({})

  const {
    data: userData,
    isSuccess,
    isFetched: isUserInfoFetched,
  } = useQuery({
    queryKey: ['userInfo'],
    enabled: true,
    queryFn: () => getInfoApiV1UserInfoGet(),
  })

  useEffect(() => {
    if (isSuccess && userData?.data) {
      const userInfo = {
        sourceUserId: userData.data.source_user_id,
        userId: userData.data.user_id,
        username: userData.data.user_name,
        role: userData.data.role,
        exp: Date.now() + 6 * 60 * 60 * 1000,
      }
      _setUserInfo(userInfo)
    }
  }, [isSuccess, userData])

  const { data: menusData, isFetched: isMenusFetched } = useQuery({
    queryKey: ['userMenus'],
    queryFn: () =>
      getPageTbMenuApiV1MenuGetPageTbMenuGet({
        status: 1,
        page_size: 9999,
      }),
  })
  useEffect(() => {
    const menuList = menusData?.data?.data
    if (!menuList || menuList.length <= 0) {
      _setMenus([])
      _setButtonPermissions({})
      return
    }
    const { rootNodes, itemMap } = arrayToTree(menuList || [], {
      idKey: 'menu_id',
      parentIdKey: 'parent_id',
      childrenKey: 'children',
      rootParentValue: 0,
      filter: (item) => item?.type !== 3,
    })
    let buttonPermissions: { [key: string]: any } = {}
    for (let index = 0; index < menuList.length; index++) {
      const menu = menuList[index]
      if (menu.type === 2) {
        !buttonPermissions[menu.link_url] &&
          (buttonPermissions[menu.link_url] = [])
      }
      if (menu.type === 3) {
        const parentMenu = itemMap.get(menu.parent_id)
        buttonPermissions[parentMenu.link_url]
          ? buttonPermissions[parentMenu.link_url].push(menu.code)
          : (buttonPermissions[parentMenu.link_url] = [menu.code])
      }
    }
    _setMenus(rootNodes)
    _setButtonPermissions(buttonPermissions)
  }, [menusData])

  const isAuthenticated = useCallback(() => {
    return !!userInfo?.userId
  }, [userInfo])

  const memoedValue = useMemo(
    () => ({
      userInfo,
      menus,
      isAuthenticated,
      buttonPermissions,
      isMenusFetched,
      isUserInfoFetched,
    }),

    [
      userInfo,
      menus,
      isAuthenticated,
      buttonPermissions,
      isMenusFetched,
      isUserInfoFetched,
    ]
  )

  return (
    <AuthContext.Provider value={memoedValue}>{children}</AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext)

  if (!context) throw new Error('useAuth must be used within a AuthProvider')

  return context
}
