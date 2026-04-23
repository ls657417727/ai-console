import mouth from '@/assets/imgs/user/mouth.png'
import note from '@/assets/imgs/user/note.png'
import star from '@/assets/imgs/user/star.png'
import total from '@/assets/imgs/user/total.png'
import totalUse from '@/assets/imgs/user/totalUse.png'
import useMouth from '@/assets/imgs/user/useMouth.png'
import write from '@/assets/imgs/user/write.png'
import type {
  PasswordDialogFormValues,
  TrendPanelData,
  UsageMetricCard,
  UserCenterCardTone,
  UserCenterFavoriteTab,
  UserCenterFavoriteTabOption,
  UserCenterStatCard,
  UserCenterUsageDialogEntry,
} from './type'

export const CARD_TONE_STYLES: Record<
  UserCenterCardTone,
  { container: string; iconContainer: string; icon: string }
> = {
  rose: {
    container: 'bg-[#FDF0F3]',
    iconContainer: 'bg-[#FFE0EA]',
    icon: 'text-[#F1679F]',
  },
  blue: {
    container: 'bg-[#EEF4FF]',
    iconContainer: 'bg-[#D7E6FF]',
    icon: 'text-[#316DF2]',
  },
  green: {
    container: 'bg-[#ECF8EE]',
    iconContainer: 'bg-[#D4F1D9]',
    icon: 'text-[#26BF4C]',
  },
  sky: {
    container: 'bg-[#EFF6FF]',
    iconContainer: 'bg-[#DFEBFF]',
    icon: 'text-[#3B82F6]',
  },
  mint: {
    container: 'bg-[#F0FAF3]',
    iconContainer: 'bg-[#DDF4E4]',
    icon: 'text-[#22C55E]',
  },
  amber: {
    container: 'bg-[#FFF8EB]',
    iconContainer: 'bg-[#FFEBC8]',
    icon: 'text-[#FA8F25]',
  },
  beige: {
    container: 'bg-[#FFF8EE]',
    iconContainer: 'bg-[#FFEED5]',
    icon: 'text-[#E67E22]',
  },
}

export const DEFAULT_PASSWORD_FORM: PasswordDialogFormValues = {
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
}

export const StatCards: UserCenterStatCard[] = [
  {
    id: 'favorite',
    titleKey: 'page.userCenter.myFavoriteCount',
    key: 'collections',
    icon: star,
    tone: 'rose',
  },
  {
    id: 'common',
    titleKey: 'page.userCenter.myCommonCount',
    key: 'frequentUsed',
    icon: write,
    tone: 'blue',
  },
  {
    id: 'records',
    titleKey: 'page.userCenter.myUsageCount',
    key: 'usageRecords',
    icon: note,
    tone: 'green',
  },
]

export const RangeOptions = [
  { value: '7d' as const, label: 'page.userCenter.range7d' },
  {
    value: '30d' as const,
    label: 'page.userCenter.range30d',
  },
]

export const TrendPanels: TrendPanelData[] = [
  {
    id: 'assessment',
    titleKey: 'page.userCenter.chartAssessmentTrend',
    valueLabelKey: 'page.userCenter.chartTooltipPeopleCount',
    key: 'sessionStats',
    total: 'totalVisits',
  },
  {
    id: 'usage',
    titleKey: 'page.userCenter.chartUsageTrend',
    valueLabelKey: 'page.userCenter.usageTotalToken',
    key: 'tokenStats',
    total: 'totalTokens',
  },
]

export const UsageMetricCards: UsageMetricCard[] = [
  {
    id: 'total-visits',
    titleKey: 'page.userCenter.usageTotalVisits',
    key: 'totalVisits',
    icon: total,
    tone: 'sky',
  },
  {
    id: 'monthly-visits',
    titleKey: 'page.userCenter.usageMonthlyVisits',
    key: 'monthlyUsage',
    icon: mouth,
    tone: 'mint',
  },
  {
    id: 'total-token',
    titleKey: 'page.userCenter.usageTotalToken',
    key: 'totalTokens',
    icon: totalUse,
    tone: 'amber',
  },
  {
    id: 'monthly-token',
    titleKey: 'page.userCenter.usageMonthlyToken',
    key: 'monthlyTokens',
    icon: useMouth,
    tone: 'beige',
  },
]

export const USER_CENTER_FAVORITE_TAB_OPTIONS: UserCenterFavoriteTabOption[] = [
  {
    key: 'agent',
    labelKey: 'page.userCenter.favoriteTabAgent',
    placeholderKey: 'page.userCenter.favoriteSearchAgentPlaceholder',
  },
  {
    key: 'chat',
    labelKey: 'page.userCenter.favoriteTabChat',
    placeholderKey: 'page.userCenter.favoriteSearchChatPlaceholder',
  },
]

export const USER_CENTER_FAVORITE_EMPTY_TEXT: Record<
  UserCenterFavoriteTab,
  string
> = {
  agent: 'page.userCenter.favoriteAgentEmpty',
  chat: 'page.userCenter.favoriteChatEmpty',
}

export const USER_CENTER_USAGE_DIALOG_TITLE: Record<
  UserCenterUsageDialogEntry,
  string
> = {
  common: 'page.userCenter.myCommonCount',
  records: 'page.userCenter.myUsageCount',
}

export const USER_CENTER_USAGE_SECTION_TITLE = {
  common: 'page.userCenter.myCommonCount',
  records: 'page.userCenter.usedAgentsTitle',
} as const

export const USER_CENTER_USAGE_EMPTY_TEXT = {
  common: 'page.userCenter.commonAgentEmpty',
  records: 'page.userCenter.usageRecordsEmpty',
} as const

export const USER_CENTER_USAGE_SEARCH_PLACEHOLDER =
  'page.userCenter.usageSearchPlaceholder'
export const USER_CENTER_USAGE_SEARCH_BUTTON_LABEL =
  'page.userCenter.searchButton'
export const USER_CENTER_USAGE_TIME_LABEL = 'page.userCenter.usageTime'
