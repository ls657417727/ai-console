import { useEffect, useMemo, useRef, useState, type SetStateAction } from "react"
import { useTranslation } from "react-i18next"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { Users, UserPlus, MessageSquare, BarChart3, Zap, Coins } from "lucide-react"
import { Card, Spinner } from "@gce/ui"
import { useQuery } from "@tanstack/react-query"
import dayjs from "dayjs"
import type { AxiosRequestConfig } from "axios"
import {
  agentAnalysisSummaryGet,
  agentAnalysisTrendsGet,
  AgentAnalysisTrendsGetMetricType,
  type AgentAnalysisSummary,
} from "@/servers"
import { useAuth } from "@/context/auth-provider"
import { useTheme } from "@/context/theme-provider"
import SearchForm, { type TableFormSearchConfig } from "@/components/table/table-form-search"
import { useDict } from "@/hooks/use-dict"

export type AnalysisStatisticsProps = {
  flowId: number
  flowType: number
}

type AgentAnalysisMetricType =
  (typeof AgentAnalysisTrendsGetMetricType)[keyof typeof AgentAnalysisTrendsGetMetricType]

// 统计卡片组件
interface StatCardProps {
  title: string
  value: string | number
  change: number
  icon: React.ReactNode
}

function StatCard({ title, value, change, icon }: StatCardProps) {
  const isPositive = change >= 0
  return (
    <Card className="flex cursor-pointer items-center justify-between border-border/60 bg-background-main-content p-4 shadow-none transition-shadow hover:shadow-md">
      <div>
        <p className="text-muted-foreground text-sm">{title}</p>
        <p className="text-2xl font-semibold">{value}</p>
        <p className={`text-xs ${isPositive ? "text-green-500" : "text-red-500"}`}>
          {isPositive ? "↑" : "↓"} {Math.abs(change).toFixed(1)}%
        </p>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-layout text-muted-foreground/70">
        {icon}
      </div>
    </Card>
  )
}

// 图表卡片组件
interface ChartCardProps {
  title: string
  loading?: boolean
  children: React.ReactNode
}

function ChartCard({ title, loading, children }: ChartCardProps) {
  return (
    <Card className="cursor-pointer border-border/60 bg-background-main-content p-4 shadow-none transition-shadow hover:shadow-md">
      <h3 className="mb-4 text-base font-medium">{title}</h3>
      <div className="h-[240px]">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Spinner />
          </div>
        ) : (
          children
        )}
      </div>
    </Card>
  )
}

// 面积图组件
interface AreaChartProps {
  data: Array<{ date: string; value: number }>
  color: string
  gradientId: string
  isDark: boolean
}

function useContainerSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (typeof ResizeObserver === "undefined") {
      const rect = el.getBoundingClientRect()
      setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) })
      return
    }

    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      const width = Math.floor(rect.width)
      const height = Math.floor(rect.height)
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }))
    })

    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return { ref, size }
}

function SimpleAreaChart({ data, color, gradientId, isDark }: AreaChartProps) {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-text-hint">
        暂无数据
      </div>
    )
  }

  const tickColor = isDark ? "#cbd5e1" : "#64748b"
  const { ref, size } = useContainerSize()

  return (
    <div ref={ref} className="h-full w-full">
      {size.width > 0 && size.height > 0 ? (
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={color} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDark ? "#334155" : "#e2e8f0"} />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: tickColor }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: tickColor }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#1b1b1b" : "#ffffff",
                border: `1px solid ${isDark ? "#3a3a3a" : "#e2e8f0"}`,
                borderRadius: "4px",
                fontSize: "12px",
                color: isDark ? "#e5e7eb" : "#334155",
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2}
              fill={`url(#${gradientId})`}
            />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-text-hint">
          加载中...
        </div>
      )}
    </div>
  )
}

// 格式化数字
function formatNumber(num: number): string {
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + "万"
  }
  return num.toLocaleString()
}

// 获取日期范围
function getDateRange(range: string): { startDate: string; endDate: string } {
  const endDate = dayjs().format("YYYY-MM-DD")
  let startDate: string

  switch (range) {
    case "30d":
      startDate = dayjs().subtract(29, "day").format("YYYY-MM-DD")
      break
    case "90d":
      startDate = dayjs().subtract(89, "day").format("YYYY-MM-DD")
      break
    case "7d":
    default:
      startDate = dayjs().subtract(6, "day").format("YYYY-MM-DD")
  }

  return { startDate, endDate }
}

// 指标类型配置
const METRIC_CONFIG: Array<{
  key: keyof AgentAnalysisSummary
  metricType: AgentAnalysisMetricType
  titleKey: string
  color: string
  gradientId: string
}> = [
    {
      key: "userCount",
      metricType: AgentAnalysisTrendsGetMetricType.user_count,
      titleKey: "userGrowthTrend",
      color: "#3b82f6",
      gradientId: "trendGradient",
    },
    {
      key: "conversationCount",
      metricType: AgentAnalysisTrendsGetMetricType.conversation_count,
      titleKey: "sessionDistribution",
      color: "#f59e0b",
      gradientId: "sessionGradient",
    },
    {
      key: "averageConversationCount",
      metricType: AgentAnalysisTrendsGetMetricType.avg_conversation_count,
      titleKey: "avgSessionDistribution",
      color: "#10b981",
      gradientId: "avgSessionGradient",
    },
    {
      key: "tokenConsumption",
      metricType: AgentAnalysisTrendsGetMetricType.token_consumption,
      titleKey: "tokenUsageTrend",
      color: "#f59e0b",
      gradientId: "tokenUsageGradient",
    },
    {
      key: "tokenOutputRate",
      metricType: AgentAnalysisTrendsGetMetricType.token_output_rate,
      titleKey: "tokenOutputSpeedTrend",
      color: "#10b981",
      gradientId: "tokenSpeedGradient",
    },
  ]

const QUERY_PARAMS_OPTIONS: AxiosRequestConfig = {
  paramsSerializer: {
    indexes: null,
  },
}

export default function AnalysisStatistics({
  flowId,
  flowType,
}: AnalysisStatisticsProps) {
  const { t } = useTranslation("flow")
  const { activeSpace } = useAuth()
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === "dark"

  const { data: useChannelDict } = useDict("use_channel")
  const useChannelOptions = useMemo(
    () =>
      useChannelDict.map((item) => ({
        label: item.label,
        value: item.value,
      })),
    [useChannelDict]
  )

  type SearchParams = {
    timeRange: string
    use_channel?: Array<string | number>
  }

  const [searchParams, setSearchParams] = useState<SearchParams>({
    timeRange: "7d",
  })
  const [searchVersion, setSearchVersion] = useState(0)

  const handleSearchParamsChange = (
    nextState: SetStateAction<Record<string, any>>,
  ) => {
    setSearchParams((prev) => {
      const nextValues =
        typeof nextState === "function" ? nextState(prev) : nextState

      const useChannelValue = nextValues?.use_channel
      const useChannel = Array.isArray(useChannelValue)
        ? [...useChannelValue]
        : undefined

      return {
        ...prev,
        ...nextValues,
        use_channel: useChannel,
      }
    })
    setSearchVersion((prev) => prev + 1)
  }

  const searchOptions: TableFormSearchConfig<SearchParams> = useMemo(
    () => ({
      searchFields: [
        {
          key: "timeRange",
          type: "select",
          allowClear: false,
          options: [
            { label: t("last7Days"), value: "7d" },
            { label: t("last30Days"), value: "30d" },
            { label: t("last90Days"), value: "90d" },
          ],
          defaultValue: "7d",
        },
        {
          key: "use_channel",
          type: "multiSelect",
          options: useChannelOptions,
          placeholder: t("allChannels"),
        },
      ],
    }),
    [t, useChannelOptions]
  )

  const { startDate, endDate } = useMemo(
    () => getDateRange(searchParams.timeRange),
    [searchParams.timeRange]
  )
  const useChannels = (searchParams.use_channel ?? [])
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v))

  // 获取摘要数据
  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: [
      "agentAnalysisSummary",
      flowId,
      flowType,
      startDate,
      endDate,
      useChannels,
      searchVersion,
    ],
    queryFn: async () => {
      const { data, error } = await agentAnalysisSummaryGet({
        flow_id: flowId,
        flow_type: flowType,
        start_date: startDate,
        end_date: endDate,
        use_channels: useChannels,
      }, QUERY_PARAMS_OPTIONS)
      if (error) throw error
      return data as AgentAnalysisSummary
    },
    enabled: !!activeSpace?.id && !!flowId,
  })

  // 获取各指标趋势数据
  const trendQueries = METRIC_CONFIG.map((config) =>
    useQuery({
      queryKey: [
        "agentAnalysisTrends",
        flowId,
        flowType,
        startDate,
        endDate,
        useChannels,
        config.metricType,
        searchVersion,
      ],
      queryFn: async () => {
        const { data, error } = await agentAnalysisTrendsGet({
          flow_id: flowId,
          flow_type: flowType,
          start_date: startDate,
          end_date: endDate,
          use_channels: useChannels,
          metric_type: config.metricType,
        }, QUERY_PARAMS_OPTIONS)
        if (error) throw error
        return data || []
      },
      enabled: !!activeSpace?.id && !!flowId,
    })
  )

  // 摘要数据
  const summary = summaryData

  // 统计卡片数据
  const statCards = useMemo(() => {
    if (!summary) return null
    return [
      {
        title: t("totalUsers"),
        value: formatNumber(summary.userCount?.value ?? 0),
        change: summary.userCount?.change ?? 0,
        icon: <Users size={20} />,
      },
      {
        title: t("newUsers"),
        value: formatNumber(summary.newUserCount?.value ?? 0),
        change: summary.newUserCount?.change ?? 0,
        icon: <UserPlus size={20} />,
      },
      {
        title: t("sessionCount"),
        value: formatNumber(summary.conversationCount?.value ?? 0),
        change: summary.conversationCount?.change ?? 0,
        icon: <MessageSquare size={20} />,
      },
      {
        title: t("avgSessionCount"),
        value: formatNumber(summary.averageConversationCount?.value ?? 0),
        change: summary.averageConversationCount?.change ?? 0,
        icon: <BarChart3 size={20} />,
      },
      {
        title: t("tokenOutputSpeed"),
        value: `${summary.tokenOutputRate?.value ?? 0}`,
        change: summary.tokenOutputRate?.change ?? 0,
        icon: <Zap size={20} />,
      },
      {
        title: t("tokenConsumption"),
        value: formatNumber(summary.tokenConsumption?.value ?? 0),
        change: summary.tokenConsumption?.change ?? 0,
        icon: <Coins size={20} />,
      },
    ]
  }, [summary, t])

  return (
    <div className="h-full w-full overflow-auto bg-background-main p-6">
      <SearchForm
        className="mb-6"
        options={searchOptions}
        showActions={false}
        expand={false}
        onChange={handleSearchParamsChange}
      />

      {/* 统计卡片 */}
      <div className="mb-6 grid grid-cols-6 gap-4">
        {summaryLoading ? (
          <div className="col-span-6 flex h-24 items-center justify-center">
            <Spinner />
          </div>
        ) : statCards ? (
          statCards.map((card, index) => (
            <StatCard
              key={index}
              title={card.title}
              value={card.value}
              change={card.change}
              icon={card.icon}
            />
          ))
        ) : null}
      </div>

      {/* 图表区域 - 第一行 */}
      <div className="mb-4 grid grid-cols-2 gap-4">
        <ChartCard
          title={t("userGrowthTrend")}
          loading={trendQueries[0].isLoading}
        >
          <SimpleAreaChart
            data={trendQueries[0].data || []}
            color="#3b82f6"
            gradientId="trendGradient"
            isDark={isDark}
          />
        </ChartCard>
        <ChartCard
          title={t("activeUserAnalysis")}
          loading={summaryLoading}
        >
          {/* 活跃用户分析使用用户数趋势 */}
          <SimpleAreaChart
            data={trendQueries[0].data || []}
            color="#f97316"
            gradientId="activeGradient"
            isDark={isDark}
          />
        </ChartCard>
      </div>

      {/* 图表区域 - 第二行 */}
      <div className="mb-4 grid grid-cols-2 gap-4">
        <ChartCard
          title={t("sessionDistribution")}
          loading={trendQueries[1].isLoading}
        >
          <SimpleAreaChart
            data={trendQueries[1].data || []}
            color="#f59e0b"
            gradientId="sessionGradient"
            isDark={isDark}
          />
        </ChartCard>
        <ChartCard
          title={t("avgSessionDistribution")}
          loading={trendQueries[2].isLoading}
        >
          <SimpleAreaChart
            data={trendQueries[2].data || []}
            color="#10b981"
            gradientId="avgSessionGradient"
            isDark={isDark}
          />
        </ChartCard>
      </div>

      {/* 图表区域 - 第三行 */}
      <div className="grid grid-cols-2 gap-4">
        <ChartCard
          title={t("tokenUsageTrend")}
          loading={trendQueries[3].isLoading}
        >
          <SimpleAreaChart
            data={trendQueries[3].data || []}
            color="#f59e0b"
            gradientId="tokenUsageGradient"
            isDark={isDark}
          />
        </ChartCard>
        <ChartCard
          title={t("tokenOutputSpeedTrend")}
          loading={trendQueries[4].isLoading}
        >
          <SimpleAreaChart
            data={trendQueries[4].data || []}
            color="#10b981"
            gradientId="tokenSpeedGradient"
            isDark={isDark}
          />
        </ChartCard>
      </div>
    </div>
  )
}
