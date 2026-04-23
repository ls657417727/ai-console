import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import ChatChartCard from './chat-chart-card'
import type { ChatChartPayload } from './types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key.split('.').pop() || key,
  }),
}))

vi.mock('@/components/ui/button', () => ({
  Button: ({ children }: { children?: React.ReactNode }) => (
    <button>{children}</button>
  ),
}))

vi.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectContent: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectItem: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectTrigger: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  SelectValue: () => <span />,
}))

vi.mock('@/components/ui/tabs', () => ({
  Tabs: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  TabsContent: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TabsList: ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  ),
  TabsTrigger: ({ children }: { children?: React.ReactNode }) => (
    <button>{children}</button>
  ),
}))

vi.mock('@/lib/utils', () => ({
  cn: (...classes: Array<string | false | null | undefined>) =>
    classes.filter(Boolean).join(' '),
}))

vi.mock('lucide-react', () => ({
  DownloadIcon: () => <span>download-icon</span>,
}))

vi.mock('recharts', () => {
  const Mock = ({ children }: { children?: React.ReactNode }) => (
    <div>{children}</div>
  )
  return {
    Bar: Mock,
    BarChart: Mock,
    CartesianGrid: Mock,
    Cell: Mock,
    Legend: Mock,
    Line: Mock,
    LineChart: Mock,
    Pie: Mock,
    PieChart: Mock,
    ResponsiveContainer: Mock,
    Tooltip: Mock,
    XAxis: Mock,
    YAxis: Mock,
  }
})

vi.mock('@/components/markdown/code-block', () => ({
  CodeBlock: ({ value }: { value: string }) => <pre>{value}</pre>,
}))

vi.mock('@/components/markdown/table-block', () => ({
  default: ({ children }: { children?: React.ReactNode }) => (
    <table>{children}</table>
  ),
}))

describe('ChatChartCard', () => {
  it('能按 dashboard 结构渲染 widget 区域和 SQL/Data 详情', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      title: '学校招生人数趋势分析',
      summary: '已按近 5 年、全校范围生成分析结果',
      widgets: [
        {
          id: 'main_chart',
          widget_type: 'chart',
          title: '招生人数趋势',
          description: '按年份统计招生人数',
          span: 8,
          chart: {
            render_type: 'echarts',
            chart_type: 'line',
            options: {},
          },
        },
        {
          id: 'summary_metric',
          widget_type: 'metric',
          title: '总招生人数',
          span: 4,
          value: 3930,
        },
        {
          id: 'analysis_text',
          widget_type: 'text',
          title: '分析结论',
          text: '总体呈上升趋势。',
        },
        {
          id: 'detail_table',
          widget_type: 'table',
          title: '明细数据',
          table: {
            columns: [
              { key: 'year', title: '年份' },
              { key: 'count', title: '招生人数' },
            ],
            rows: [
              { year: '2021', count: 1200 },
              { year: '2022', count: 1320 },
            ],
          },
        },
      ],
      tabs: {
        sql: {
          text: 'SELECT year, count(*) AS count FROM enrollments GROUP BY year',
        },
        data: {
          columns: [
            { key: 'year', title: '年份' },
            { key: 'count', title: '招生人数' },
          ],
          rows: [
            { year: '2021', count: 1200 },
            { year: '2022', count: 1320 },
          ],
        },
      },
    }

    const html = renderToStaticMarkup(<ChatChartCard chart={payload} />)

    expect(html).toContain('总招生人数')
    expect(html).toContain('3930')
    expect(html).toContain('分析结论')
    expect(html).toContain('总体呈上升趋势。')
    expect(html).toContain('年份')
    expect(html).toContain('招生人数')
    expect(html).toContain('SELECT')
    expect(html).toContain('sql')
    expect(html).toContain('data')
  })
})
