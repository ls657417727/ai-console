import { describe, expect, it } from 'vitest'
import {
  buildChartOption,
  extractChartFromEvent,
  normalizeChatChart,
} from './chart-utils'
import type { ChatChartPayload } from './types'

const createVisualization = (): ChatChartPayload => ({
  type: 'query_result',
  active_tab: 'chart',
  summary: '最近两天销售额走势',
  tabs: {
    chart: {
      selector: {
        mode: 'auto',
        selected_chart_key: 'sales_trend',
        options: [
          { key: 'sales_trend', label: '折线图' },
          { key: 'sales_bar', label: '柱状图' },
        ],
      },
      charts: [
        {
          key: 'sales_trend',
          render_type: 'echarts',
          chart_type: 'line',
          options: {
            xAxis: { type: 'category', data: ['04-01', '04-02'] },
            series: [{ type: 'line', name: '销售额', data: [12, 18] }],
          },
        },
        {
          key: 'sales_bar',
          render_type: 'echarts',
          chart_type: 'bar',
          options: {
            xAxis: { type: 'category', data: ['04-01', '04-02'] },
            series: [{ type: 'bar', name: '销售额', data: [12, 18] }],
          },
        },
      ],
    },
    sql: {
      text: 'SELECT * FROM demo_table LIMIT 10',
      dialect: 'postgresql',
    },
    data: {
      columns: [
        { key: 'date', title: '日期' },
        { key: 'sales', title: '销售额' },
      ],
      rows: [
        { date: '04-01', sales: 12 },
        { date: '04-02', sales: 18 },
      ],
    },
  },
  downloads: [
    { key: 'csv', label: '下载 CSV', url: 'https://example.com/demo.csv' },
  ],
})

describe('extractChartFromEvent', () => {
  it('优先提取 websocket extra.visualization', () => {
    const visualization = createVisualization()
    expect(
      extractChartFromEvent({
        extra: {
          visualization,
        },
      })
    ).toEqual(visualization)
  })

  it('兼容 websocket 顶层 visualization', () => {
    const visualization = createVisualization()
    expect(extractChartFromEvent({ visualization })).toEqual(visualization)
  })

  it('当 websocket 同时存在顶层与 extra.visualization 时优先读取 extra.visualization', () => {
    const visualization = createVisualization()
    const fallbackVisualization = {
      ...createVisualization(),
      summary: 'legacy-top-level',
    }

    expect(
      extractChartFromEvent({
        visualization: fallbackVisualization,
        extra: {
          visualization,
        },
      })
    ).toEqual(visualization)
  })

  it('兼容 invoke output_schema.visualization', () => {
    const visualization = createVisualization()
    expect(
      extractChartFromEvent({
        output_schema: {
          visualization,
        },
      })
    ).toEqual(visualization)
  })

  it('当 invoke 同时存在 output_schema.visualization 与 output_schema.extra.visualization 时优先读取 output_schema.visualization', () => {
    const visualization = createVisualization()
    const fallbackVisualization = {
      ...createVisualization(),
      summary: 'fallback-extra',
    }

    expect(
      extractChartFromEvent({
        output_schema: {
          visualization,
          extra: {
            visualization: fallbackVisualization,
          },
        },
      })
    ).toEqual(visualization)
  })

  it('兼容 output_schema.extra.visualization', () => {
    const visualization = createVisualization()
    expect(
      extractChartFromEvent({
        output_schema: {
          extra: {
            visualization,
          },
        },
      })
    ).toEqual(visualization)
  })

  it('兼容 invoke SSE 外层 data 包裹', () => {
    const visualization = createVisualization()
    expect(
      extractChartFromEvent({
        data: {
          output_schema: {
            visualization,
          },
        },
      })
    ).toEqual(visualization)
  })

  it('不会读取 message.visualization', () => {
    expect(
      extractChartFromEvent({
        message: {
          visualization: createVisualization(),
        },
      })
    ).toBeNull()
  })
})

describe('normalizeChatChart', () => {
  it('能从 visualization 提取 selector、sql、data、downloads', () => {
    const result = normalizeChatChart(createVisualization())

    expect(result?.mode).toBe('query_result')
    expect(result?.summary).toBe('最近两天销售额走势')
    expect(result?.activeTab).toBe('chart')
    expect(result?.selectorMode).toBe('auto')
    expect(result?.selectedChartKey).toBe('sales_trend')
    expect(result?.chartItems).toHaveLength(2)
    expect(result?.sql).toBe('SELECT * FROM demo_table LIMIT 10')
    expect(result?.sqlDialect).toBe('postgresql')
    expect(result?.tableColumns).toEqual([
      { key: 'date', title: '日期' },
      { key: 'sales', title: '销售额' },
    ])
    expect(result?.tableRows).toHaveLength(2)
    expect(result?.downloads).toEqual([
      { key: 'csv', label: '下载 CSV', url: 'https://example.com/demo.csv' },
    ])
  })

  it('downloads 缺失时会兼容 tabs.downloads', () => {
    const payload = createVisualization()
    payload.downloads = null
    payload.tabs = {
      ...(payload.tabs || {}),
      downloads: [
        {
          key: 'excel',
          label: '下载 Excel',
          url: 'https://example.com/demo.xlsx',
        },
      ],
    }

    const result = normalizeChatChart(payload)
    expect(result?.downloads).toEqual([
      {
        key: 'excel',
        label: '下载 Excel',
        url: 'https://example.com/demo.xlsx',
      },
    ])
  })

  it('data tab 缺失时会回退到图表数据推导表格', () => {
    const payload: ChatChartPayload = {
      active_tab: 'chart',
      tabs: {
        chart: {
          charts: [
            {
              key: 'sales_trend',
              render_type: 'echarts',
              chart_type: 'line',
              options: {
                xAxis: {
                  type: 'category',
                  data: ['04-01', '04-02'],
                },
                series: [{ type: 'line', name: '销售额', data: [12, 18] }],
              },
            },
          ],
        },
      },
    }

    const result = normalizeChatChart(payload)
    expect(result?.tableColumns).toEqual([
      { key: 'category', title: 'category' },
      { key: '销售额', title: '销售额' },
    ])
    expect(result?.tableRows).toEqual([
      { category: '04-01', 销售额: 12 },
      { category: '04-02', 销售额: 18 },
    ])
  })

  it('兼容 dashboard widgets.chart，并在图表未内嵌数据时回退 tabs.data', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      title: '招生趋势仪表盘',
      summary: '按年份展示招生人数与汇总指标',
      layout: {
        columns: 12,
        gap: 20,
      },
      widgets: [
        {
          id: 'chart_daily_new_records',
          widget_type: 'chart',
          title: '新增记录趋势',
          description: '按天统计新增记录数',
          chart: {
            render_type: 'echarts',
            chart_type: 'line',
            options: {},
          },
        },
        {
          id: 'metric_row_count',
          widget_type: 'metric',
          title: '结果行数',
        },
      ],
      tabs: {
        sql: {
          text: 'SELECT DATE(create_time) AS day, COUNT(*) AS daily_new_records FROM demo GROUP BY DATE(create_time)',
        },
        data: {
          columns: [
            { key: 'day', title: '日期' },
            { key: 'daily_new_records', title: '新增记录数' },
          ],
          rows: [
            { day: '2026-03-06', daily_new_records: 9 },
            { day: '2026-03-24', daily_new_records: 1 },
          ],
        },
      },
    }

    const result = normalizeChatChart(payload)

    expect(result?.mode).toBe('dashboard')
    expect(result?.title).toBe('招生趋势仪表盘')
    expect(result?.summary).toBe('按年份展示招生人数与汇总指标')
    expect(result?.layoutColumns).toBe(12)
    expect(result?.layoutGap).toBe(20)
    expect(result?.chartItems).toHaveLength(1)
    expect(result?.selectedChartKey).toBe('chart_daily_new_records')
    expect(result?.chartItems[0].label).toBe('新增记录趋势')
    expect(result?.chartItems[0].chart?.categories).toEqual([
      '2026-03-06',
      '2026-03-24',
    ])
    expect(result?.chartItems[0].chart?.measures[0]).toEqual({
      key: 'daily_new_records',
      label: 'daily_new_records',
      values: [9, 1],
    })
    expect(result?.tableColumns).toEqual([
      { key: 'day', title: '日期' },
      { key: 'daily_new_records', title: '新增记录数' },
    ])
    expect(result?.tableRows).toHaveLength(2)
    expect(result?.sql).toContain('SELECT DATE(create_time)')
    expect(result?.dashboardWidgets).toHaveLength(2)
    expect(result?.dashboardWidgets[0]).toMatchObject({
      id: 'chart_daily_new_records',
      widgetType: 'chart',
      title: '新增记录趋势',
      span: 12,
    })
    expect(result?.dashboardWidgets[1]).toMatchObject({
      id: 'metric_row_count',
      widgetType: 'metric',
      title: '结果行数',
      value: '--',
    })
  })

  it('兼容 dashboard 的 table 与 text widget', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      widgets: [
        {
          id: 'analysis_text',
          widget_type: 'text',
          title: '分析结论',
          text: '总体趋势稳定上升。',
          span: 6,
        },
        {
          id: 'detail_table',
          widget_type: 'table',
          title: '明细表',
          span: 6,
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

    const result = normalizeChatChart(payload)

    expect(result?.dashboardWidgets).toHaveLength(2)
    expect(result?.dashboardWidgets[0]).toMatchObject({
      widgetType: 'text',
      text: '总体趋势稳定上升。',
      span: 6,
    })
    expect(result?.dashboardWidgets[1]).toMatchObject({
      widgetType: 'table',
      span: 6,
      columns: [
        { key: 'year', title: '年份' },
        { key: 'count', title: '招生人数' },
      ],
    })
  })

  it('dashboard 在 active_tab 不可展示且存在 sql 时回退到 sql', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      active_tab: 'chart',
      widgets: [
        {
          id: 'detail_table',
          widget_type: 'table',
          title: '明细表',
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
    }

    const result = normalizeChatChart(payload)

    expect(result?.mode).toBe('dashboard')
    expect(result?.activeTab).toBe('sql')
    expect(result?.sql).toBe('SELECT * FROM demo_table LIMIT 10')
  })

  it('dashboard 在 active_tab 不可展示且只有 data 时回退到 data', () => {
    const payload: ChatChartPayload = {
      type: 'dashboard',
      active_tab: 'chart',
      widgets: [
        {
          id: 'detail_table',
          widget_type: 'table',
          title: '明细表',
          table: {
            columns: [{ key: 'id', title: 'id' }],
            rows: [{ id: '1' }],
          },
        },
      ],
      tabs: {
        data: {
          columns: [{ key: 'id', title: 'id' }],
          rows: [{ id: '1' }],
        },
      },
    }

    const result = normalizeChatChart(payload)

    expect(result?.mode).toBe('dashboard')
    expect(result?.activeTab).toBe('data')
    expect(result?.tableRows).toEqual([{ id: '1' }])
  })

  it('兼容旧单图 payload', () => {
    const payload: ChatChartPayload = {
      render_type: 'echarts',
      chart_type: 'pie',
      options: {
        series: [
          {
            type: 'pie',
            data: [
              { name: 'A', value: 20 },
              { name: 'B', value: 30 },
            ],
          },
        ],
      },
    }

    const result = normalizeChatChart(payload)
    expect(result?.chartItems).toHaveLength(1)
    expect(result?.selectedChartKey).toBe('chart_1')
    expect(result?.chartItems[0].chart?.defaultView).toBe('pie')
  })
})

describe('buildChartOption', () => {
  const model = normalizeChatChart(createVisualization())!.chartItems[0].chart!

  it('能生成柱状图 option', () => {
    const option = buildChartOption(model, 'bar')
    expect((option.xAxis as { data: string[] }).data).toEqual([
      '04-01',
      '04-02',
    ])
    expect(
      (option.series as Array<{ type: string }>).every(
        (item) => item.type === 'bar'
      )
    ).toBe(true)
  })

  it('能生成折线图 option', () => {
    const option = buildChartOption(model, 'line')
    expect(
      (option.series as Array<{ type: string }>).every(
        (item) => item.type === 'line'
      )
    ).toBe(true)
  })

  it('多指标切换为饼图时会按指标聚合', () => {
    const multiMetricModel = normalizeChatChart({
      active_tab: 'chart',
      tabs: {
        chart: {
          charts: [
            {
              key: 'sales_mix',
              render_type: 'echarts',
              chart_type: 'bar',
              options: {},
              columns: ['日期', '销量', '利润'],
              rows: [
                { 日期: '04-01', 销量: 12, 利润: 3 },
                { 日期: '04-02', 销量: 18, 利润: 5 },
              ],
            },
          ],
        },
      },
    })!.chartItems[0].chart!

    const option = buildChartOption(multiMetricModel, 'pie')
    const data = (
      option.series as Array<{ data: Array<{ name: string; value: number }> }>
    )[0].data
    expect(data).toEqual([
      { name: '销量', value: 30 },
      { name: '利润', value: 8 },
    ])
  })
})
