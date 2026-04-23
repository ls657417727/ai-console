# 工作流可视化数据返回格式说明

## 1. 目的

这份文档给前端和联调同学使用，说明当前项目里工作流执行过程中，和“图表/SQL/数据表/下载”相关的真实返回格式。

这里统一使用 `visualization` 表达可视化结果，当前文档只描述最终协议，不包含旧字段兼容说明。

如果要看“工作流仪表盘结果”和“独立 SQL 编辑接口”怎么拆分，另见
[workflow_dashboard_split_design.md](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/docs/workflow_dashboard_split_design.md)。

结论先说：

- 当前后端已经支持返回前端可直接渲染的 `visualization`
- 当前直接产出可视化的入口是 `output` 节点的 `message.visualization`
- 当 `output` 节点未显式配置 `message.visualization`，但消息里引用了 SQL 解析结果和 SQL 执行结果时，后端会自动生成 `Data / SQL` 两个 tab 的 `visualization`
- 这套自动生成逻辑同时适用于 `sql_executor` 和 `duckdb_sql_executor`
- Excel 临时问数链路 `input -> excel_duckdb_loader -> schema_linking -> llm -> output_parser -> duckdb_sql_executor -> output` 返回协议与数据库问数链路一致
- WebSocket 协议把可视化结果放在 `extra.visualization`
- `/api/v1/app_share/invoke` 返回 `output_schema.visualization`
- `report` 节点仍然是文件输出，不直接返回 `visualization`
- 报告节点内部的 `table_data`、`images`、`csv_files` 仍然只用于文档渲染
- `invoke` 转换阶段从 `extra.visualization` 提取 `output_schema.visualization`

补充：

- 助手实时聊天和历史消息也建议统一从 `extra.visualization` 读取
- 助手当前没有工作流那种单独的 `output_schema`，但 `ChatResponse.extra` 和历史消息 `extra` 都能承载同一份可视化结构

## 2. 两条返回协议

当前工作流对前端主要有两种返回协议。

### 2.1 WebSocket 聊天协议

适用场景：

- 工作流聊天页
- `workflow_client` 直接推送事件给前端

返回外层结构是 `ChatResponse`，核心字段见 [backend/app/platform/schema/schemas.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/app/platform/schema/schemas.py:162)。

关键字段：

- `category`：事件类型
- `type`：事件阶段，如 `stream` / `over` / `end`
- `message`：消息体
- `files`：附件列表
- `message_id`：消息 ID
- `extra`：额外信息
  - `extra.visualization`：可视化数据

### 2.2 `/api/v1/app_share/invoke` 工作流调用协议

适用场景：

- 对外发布工作流 API
- SSE 流式调用
- 非流式一次性返回事件列表

这条链路会把内部 `ChatResponse` 转成 `WorkflowEvent`，转换逻辑见 [backend/app/platform/service/workflow.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/app/platform/service/workflow.py:102)。

返回外层结构：

- 流式：`WorkflowStream`
- 非流式：`SimpleResponse.data = { session_id, events }`

对应 schema 在 [backend/app/platform/schema/schemas.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/app/platform/schema/schemas.py:540)。

## 3. WebSocket 聊天协议里的实际格式

### 3.1 普通输出 / 报告输出

工作流输出类事件由 `RedisCallback.on_output_msg()` 发送，见 [backend/bisheng/worker/workflow/redis_callback.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/worker/workflow/redis_callback.py:687)。

报告/附件输出示例：

```json
{
  "category": "output_msg",
  "type": "over",
  "message_id": "123",
  "message": {
    "unique_id": "exec_xxx",
    "node_id": "report_1",
    "name": "报告",
    "msg": "",
    "output_key": "",
    "token_usage": null
  },
  "files": [
    {
      "path": "https://example.com/report.docx",
      "name": "经营分析报告.docx"
    }
  ],
  "extra": {}
}
```

说明：

- 文本内容在 `message.msg`
- 文件列表在顶层 `files`
- 可视化数据在 `extra.visualization`
- `report` 节点成功时，通常 `message.msg` 为空串，真正结果在 `files`

### 3.2 可视化输出

当前 `output` 节点支持在 `message.visualization` 里配置可视化结构，运行后会写入 `extra.visualization`，对应代码见 [backend/bisheng/workflow/nodes/output/output.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/nodes/output/output.py:16)。

示例：

```json
{
  "category": "output_msg",
  "type": "over",
  "message": {
    "unique_id": "exec_xxx",
    "node_id": "output_1",
    "name": "输出",
    "msg": "这是趋势图",
    "output_key": ""
  },
  "files": [],
  "extra": {
    "visualization": {
      "active_tab": "chart",
      "tabs": {
        "chart": {
          "selector": {
            "mode": "auto",
            "selected_chart_key": "sales_trend",
            "options": [
              {"key": "sales_trend", "label": "折线图"}
            ]
          },
          "charts": [
            {
              "key": "sales_trend",
              "render_type": "echarts",
              "chart_type": "line",
              "options": {
                "xAxis": {"type": "category", "data": ["04-01", "04-02"]},
                "yAxis": {"type": "value"},
                "series": [{"type": "line", "data": [12, 18]}]
              }
            }
          ]
        },
        "sql": {
          "text": "SELECT * FROM demo_table LIMIT 10",
          "dialect": "postgresql"
        },
        "data": {
          "columns": [
            {"key": "date", "title": "日期"},
            {"key": "sales", "title": "销售额"}
          ],
          "rows": [
            {"date": "04-01", "sales": 12},
            {"date": "04-02", "sales": 18}
          ]
        },
        "downloads": [
          {
            "key": "csv",
            "label": "下载 CSV",
            "url": "https://example.com/demo.csv"
          }
        ]
      }
    }
  }
}
```

### 3.3 SQL 查询结果自动生成可视化结构

当 `output` 节点没有手工配置 `message.visualization`，但 `message.msg` 中引用了：

- `output_parser` 一类节点产出的 SQL 解析结果
- `sql_executor` 一类节点产出的查询结果

后端会自动补一份 `extra.visualization`。
自动补全只会基于 `message.msg` 里实际引用的那组 SQL 变量进行推断；如果一个工作流里存在多组 SQL 节点，不会跨节点串用别的查询结果。

当前自动生成规则是：

- 普通明细查询：生成 `type = query_result`
- 单指标聚合且可识别维度列、数值列时：生成 `type = query_result`，同时自动补 `tabs.chart`
- 多指标聚合且可识别维度列、数值列时：默认仍生成 `type = query_result`，并在 `tabs.chart` 中提供多指标图表切换
- 只有当 SQL 摘要里出现明确的大盘语义（如 `仪表盘 / 大盘 / dashboard / 指标卡 / 卡片`）时，才会自动升级为 `type = dashboard`
- 自动生成 `dashboard` 时，会优先把较长的 SQL 摘要压缩成短标题，并对常见 `count / total / avg / daily_new` 字段生成更友好的展示标题
- 自动生成的图表序列、指标卡和聚合结果表格会做一层展示格式化，浮点数默认保留 2 位小数
- 自动判断不再只依赖列名；还会结合 SQL 本身是否包含 `GROUP BY / COUNT / SUM / AVG / MAX / MIN` 来识别聚合查询，因此像 `SUM(sggg) AS sggg`、`COUNT(*) AS num` 这类别名不规范的 SQL 也能正确生成图表或仪表盘
- 明细查询即使包含时间列和多个数值列，只要结果里没有明显的聚合型指标列（如 `count / total / avg / daily_new`），也不会自动升级成 `dashboard`
- 自动构建只看引用变量的结构，不强依赖节点类型；只要上游对象满足 `sql + summary` 和 `sql/actual_sql + columns + rows` 这两类载荷，就会进入同一套推断逻辑

Excel / DuckDB 链路下推荐的 `output.message.msg` 写法例如：

```text
SQL生成结果：
{{#output_parser_1.result#}}

查询结果：
{{#duckdb_sql_executor_1.sql_result#}}
```

也就是说，前端至少可以稳定拿到 `Data / SQL` 两个 tab；对按天、按分类聚合的结果，后端会额外自动补指标卡和图表 widget。

自动生成后的结构示例：

```json
{
  "extra": {
    "visualization": {
      "type": "query_result",
      "active_tab": "data",
      "tabs": {
        "data": {
          "columns": [
            {"key": "id", "title": "id"},
            {"key": "name", "title": "name"}
          ],
          "rows": [
            {"id": 1, "name": "测试订单"}
          ],
          "total": 1
        },
        "sql": {
          "text": "SELECT id, name FROM view_orders WHERE is_test = TRUE"
        }
      }
      },
      "summary": "该 SQL 用于查询订单视图中的订单基础信息。"
    }
  }
}
```

同时，`message.msg` 里的结构化对象不会再直接展开成整坨字典，而会压缩成可读摘要，例如：

```text
SQL生成结果：
该 SQL 用于查询订单视图中的订单基础信息。

查询结果：
共返回 1 条数据。
```

自动升级成 `dashboard` 的示例结构如下：

```json
{
  "extra": {
    "visualization": {
      "type": "dashboard",
      "title": "该 SQL 语句用于按天统计新增记录数和 sggg 均值。",
      "summary": "该 SQL 语句用于按天统计新增记录数和 sggg 均值。",
      "layout": {
        "columns": 12,
        "gap": 16
      },
      "widgets": [
        {
          "id": "metric_row_count",
          "widget_type": "metric",
          "title": "结果行数",
          "span": 4,
          "value": 2
        },
        {
          "id": "chart_daily_new_records",
          "widget_type": "chart",
          "title": "daily_new_records",
          "span": 6,
          "chart": {
            "render_type": "echarts",
            "chart_type": "line",
            "options": {}
          }
        }
      ],
      "tabs": {
        "sql": {
          "text": "SELECT DATE(create_time) AS day, COUNT(*) AS daily_new_records FROM view_ttt1 WHERE is_test = TRUE GROUP BY DATE(create_time)"
        },
        "data": {
          "columns": [
            {"key": "day", "title": "day"},
            {"key": "daily_new_records", "title": "daily_new_records"}
          ],
          "rows": [
            {"day": "2026-03-06", "daily_new_records": 9},
            {"day": "2026-03-24", "daily_new_records": 1}
          ],
          "total": 2
        }
      }
    }
  }
}
```

### 3.4 需要用户输入 / 选择的输出

这两类事件分别由：

- `on_output_input()`：`output_with_input_msg`
- `on_output_choose()`：`output_with_choose_msg`

发送逻辑见 [backend/bisheng/worker/workflow/redis_callback.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/worker/workflow/redis_callback.py:756)。

返回格式和普通输出一致，差异主要在 `message` 内新增字段：

- 输入型：`key`、`input_msg`
- 选择型：`key`、`options`

文件仍然在顶层 `files`，可视化统一放在 `extra.visualization`。

### 3.5 流式输出

流式输出事件由：

- `on_stream_msg()`：流中增量
- `on_stream_over()`：流结束

发送，见 [backend/bisheng/worker/workflow/redis_callback.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/worker/workflow/redis_callback.py:714)。

说明：

- 流式输出主要是文本，不是可视化文件
- 图表 / 报告文件通常不会走 `stream_msg`

## 4. `/app_share/invoke` 协议里的实际格式

### 4.1 SSE 流式返回

接口见 [backend/app/platform/api/v1/app_api_share/workflow.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/app/platform/api/v1/app_api_share/workflow.py:56)。

SSE 每条数据形如：

```json
{
  "session_id": "36b22bb4eec07b7f70a282c29034e98e_async_task_id",
  "data": {
    "event": "output_msg",
    "message_id": "123",
    "status": "over",
    "node_id": "output_1",
    "node_name": "输出",
    "node_execution_id": "exec_xxx",
    "output_schema": {
      "message": "这是趋势图",
      "reasoning_content": null,
      "output_key": "",
      "files": [],
      "visualization": {
        "active_tab": "chart",
        "tabs": {
          "chart": {
            "selector": {
              "mode": "auto",
              "selected_chart_key": "sales_trend",
              "options": [
                {"key": "sales_trend", "label": "折线图"}
              ]
            },
            "charts": [
              {
                "key": "sales_trend",
                "render_type": "echarts",
                "chart_type": "line",
                "options": {
                  "xAxis": {"type": "category", "data": ["04-01", "04-02"]},
                  "yAxis": {"type": "value"},
                  "series": [{"type": "line", "data": [12, 18]}]
                }
              }
            ]
          }
        },
        "downloads": []
      },
      "extra": {}
    }
  }
}
```

### 4.2 非流式返回

当 `stream=false` 时，接口最终返回：

```json
{
  "session_id": "36b22bb4eec07b7f70a282c29034e98e_async_task_id",
  "events": [
    {
      "event": "output_msg",
      "status": "over",
      "node_id": "report_1",
      "output_schema": {
        "message": "",
        "files": [
          {
            "path": "https://example.com/report.docx",
            "name": "经营分析报告.docx"
          }
        ],
        "visualization": null
      }
    }
  ]
}
```

注意：外层实际还包在 `SimpleResponse.ok(data=...)` 里。

### 4.3 `WorkflowEvent` 字段定义

`WorkflowEvent` 结构见 [backend/app/platform/schema/schemas.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/app/platform/schema/schemas.py:540)。

核心字段：

- `event`：事件类型，如 `output_msg` / `stream_msg` / `input`
- `status`：事件阶段，如 `stream` / `over` / `end`
- `node_id`
- `node_name`
- `node_execution_id`
- `output_schema`
- `input_schema`
- `metadata`

`output_schema` 当前结构：

- `message`
- `reasoning_content`
- `output_key`
- `files`
- `visualization`
- `extra`

## 5. 当前和可视化 / 报告最相关的真实数据位置

### 5.1 报告节点对前端可见的结果

`report` 节点完成后，会发送一个 `output_msg`，并把生成文档放在 `files` 里，逻辑见 [backend/bisheng/workflow/nodes/report/report.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/nodes/report/report.py:1570)。

当前前端真正可见的是：

- WebSocket 协议：顶层 `files`
- `invoke` 协议：`output_schema.files`

文件项结构固定为：

```json
{
  "path": "https://example.com/report.docx",
  "name": "经营分析报告.docx"
}
```

### 5.2 报告节点给下游节点的变量

`report` 节点 `_build_outputs()` 的返回见 [backend/bisheng/workflow/nodes/report/report.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/nodes/report/report.py:1494)。

当前可回写给下游的变量是：

- `report_url: str`
- `file_name: str`
- `file_list: list[{path, name}]`

这部分是“工作流节点变量”，不是直接发给前端的事件结构。

### 5.3 报告节点内部的表格 / 图片资源

报告节点内部确实会把内容解析成资源映射 `resource_map`，逻辑见 [backend/bisheng/workflow/nodes/report/report.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/nodes/report/report.py:1325)。

内部结构大致是：

- `images`
- `csv_files`
- `excel_files`
- `markdown_tables`

其中表格资源会包含：

- `placeholder`
- `table_data`
- `alignments`
- `file_name`
- `type`

但这部分是 Word 渲染器内部使用的数据，不会直接回给前端。

## 6. 当前代码口径

### 6.1 WebSocket 协议

当前 WebSocket 协议稳定支持：

- 顶层 `files`
- `extra.visualization`

也就是说：

- 报告 / 附件场景：读顶层 `files`
- 可视化场景：读 `extra.visualization`

### 6.2 `/app_share/invoke`

当前 `/app_share/invoke` 已经支持：

- `output_schema.files`
- `output_schema.visualization`

也就是说：

- 报告 / 附件场景：读 `output_schema.files`
- 可视化场景：读 `output_schema.visualization`

## 7. `visualization` 字段规范

### 7.1 最终建议：双协议

当前后端对 `visualization` 按 `dict` 透传，没有单独的 Pydantic 子模型；但前后端不要再尝试用一套结构同时覆盖“问数结果页”和“仪表盘页”。

最终建议固定为两种协议：

- `type = query_result`
  - 用于 DB-GPT 风格的单次查询结果页
  - 重点表达 `Chart / SQL / Data`
  - 结构重点是 `tabs.chart.selector + tabs.chart.charts`
- `type = dashboard`
  - 用于多卡片、多区域布局的仪表盘页
  - 重点表达指标卡、主图、副图、表格混排
  - 结构重点是 `layout + widgets`

两种协议共用：

- `tabs.sql`
- `tabs.data`
- `downloads`
- `query_context`

### 7.2 `query_result` 结构

推荐结构：

```json
{
  "type": "query_result",
  "active_tab": "chart",
  "tabs": {
    "chart": {
      "selector": {
        "mode": "auto",
        "selected_chart_key": "sales_trend",
        "options": [
          {"key": "sales_trend", "label": "折线图"},
          {"key": "sales_bar", "label": "柱状图"}
        ]
      },
      "charts": [
        {
          "key": "sales_trend",
          "render_type": "echarts",
          "chart_type": "line",
          "title": "销售趋势",
          "description": "最近两周销售额走势",
          "options": {}
        }
      ]
    },
    "sql": {
      "text": "SELECT ...",
      "dialect": "postgresql"
    },
    "data": {
      "columns": [
        {"key": "date", "title": "日期"},
        {"key": "sales", "title": "销售额"}
      ],
      "rows": [
        {"date": "04-01", "sales": 12}
      ]
    }
  },
  "downloads": [
    {
      "key": "csv",
      "label": "下载 CSV",
      "url": "https://example.com/demo.csv"
    }
  ]
}
```

适用场景：

- 用户问一句，自然语言生成 SQL 后展示结果
- 前端页面主要是 `Chart / SQL / Data`
- 图表需要支持“自动推荐 / 手工切换”
- 数据来源既可以是空间数据库，也可以是 `excel_duckdb_loader` 生成的临时 DuckDB 数据集

### 7.3 `dashboard` 结构

推荐结构：

```json
{
  "type": "dashboard",
  "title": "学校招生人数趋势分析",
  "summary": "已按近 5 年、全校范围生成分析结果",
  "layout": {
    "columns": 12,
    "gap": 16
  },
  "widgets": [
    {
      "id": "main_chart",
      "widget_type": "chart",
      "title": "招生人数趋势",
      "description": "按年份统计招生人数",
      "span": 8,
      "chart": {
        "render_type": "echarts",
        "chart_type": "line",
        "options": {}
      }
    },
    {
      "id": "summary_metric",
      "widget_type": "metric",
      "title": "总招生人数",
      "span": 4,
      "value": 3930
    }
  ],
  "tabs": {
    "sql": {
      "text": "SELECT year, count(*) AS count FROM enrollments GROUP BY year",
      "dialect": "postgresql"
    },
    "data": {
      "columns": [
        {"key": "year", "title": "年份"},
        {"key": "count", "title": "招生人数"}
      ],
      "rows": [
        {"year": "2021", "count": 1200},
        {"year": "2022", "count": 1320},
        {"year": "2023", "count": 1410}
      ]
    }
  },
  "downloads": [],
  "query_context": {
    "sql": "SELECT year, count(*) AS count FROM enrollments GROUP BY year"
  }
}
```

适用场景：

- 多张图表、多张指标卡混排
- 需要主图、副图、表格区同时存在
- 需要为独立预览页或仪表盘页提供布局语义

### 7.4 字段说明

通用字段：

- `type`
  - 取值：`query_result` / `dashboard`
- `tabs.sql`
  - SQL 展示区
  - 当前真实返回稳定字段是 `text`
  - `dialect` 属于可选增强字段；如果是 `output` 节点手工配置 visualization，可以自行补充
- `tabs.data`
  - 数据表展示区
  - 建议包含：`columns`、`rows`、`total`
- `downloads`
  - 下载入口列表
- `query_context`
  - 后续进入 SQL 编辑页或重跑查询时使用

`query_result` 专属字段：

- `active_tab`
  - 默认激活的 tab
  - 推荐值：`chart` / `sql` / `data`
- `tabs.chart.selector`
  - 图表类型切换器
- `tabs.chart.charts`
  - 候选图表列表

`dashboard` 专属字段：

- `title`
  - 仪表盘标题
- `summary`
  - 仪表盘摘要
- `layout`
  - 网格布局配置
- `widgets`
  - 卡片列表
  - 每项 `widget_type` 建议支持：
    - `metric`
    - `chart`
    - `table`
    - `text`

### 7.3 当前节点侧边界

当前已经支持：

- `output` 节点支持 `message.visualization`
- WebSocket 支持 `extra.visualization`
- `/app_share/invoke` 支持 `output_schema.visualization`
- `duckdb_sql_executor` 产出的查询结果也可被 `output` 节点自动识别并生成 `visualization`

当前还没有改成可视化直渲染的是：

- `report` 节点
- `rag / llm / agent` 这类节点默认不会直接产出 `visualization`
- 还没有独立的 `visualization_output` 节点

## 8. 前端联调规则

### 8.1 看到 `output_msg`

建议按下面顺序处理：

1. 先看有没有 `visualization`
2. 没有 `visualization` 再看有没有文件
3. 最后回退到文本

具体规则：

- WebSocket：先看 `extra.visualization`，再看顶层 `files`，最后看 `message.msg`
- `invoke`：先看 `output_schema.visualization`，再看 `output_schema.files`，最后看 `output_schema.message`

推荐伪代码：

```ts
if (event.category === 'stream_msg' || event.event === 'stream_msg') {
  renderTextStream()
  return
}

const visualization = wsMode ? event.extra?.visualization : event.output_schema?.visualization
if (visualization) {
  renderVisualization(visualization)
  return
}

const files = wsMode ? event.files : event.output_schema?.files
if (files && files.length > 0) {
  renderFiles(files)
  return
}

const text = wsMode ? event.message?.msg : event.output_schema?.message
renderText(text)
```

### 8.2 看到 `stream_msg`

- 按文本流处理
- 不要当成可视化结果

### 8.3 看到 `report` 节点

- 对前端展示：优先使用文件下载 / 查看入口
- 不要期待直接返回可渲染的表格 JSON
- 如果需要继续给下游节点用，用 `report_url` / `file_list`

## 9. 前后端联调字段对照

### 9.1 当前现状字段对照

| 场景 | 事件类型 | 文件位置 | 可视化位置 | 备注 |
| --- | --- | --- | --- | --- |
| WebSocket 工作流聊天 | `output_msg` | 顶层 `files` | `extra.visualization` | 当前最稳定 |
| WebSocket 工作流聊天 | `output_with_input_msg` | 顶层 `files` | `extra.visualization` | 交互型输出 |
| WebSocket 工作流聊天 | `output_with_choose_msg` | 顶层 `files` | `extra.visualization` | 交互型输出 |
| WebSocket 工作流聊天 | `stream_msg` | 无 | 无 | 文本流，不是可视化 |
| `/app_share/invoke` | `output_msg` | `output_schema.files` | `output_schema.visualization` | 已支持 |
| `/app_share/invoke` | `output_with_input_msg` | `output_schema.files` | `output_schema.visualization` | 已支持 |
| `/app_share/invoke` | `output_with_choose_msg` | `output_schema.files` | `output_schema.visualization` | 已支持 |
| `/app_share/invoke` | `stream_msg` | 无 | 无 | 文本流 |

### 9.2 前端当前可直接依赖的最小字段

WebSocket 最小字段：

```json
{
  "category": "output_msg",
  "type": "over",
  "message": {
    "msg": "这是趋势图",
    "node_id": "output_1",
    "name": "输出"
  },
  "files": [],
  "extra": {
    "visualization": {
      "active_tab": "chart",
      "tabs": {
        "chart": {
          "selector": {
            "mode": "auto",
            "selected_chart_key": "sales_trend",
            "options": [
              {"key": "sales_trend", "label": "折线图"}
            ]
          },
          "charts": [
            {
              "key": "sales_trend",
              "render_type": "echarts",
              "chart_type": "line",
              "options": {}
            }
          ]
        }
      },
      "downloads": []
    }
  }
}
```

`invoke` 最小字段：

```json
{
  "session_id": "xxx_async_task_id",
  "data": {
    "event": "output_msg",
    "status": "over",
    "node_id": "output_1",
    "node_name": "输出",
    "output_schema": {
      "message": "这是趋势图",
      "files": [],
      "visualization": {
        "active_tab": "chart",
        "tabs": {
          "chart": {
            "selector": {
              "mode": "auto",
              "selected_chart_key": "sales_trend",
              "options": [
                {"key": "sales_trend", "label": "折线图"}
              ]
            },
            "charts": [
              {
                "key": "sales_trend",
                "render_type": "echarts",
                "chart_type": "line",
                "options": {}
              }
            ]
          }
        },
        "downloads": []
      }
    }
  }
}
```

## 10. 一句话结论

当前工作流里的可视化结果已经统一成：

- WebSocket 聊天协议下的 `extra.visualization`
- `/app_share/invoke` 下的 `output_schema.visualization`

报告文件仍然通过 `files` / `report_url` / `file_list` 返回；当前真正适合前端做 `Chart / SQL / Data / Download` 四类展示的入口，是 `output` 节点的 `message.visualization`。
