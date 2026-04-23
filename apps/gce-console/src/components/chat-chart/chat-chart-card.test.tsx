import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import ChatChartCard from './chat-chart-card'
import type { ChatChartPayload } from './types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key.split('.').pop() || key,
  }),
}))

vi.mock('@gce/ui', () => ({
  Button: ({ children }: { children?: React.ReactNode }) => (
    <button>{children}</button>
  ),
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

vi.mock('@/components/table', () => ({
  default: ({
    data,
    columns,
  }: {
    data: Array<Record<string, unknown>>
    columns: Array<{ key: string; title: string }>
  }) => (
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column.key}>{column.title}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, index) => (
          <tr key={index}>
            {columns.map((column) => (
              <td key={column.key}>{String(row[column.key] ?? '')}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  ),
}))

describe('ChatChartCard', () => {
  it('当 dashboard 存在 sql tab 时优先展示 tabs，不展示 widgets 区域', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      active_tab: 'chart',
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
      },
    }

    const html = renderToStaticMarkup(<ChatChartCard chart={payload} />)

    expect(html).toContain('SELECT year, count(*) AS count')
    expect(html).toContain('sql')
    expect(html).not.toContain('总招生人数')
    expect(html).not.toContain('分析结论')
    expect(html).not.toContain('明细数据')
  })

  it('当 dashboard 存在 sql tab 时仍保留下载入口', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      widgets: [
        {
          id: 'detail_table',
          widget_type: 'table',
          title: '明细数据',
          table: {
            columns: [{ key: 'id', title: 'id' }],
            rows: [{ id: '1' }],
          },
        },
      ],
      tabs: {
        sql: {
          text: 'SELECT * FROM demo_table LIMIT 10',
        },
      },
      downloads: [
        {
          key: 'csv',
          label: '下载 CSV',
          url: 'https://example.com/demo.csv',
        },
      ],
    }

    const html = renderToStaticMarkup(<ChatChartCard chart={payload} />)

    expect(html).toContain('下载 CSV')
    expect(html).toContain('SELECT *')
    expect(html).toContain('FROM demo_table')
    expect(html).toContain('LIMIT 10')
    expect(html).not.toContain('明细数据')
  })

  it('当 dashboard 不存在 tabs 内容时仍展示 widgets 区域', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      widgets: [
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
    }

    const html = renderToStaticMarkup(<ChatChartCard chart={payload} />)

    expect(html).toContain('总招生人数')
    expect(html).toContain('3930')
    expect(html).toContain('分析结论')
    expect(html).toContain('总体呈上升趋势。')
    expect(html).toContain('明细数据')
    expect(html).toContain('年份')
    expect(html).toContain('招生人数')
  })
})
