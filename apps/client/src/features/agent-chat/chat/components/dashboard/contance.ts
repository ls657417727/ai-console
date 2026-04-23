import type { DashboardSqlListItem } from '@/servers'
import type { DashboardEditSqlPannelDataSource } from "./dashboard"

export const DEFAULT_PAGE_SIZE = 5

export const EMPTY_SOURCE: DashboardEditSqlPannelDataSource = {
  selectorOptions: [],
  databaseTree: [],
  panels: [],
  footerText: '内容由AI生成',
}

export const MOCK_DASHBOARD_DATA: DashboardEditSqlPannelDataSource = {
  selectorOptions: [
    { label: '分析用户分布', value: 'user-distribution' },
    { label: '最近使用应用次数', value: 'recent-app-usage' },
  ],
  selectorValue: 'user-distribution',
  selectedNodeId: 'table-user_recent_apps',
  databaseTree: [
    {
      id: 'db-dbgpt',
      label: 'dbgpt db',
      type: 'database',
      children: [
        { id: 'table-evaluate_manage', label: 'evaluate_manage table' },
        { id: 'table-gpts_instance', label: 'gpts_instance table' },
        { id: 'table-chat_history', label: 'chat_history table' },
        { id: 'table-user_recent_apps', label: 'user_recent_apps table' },
        { id: 'table-gpts_app', label: 'gpts_app table' },
        { id: 'table-gpts_messages', label: 'gpts_messages table' },
      ],
    },
  ],
  footerText: '内容由AI生成',
  panels: [
    {
      id: 'recent-users',
      title: 'Top 10 Users by Number of Recently Used Apps',
      description:
        '分析不同用户最近访问应用的时间分布，可以帮助我们了解用户活跃时间段。',
      sql: `SELECT
  DATE(last_accessed) AS date,
  COUNT(user_code) AS user_count
FROM
  user_recent_apps
GROUP BY
  DATE(last_accessed)
ORDER BY
  date;`,
      table: {
        columns: ['date', 'user_count'],
        rows: [
          { date: '2026-03-19', user_count: 2 },
          { date: '2026-03-21', user_count: 4 },
          { date: '2026-03-23', user_count: 5 },
          { date: '2026-03-25', user_count: 6 },
          { date: '2026-03-27', user_count: 7 },
          { date: '2026-03-29', user_count: 8 },
        ],
        pageSize: 3,
        total: 6,
      },
      chart: {
        type: 'area',
        xField: 'date',
        yField: 'user_count',
        data: [
          { date: '2026-03-19', user_count: 2 },
          { date: '2026-03-21', user_count: 4 },
          { date: '2026-03-23', user_count: 5 },
          { date: '2026-03-25', user_count: 6 },
          { date: '2026-03-27', user_count: 7 },
          { date: '2026-03-29', user_count: 8 },
        ],
        color: '#1E78FF',
        areaColor: '#BFD9FF',
        legendLabel: 'value',
      },
    },
    {
      id: 'daily-users',
      title: 'Daily User Activity by Last Access Date',
      description:
        '通过分析用户访问的频率，我们可以了解哪些用户更活跃，哪些用户可能需要更多关注和支持。',
      sql: `SELECT
  DATE(last_accessed) AS access_date,
  COUNT(DISTINCT user_code) AS unique_users
FROM
  user_recent_apps
GROUP BY
  DATE(last_accessed)
ORDER BY
  access_date DESC
LIMIT
  30;`,
      table: {
        columns: ['access_date', 'unique_users'],
        rows: [
          { access_date: '2026-03-23', unique_users: 1 },
          { access_date: '2026-03-21', unique_users: 1 },
          { access_date: '2026-03-19', unique_users: 1 },
        ],
        pageSize: 3,
        total: 3,
      },
      chart: {
        type: 'bar',
        xField: 'access_date',
        yField: 'unique_users',
        data: [
          { access_date: '2026-03-23', unique_users: 1 },
          { access_date: '2026-03-21', unique_users: 1 },
          { access_date: '2026-03-19', unique_users: 1 },
        ],
        color: '#2F7CF8',
        legendLabel: 'value',
      },
    },
    {
      id: 'access-frequency',
      title: 'Top 10 Users by Access Frequency',
      description: '识别访问频次较高的用户，用于刻画高活跃用户群体。',
      sql: `SELECT
  user_code,
  COUNT(*) AS access_count
FROM
  user_recent_apps
GROUP BY
  user_code
ORDER BY
  access_count DESC
LIMIT
  10;`,
      table: {
        columns: ['user_code', 'access_count'],
        rows: [
          { user_code: '001', access_count: 11 },
          { user_code: '002', access_count: 9 },
          { user_code: '003', access_count: 8 },
          { user_code: '004', access_count: 7 },
        ],
        pageSize: 4,
        total: 4,
      },
      chart: {
        type: 'bar',
        xField: 'user_code',
        yField: 'access_count',
        data: [
          { user_code: '001', access_count: 11 },
          { user_code: '002', access_count: 9 },
          { user_code: '003', access_count: 8 },
          { user_code: '004', access_count: 7 },
        ],
        color: '#1E78FF',
        legendLabel: 'value',
      },
    },
  ] as unknown as DashboardSqlListItem[],
}
