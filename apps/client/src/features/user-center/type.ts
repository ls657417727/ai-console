export type TrendRange = '7d' | '30d'

export type UserCenterCardTone =
  | 'rose'
  | 'blue'
  | 'green'
  | 'sky'
  | 'mint'
  | 'amber'
  | 'beige'

export type UserCenterFavoriteTab = 'agent' | 'chat'
export type UserCenterUsageDialogEntry = 'common' | 'records'

export interface UserCenterProfileViewModel {
  displayName: string
  position: string
  sourceUserId: string
  joinDate: string
  avatarUrl: string
  avatarFallback: string
}

export interface UserCenterStatCard {
  id: string
  titleKey: string
  key: string
  unitKey?: string
  icon: string
  tone: UserCenterCardTone
}

export interface TrendPoint {
  date: string
  label: string
  value: number
}

export interface TrendPanelData {
  id: string
  titleKey: string
  valueLabelKey: string
  key: string
  total: string
}

export interface UsageMetricCard {
  id: string
  titleKey: string
  key: string
  icon: string
  tone: UserCenterCardTone
}

export interface PasswordDialogFormValues {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

export interface ChangePasswordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit?: () => void
}

export interface UserCenterFavoriteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export interface UserCenterUsageDialogProps {
  open: boolean
  entry: UserCenterUsageDialogEntry
  onOpenChange: (open: boolean) => void
}

export interface UserCenterFavoriteTabOption {
  key: UserCenterFavoriteTab
  labelKey: string
  placeholderKey: string
}

export interface UserCenterFavoriteAgentItem {
  id: number
  name: string
  logo: string
  description: string
  flowType: number
  collectTime: string
  visitCount: number
  creator: string
}

export interface UserCenterFavoriteChatItem {
  id: number
  chatId: string
  content: string
  collectTime: string
}

export interface UserCenterFavoriteChatGroup {
  dateKey: string
  year: string
  month: string
  day: string
  items: UserCenterFavoriteChatItem[]
}
