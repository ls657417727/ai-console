# DB-GPT 节点前端接入说明

## 1. 目的

这份文档给前端和联调同学使用，说明当前项目里：

- 哪些 DB-GPT 方向的节点已经可以在工作流里使用
- 哪些 DB-GPT 原生节点当前明确不支持
- 工作流 JSON 在迁移后应按什么格式下发

结论先说：

- 当前项目不兼容 DB-GPT 的 AWEL flow JSON
- 当前项目只承接了 DB-GPT 的“能力”，没有接入 DB-GPT runtime
- 前端下发的工作流节点 `type`，必须使用当前项目已注册的节点类型

## 2. 前端可用节点清单

当前后端实际注册的节点类型以 [backend/bisheng/workflow/common/node.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/common/node.py:9) 和 [backend/bisheng/workflow/nodes/node_manage.py](/home/moxiao/PycharmProjects/atai-agent-platform-new-dev/backend/bisheng/workflow/nodes/node_manage.py:39) 为准。

### 2.1 原有基础节点

这些不是 DB-GPT 节点，但仍然可以正常使用：

| 节点类型 | 说明 |
| --- | --- |
| `start` | 开始节点 |
| `end` | 结束节点 |
| `input` | 输入节点 |
| `output` | 输出节点 |
| `condition` | 条件分支节点 |
| `note` | 备注节点，不参与执行 |
| `tool` | 平台工具节点 |

### 2.2 已可用的 DB-GPT 方向节点

以下节点已经在当前项目中有明确承接，可以正常下发：

| 当前 `type` | 说明 |
| --- | --- |
| `llm` | 大模型节点 |
| `rag` | RAG 节点 |
| `qa_retriever` | QA 检索节点 |
| `knowledge_retriever` | 知识检索节点 |
| `code` | 代码执行节点 |
| `report` | 报告节点 |
| `agent` | Agent 节点 |
| `datasource_retriever` | 数据源 schema 检索节点 |
| `sql_executor` | SQL 执行节点 |
| `output_parser` | 结构化输出解析节点 |
| `converter` | 转换节点 |
| `query_rewrite` | Query Rewrite 节点 |
| `rerank` | Rerank 节点 |
| `intent_detection` | 意图识别节点 |
| `merge_string_to_dict` | 双输入合并为 dict |
| `string_join` | 字符串拼接 |
| `code_dict_to_model_request` | 代码结果转模型请求 |
| `chunk_manager` | 分块管理 |
| `summary_assembler` | 摘要组装 |
| `prompt_builder` | Prompt 组装 |
| `dynamic_prompt_builder` | 动态 Prompt 组装 |
| `history_prompt_builder` | 带历史记录的 Prompt 组装 |
| `request_builder` | 模型请求组装 |
| `merged_request_builder` | 合并模型请求 |
| `conversation_composer` | 对话请求组装 |
| `chat_history_prompt_composer` | 历史消息对话组装 |
| `pre_chat_history_load` | 预加载历史对话 |
| `db_schema_retriever` | 数据库 schema 中间态检索节点 |
| `db_schema_assembler` | 数据库 schema 上下文装配节点 |
| `schema_linking` | 数据库 schema linking 节点 |
| `excel_duckdb_loader` | Excel / CSV 临时 DuckDB 装载节点 |
| `duckdb_sql_executor` | DuckDB SQL 执行节点 |
| `embedding_retriever` | 独立 embedding 检索节点 |
| `embedding_assembler` | 检索结果装配节点 |
| `streaming_llm` | 独立流式 LLM 节点 |
| `openai_streaming_output` | OpenAI 风格响应流式输出节点 |
| `common_streaming_output` | 通用文本流式输出节点 |

## 3. 当前明确不支持的 DB-GPT 节点

下面这些能力当前没有作为独立节点接入，前端不要再下发这些 DB-GPT 原生节点类型。

### 3.1 明确不能下发的触发器/运行时节点

| DB-GPT 节点/能力 | 当前状态 | 说明 |
| --- | --- | --- |
| `dbgpt_trigger_http` | 不支持 | 当前后端没有该 `type`，会直接报“未知的节点类型” |
| `Http Trigger / Ext Http Trigger` | 不支持 | 当前通过平台 API / WebSocket 进入工作流 |
| DB-GPT AWEL runtime 相关节点 | 不支持 | 当前项目没有接入 AWEL runtime |

### 3.2 当前未迁为独立节点的算子能力

| DB-GPT 能力 | 当前状态 | 说明 |
| --- | --- | --- |
| `AgentBranchOperator` / `AgentBranchJoinOperator` | 未迁 | 当前没有 multi-agent branch-join 运行时 |
| `RetrieverEvaluatorOperator` / `AnswerEvaluatorOperator` / `AgentEvaluatorOperator` | 未迁 | 当前没有独立评测节点 |
| `FullTextStorageOperator` / `VectorStorageOperator` | 未迁 | 当前不作为工作流画布节点开放 |
| `KnowledgeGraphOperator` | 未迁 | 当前没有图谱检索体系承接 |

### 3.3 当前不支持的资源节点

当前项目没有 DB-GPT 的 resource registry 体系，前端不要下发资源节点。

| DB-GPT 资源类型 | 当前状态 | 说明 |
| --- | --- | --- |
| `DatasourceResource` | 不支持 | 当前改为节点参数直接引用数据库/表/视图 |
| `KnowledgeSpaceRetrieverResource` | 不支持 | 当前直接在 `rag` / `knowledge_retriever` 节点配置 |
| `GptAppResource` | 不支持 | 当前没有 app resource 节点 |
| `SkillResource` | 不支持 | 当前没有 skill resource 节点 |
| `PluginPackResource` | 不支持 | 当前由平台 `tool` 节点承接 |
| `AWELAgentResource` / `AWELAgentKnowledgeResource` | 不支持 | 当前没有独立 agent resource registry |
| LLM / Embedding / Rerank 资源注册 | 不支持 | 当前走平台自己的资源管理 |

## 4. 前端下发 JSON 的总体规则

### 4.1 不再兼容 DB-GPT AWEL JSON

前端必须按当前项目的工作流 JSON 下发，至少保证：

- `type` 使用当前项目节点类型
- `group_params` / `params` 使用当前项目节点参数结构
- 不再直接下发 DB-GPT 原始节点类型

错误示例：

```json
{
  "type": "dbgpt_trigger_http"
}
```

这类 `type` 当前后端不会识别。

正确原则：

```json
{
  "type": "datasource_retriever"
}
```

### 4.2 给前端 AI 生成 JSON 的硬约束

如果这份文档要直接给前端 AI 使用，至少要遵守下面这些生成规则：

- 节点 `type` 只能使用本文档列出的当前项目节点类型，不能使用 DB-GPT 原始 operator 名称
- 节点参数统一放在 `group_params[].params[]` 中，每个参数至少包含 `key` 和 `value`
- 上游变量引用优先使用字符串形式，例如 `input_1.user_input`、`db_schema_retriever_1.schema_items`
- 字面值优先直接写到 `value`，不要额外包一层 DB-GPT 风格协议
- `output` 建议始终显式声明，不要依赖后端默认输出键
- 新增节点时，前端 AI 应优先生成“最小可跑 JSON”，不要生成无意义的冗余参数
- 如果工作流里显式存在 `input` 节点，用户问题统一优先引用 `input_x.user_input`；只有没有 `input` 节点时，才回退引用 `start.user_input`
- 不同参数的值类型不能想当然统一成字符串；像 `user_question`、`sql_input`、`output`、`context_inputs` 这类字段，仍然应该按节点要求传数组

推荐的两种参数写法如下。

引用上游变量：

```json
{
  "key": "query_input",
  "value": "input_1.user_input"
}
```

传字面值：

```json
{
  "key": "top_k",
  "value": 3
}
```

## 5. 数据库相关 JSON 变化

这一部分是本轮改动最大、前端最容易踩坑的地方。

### 5.1 当前数据库口径

- 内部数据库按“表”绑定
- 外部数据库按“视图”绑定
- SQL 生成和执行统一面向“查询视图”
- 内部数据库查询视图命名规则：`view_表名`
- 外部数据库查询视图名：本地保存的 `source_view_name`

### 5.2 `datasource_retriever` / `db_schema_retriever` / `sql_executor` 的数据库参数格式

当前这三个节点仍然使用 `database_id` 这个参数名，但它的值已经不是单个数据库 ID，而是“数据库资源选择器”对象。

标准格式：

```json
{
  "key": "database_id",
  "value": {
    "value": [
      {
        "key": 12,
        "resource_type": "space_table"
      },
      {
        "key": 31,
        "resource_type": "external_view"
      }
    ]
  }
}
```

含义：

- `key=12` 且 `resource_type=space_table`：内部数据库表 ID
- `key=31` 且 `resource_type=external_view`：外部数据库视图 ID

推荐规则：

- 内部数据库显式传 `space_table`
- 外部数据库显式传 `external_view`
- 不要再只传一个模糊的数据库 ID

### 5.2.1 数据执行模式约定

`execution_mode` 不是节点参数，而是工作流/助手运行时上下文字段。

前端约定：

- 新建或更新工作流节点 JSON 时，不要在节点里生成 `is_debug`
- 新建或更新工作流节点 JSON 时，也不要在节点里生成 `execution_mode`
- 如果需要控制内部空间库查测试数据还是正式数据，只能在“运行入口”传 `execution_mode`

当前支持值：

- `debug`
- `production`

后端行为：

- `execution_mode=debug`：内部空间库自动补 `is_test = TRUE`
- `execution_mode=production`：内部空间库自动补 `is_test = FALSE`
- 外部数据库不追加 `is_test`

补充说明：

- 对前端 AI 来说，节点 JSON 只需要正确生成 `database_id` 资源选择器，不需要为 `sql_executor`、`db_schema_retriever` 额外拼调试字段
- 如果是 WebSocket 或调试入口，需要在启动工作流时传 `execution_mode`
- 不再使用旧字段 `is_debug`

### 5.3 `datasource_retriever` 节点示例

```json
{
  "id": "datasource_retriever_1",
  "type": "datasource_retriever",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "database_id",
            "value": {
              "value": [
                {
                  "key": 12,
                  "resource_type": "space_table"
                }
              ]
            }
          },
          {
            "key": "user_question",
            "value": [
              "input_1.user_input"
            ]
          },
          {
            "key": "output",
            "value": [
              {
                "key": "context"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 5.4 `db_schema_retriever` 节点示例

```json
{
  "id": "db_schema_retriever_1",
  "type": "db_schema_retriever",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "database_id",
            "value": {
              "value": [
                {
                  "key": 12,
                  "resource_type": "space_table"
                }
              ]
            }
          },
          {
            "key": "output",
            "value": [
              {
                "key": "schema_context"
              },
              {
                "key": "schema_items"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 5.5 `schema_linking` 节点示例

```json
{
  "id": "schema_linking_1",
  "type": "schema_linking",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "query_input",
            "value": "input_1.user_input"
          },
          {
            "key": "schema_input",
            "value": "db_schema_retriever_1.schema_items"
          },
          {
            "key": "top_k",
            "value": 3
          },
          {
            "key": "output",
            "value": [
              {
                "key": "linked_schema"
              },
              {
                "key": "linked_context"
              },
              {
                "key": "view_names"
              },
              {
                "key": "field_names"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

说明：

- 推荐把 `schema_input` 指向 `db_schema_retriever` 的 `schema_items`
- 如果没有上游 `db_schema_retriever`，也可以直接只传 `database_id + query_input`

### 5.6 `sql_executor` 节点示例

```json
{
  "id": "sql_executor_1",
  "type": "sql_executor",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "database_id",
            "value": {
              "value": [
                {
                  "key": 12,
                  "resource_type": "space_table"
                }
              ]
            }
          },
          {
            "key": "sql_input",
            "value": [
              "output_parser_1.result"
            ]
          },
          {
            "key": "sql_key",
            "value": "sql"
          },
          {
            "key": "output",
            "value": [
              {
                "key": "sql_result"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 5.7 SQL 节点行为变化

当前数据库链路和之前相比，前端需要明确这几个行为：

- `datasource_retriever` 返回给 LLM 的 schema context，已经优先展示查询视图名
- `db_schema_retriever` 可以直接返回结构化 schema 中间态，供 `schema_linking` 等节点继续消费
- `sql_executor` 不再面向物理表执行 SQL
- 内部数据库会把逻辑表名改写为 `view_表名`
- 外部数据库会改写成保存的 `source_view_name`
- SQL 只允许 `SELECT` / `WITH ... SELECT`

### 5.8 `excel_duckdb_loader` 节点示例

这个节点用于把上传的 `xlsx/csv` 临时装载成 DuckDB 数据集，不进入平台数据库资源体系。

关键约定：

- `file_input` 如果传字面量文件路径，必须显式写成 `{'type': 'value', 'value': '/path/to/file.csv'}`，不要直接传裸字符串
- 如果引用上游 `input` 节点上传结果，可以直接传变量引用
  - 对话型 `input` 节点在用户上传文件后，会回写 `input_1.file_path`
- 推荐把 `schema_items` 交给 `schema_linking`
- 推荐把 `duckdb_path` 交给 `duckdb_sql_executor`

```json
{
  "id": "excel_loader_1",
  "type": "excel_duckdb_loader",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "file_input",
            "value": {
              "type": "value",
              "value": "/tmp/orders.csv"
            }
          },
          {
            "key": "header_row",
            "value": 1
          },
          {
            "key": "max_sheet_count",
            "value": 10
          },
          {
            "key": "max_row_count_per_sheet",
            "value": 50000
          },
          {
            "key": "max_column_count",
            "value": 200
          },
          {
            "key": "output",
            "value": [
              {"key": "duckdb_path"},
              {"key": "schema_items"},
              {"key": "schema_context"},
              {"key": "view_names"},
              {"key": "sheet_infos"},
              {"key": "relation_map"}
            ]
          }
        ]
      }
    ]
  }
}
```

### 5.9 `duckdb_sql_executor` 节点示例

```json
{
  "id": "duckdb_sql_executor_1",
  "type": "duckdb_sql_executor",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "duckdb_path",
            "value": "excel_loader_1.duckdb_path"
          },
          {
            "key": "sql_input",
            "value": [
              "output_parser_1.result"
            ]
          },
          {
            "key": "sql_key",
            "value": "sql"
          },
          {
            "key": "output",
            "value": [
              {"key": "sql_result"}
            ]
          }
        ]
      }
    ]
  }
}
```

返回结构和 `sql_executor` 对齐，推荐前端按同一套方式消费：

- `sql`
- `actual_sql`
- `columns`
- `rows`
- `row_count`
- `markdown`

## 6. 其它已改造节点的 JSON 口径

这部分不是“必须全量重做”，但前端如果有节点模板，建议同步到新的推荐字段名。

### 6.1 `prompt_builder`

推荐字段：

- `human_prompt`
- `system_prompt`
- `input`

仍兼容的旧字段：

- `prompt` -> 推荐改成 `human_prompt`
- `prompt_dict` -> 推荐改成 `input`

### 6.2 `dynamic_prompt_builder`

推荐字段：

- `input`
- `message_templates`
- `output`

仍兼容的旧字段：

- `messages_template` -> 推荐改成 `message_templates`
- `bindings_input` -> 推荐改成 `input`

### 6.3 `history_prompt_builder`

推荐字段：

- `history_count`

仍兼容的旧字段：

- `chat_history_num`

### 6.4 `request_builder`

推荐字段：

- `input`

仍兼容的旧字段：

- `input_value`

### 6.5 `merged_request_builder`

推荐字段：

- `request_input`
- `messages_input`

仍兼容的旧字段：

- `model_request`
- `messages`

### 6.6 `conversation_composer`

推荐字段：

- `input`
- `history_count`

仍兼容的旧字段：

- `request_body`
- `keep_end_rounds`

### 6.7 `chat_history_prompt_composer`

推荐字段：

- `input`
- `messages_input`
- `history_input`
- `history_count`

仍兼容的旧字段：

- `prompt_dict` -> 推荐改成 `input`
- `messages` -> 推荐改成 `messages_input`
- `history_messages` -> 推荐改成 `history_input`

### 6.8 `query_rewrite`

推荐字段：

- `query_input`
- `context_input`

仍兼容的旧字段：

- `query`
- `context`

### 6.9 `rerank`

推荐字段：

- `query_input`
- `candidates_input`

仍兼容的旧字段：

- `query`
- `candidates`

### 6.10 `string_join`

推荐字段：

- `input`

仍兼容的旧字段：

- `input_strings`

### 6.11 `chunk_manager`

推荐字段：

- `input`

仍兼容的旧字段：

- `documents`

### 6.12 `summary_assembler`

推荐字段：

- `input`

仍兼容的旧字段：

- `chunks`

### 6.13 `embedding_assembler`

推荐字段：

- `input`
- `max_items`
- `output`

仍兼容的旧字段：

- `documents` -> 推荐改成 `input`
- `candidates` -> 推荐改成 `input`
- `top_k` -> 推荐改成 `max_items`

推荐输入形态：

- 文本列表
- 检索结果列表
- 带 `documents / results / candidates / chunks / items / data` 的包装对象

推荐单条检索结果结构：

```json
{
  "content": "销售额增长 10%",
  "score": 0.95,
  "metadata": {
    "source": "report-a"
  }
}
```

推荐输出键：

- `assembled_context`
- `documents`
- `top_1`

### 6.14 `embedding_retriever`

推荐字段：

- `query_input`
- `knowledge`
- `top_k`
- `output`

仍兼容的旧字段：

- `query` -> 推荐改成 `query_input`
- `user_question` -> 推荐改成 `query_input`
- `retrieved_result` -> 推荐改成 `output`

推荐输出键：

- `documents`
- `context`
- `top_1`

### 6.15 `db_schema_retriever`

推荐字段：

- `database_id`
- `include_rules`
- `include_field_description`
- `output`

推荐输出键：

- `schema_context`
- `schema_items`
- `view_map`

说明：

- `schema_context` 适合直接给 `llm`
- `schema_items` 适合给 `schema_linking`
- `view_map` 适合调试或显式查看逻辑表名到查询视图名的映射

### 6.16 `db_schema_assembler`

推荐字段：

- `schema_input`
- `database_id`
- `include_rules`
- `include_field_description`
- `output`

仍兼容的使用方式：

- 如果不传 `schema_input`，可直接基于 `database_id` 现场加载 schema 后组装 context

推荐输出键：

- `schema_context`
- `schema_items`
- `view_names`
- `field_names`

### 6.17 `schema_linking`

推荐字段：

- `query_input`
- `schema_input`
- `database_id`
- `top_k`
- `output`

仍兼容的使用方式：

- 如果不传 `schema_input`，可直接基于 `database_id` 现场加载 schema 后做 linking

推荐输出键：

- `linked_schema`
- `linked_context`
- `view_names`
- `field_names`

### 6.17A `excel_duckdb_loader`

推荐字段：

- `file_input`
- `sheet_names`
- `header_row`
- `max_sheet_count`
- `max_row_count_per_sheet`
- `max_column_count`
- `sampling_rows_for_infer`
- `output`

推荐输出键：

- `duckdb_path`
- `schema_items`
- `schema_context`
- `view_names`
- `sheet_infos`
- `relation_map`

说明：

- 这是 Excel / CSV 临时问数的一期入口节点
- `schema_items` 适合给 `schema_linking`
- `duckdb_path` 适合给 `duckdb_sql_executor`

### 6.17B `duckdb_sql_executor`

推荐字段：

- `duckdb_path`
- `sql_input`
- `sql_key`
- `output`

推荐输出键：

- `sql_result`

说明：

- 查询结果结构与 `sql_executor` 对齐
- `output` 节点引用 `duckdb_sql_executor_1.sql_result` 时，也会自动生成 `visualization`

### 6.18 `intent_detection`

推荐字段：

- `user_input`

仍兼容的旧字段：

- `input`

### 6.19 `streaming_llm`

推荐字段：

- `request_input`
- `messages_input`
- `input`
- `model`
- `temperature`
- `stream`
- `output`

仍兼容的旧字段：

- `request` -> 推荐改成 `request_input`
- `messages` -> 推荐改成 `messages_input`
- `input_value` -> 推荐改成 `input`
- `model_id` -> 推荐改成 `model`

推荐输出键：

- `output`

说明：

- `request_input` 适合直接接 `request_builder / merged_request_builder / conversation_composer` 的输出
- `messages_input` 适合直接接消息列表
- `input` 适合只传单段文本，由节点自动包装成 `human message`
- 新建 workflow 默认把 `stream` 设为 `true`

### 6.20 `openai_streaming_output`

推荐字段：

- `response_input`
- `reasoning_input`
- `chunk_size`
- `output`

仍兼容的旧字段：

- `input` -> 推荐改成 `response_input`
- `text_input` -> 推荐改成 `response_input`

推荐输出键：

- `output`

说明：

- 适合把 OpenAI 风格响应对象重新按流式事件吐给前端
- 如果上游还有单独的思维链或推理说明，可通过 `reasoning_input` 一并透传

### 6.21 `common_streaming_output`

推荐字段：

- `input`
- `reasoning_input`
- `chunk_size`
- `output`

仍兼容的旧字段：

- `text_input` -> 推荐改成 `input`
- `content_input` -> 推荐改成 `input`

推荐输出键：

- `output`

说明：

- 适合把普通文本、对象里的文本字段或数组内容重新按流式事件输出
- `chunk_size` 用于控制每次推送的文本分片大小，前端新建节点建议显式传值

## 7. 推荐的最小链路

如果前端 AI 需要自动拼一条最小数据库问数链路，推荐直接按下面顺序生成：

1. `start`
2. `input`
3. `db_schema_retriever`
4. `schema_linking`
5. `llm`
6. `output_parser`
7. `sql_executor`
8. `output`

关键变量引用关系建议固定为：

- `schema_linking.query_input -> input_1.user_input`
- `schema_linking.schema_input -> db_schema_retriever_1.schema_items`
- `llm` 的 schema 上下文输入优先引用 `schema_linking_1.linked_context`
- `sql_executor.sql_input -> output_parser_1.result`

如果前端 AI 需要自动拼一条最小 Excel 临时问数链路，推荐顺序：

1. `start`
2. `input`
3. `excel_duckdb_loader`
4. `schema_linking`
5. `llm`
6. `output_parser`
7. `duckdb_sql_executor`
8. `output`

关键变量引用关系建议固定为：

- `excel_duckdb_loader.file_input -> input_1.file_path` 或显式字面量文件路径
- `schema_linking.query_input -> input_1.user_input`
- `schema_linking.schema_input -> excel_loader_1.schema_items`
- `llm` 的 schema 上下文输入优先引用 `schema_linking_1.linked_context`
- `duckdb_sql_executor.duckdb_path -> excel_loader_1.duckdb_path`
- `duckdb_sql_executor.sql_input -> output_parser_1.result`

如果前端 AI 需要自动拼一条最小 RAG 链路，推荐顺序：

1. `start`
2. `input`
3. `query_rewrite`
4. `knowledge_retriever` 或 `rag`
5. `rerank`
6. `embedding_assembler`
7. `llm`
8. `output`

如果前端 AI 需要在链路末尾把完整文本重新转成流式事件，推荐追加：

1. `common_streaming_output`
2. `output`

变量引用建议：

- `common_streaming_output.input -> llm_1.output`

### 7.1 可直接复用的最小流式输出节点示例

如果前端 AI 只需要把上游文本重新按流式事件吐给前端，可直接复用下面模板：

```json
{
  "id": "common_streaming_output_1",
  "type": "common_streaming_output",
  "data": {
    "group_params": [
      {
        "name": "basic",
        "params": [
          {
            "key": "input",
            "value": "llm_1.output"
          },
          {
            "key": "chunk_size",
            "value": 20
          },
          {
            "key": "output",
            "value": [
              {
                "key": "output"
              }
            ]
          }
        ]
      }
    ]
  }
}
```

### 7.2 可直接复用的完整数据库问数 workflow JSON 模板

如果前端 AI 要一次性生成整条可提交工作流，推荐直接从下面模板改占位符。

需要替换的占位符：

- `DATABASE_RESOURCE_ID`：数据库资源 ID
- `MODEL_ID`：模型 ID

```json
{
  "nodes": [
    {
      "id": "start_1",
      "type": "start",
      "data": {
        "id": "start_1",
        "type": "start",
        "name": "开始",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "guide_word",
                "value": "请输入一个数据库查询问题，例如：最近7天订单金额是多少？"
              },
              {
                "key": "guide_question",
                "value": [
                  "最近7天订单金额是多少？"
                ]
              },
              {
                "key": "preset_question",
                "value": []
              },
              {
                "key": "chat_history",
                "value": 10
              }
            ]
          }
        ]
      }
    },
    {
      "id": "input_1",
      "type": "input",
      "data": {
        "id": "input_1",
        "type": "input",
        "name": "用户输入",
        "v": 2,
        "tab": {
          "value": "dialog_input"
        },
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "user_input",
                "type": "str",
                "value": ""
              },
              {
                "key": "dialog_files_content",
                "type": "file",
                "value": []
              },
              {
                "key": "dialog_file_accept",
                "value": []
              }
            ]
          }
        ]
      }
    },
    {
      "id": "db_schema_retriever_1",
      "type": "db_schema_retriever",
      "data": {
        "id": "db_schema_retriever_1",
        "type": "db_schema_retriever",
        "name": "Schema检索",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "database_id",
                "value": {
                  "value": [
                    {
                      "key": "DATABASE_RESOURCE_ID",
                      "resource_type": "space_table"
                    }
                  ]
                }
              },
              {
                "key": "include_rules",
                "value": true
              },
              {
                "key": "include_field_description",
                "value": true
              },
              {
                "key": "output",
                "value": [
                  {
                    "key": "schema_context"
                  },
                  {
                    "key": "schema_items"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    {
      "id": "schema_linking_1",
      "type": "schema_linking",
      "data": {
        "id": "schema_linking_1",
        "type": "schema_linking",
        "name": "Schema Linking",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "query_input",
                "value": "input_1.user_input"
              },
              {
                "key": "schema_input",
                "value": "db_schema_retriever_1.schema_items"
              },
              {
                "key": "top_k",
                "value": 3
              },
              {
                "key": "output",
                "value": [
                  {
                    "key": "linked_schema"
                  },
                  {
                    "key": "linked_context"
                  },
                  {
                    "key": "view_names"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    {
      "id": "llm_1",
      "type": "llm",
      "data": {
        "id": "llm_1",
        "type": "llm",
        "name": "SQL生成",
        "v": 2,
        "tab": {
          "value": "single"
        },
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "model_id",
                "value": "MODEL_ID"
              },
              {
                "key": "temperature",
                "value": 0.1
              },
              {
                "key": "system_prompt",
                "value": "你是 SQL 生成助手。请严格基于下面上下文输出 JSON，对象结构必须是 {\"sql\": \"...\", \"summary\": \"...\"}。sql 只能是 SELECT 查询。上下文如下：\n{{#llm_1.context#}}"
              },
              {
                "key": "user_prompt",
                "value": "用户问题：{{#input_1.user_input#}}"
              },
              {
                "key": "output_user",
                "value": false
              },
              {
                "key": "image_prompt",
                "value": []
              },
              {
                "key": "chat_history_flag",
                "value": {
                  "value": 0
                }
              },
              {
                "key": "context_inputs",
                "value": [
                  {
                    "type": "ref",
                    "value": "schema_linking_1.linked_context",
                    "label": "Linked Schema Context"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    {
      "id": "output_parser_1",
      "type": "output_parser",
      "data": {
        "id": "output_parser_1",
        "type": "output_parser",
        "name": "解析SQL",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "parser_type",
                "value": "json"
              },
              {
                "key": "text_input",
                "value": [
                  "llm_1.output"
                ]
              },
              {
                "key": "strict",
                "value": true
              },
              {
                "key": "schema",
                "value": [
                  {
                    "key": "sql",
                    "required": true
                  },
                  {
                    "key": "summary",
                    "default": ""
                  }
                ]
              },
              {
                "key": "output",
                "value": [
                  {
                    "key": "result"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    {
      "id": "sql_executor_1",
      "type": "sql_executor",
      "data": {
        "id": "sql_executor_1",
        "type": "sql_executor",
        "name": "执行SQL",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "database_id",
                "value": {
                  "value": [
                    {
                      "key": "DATABASE_RESOURCE_ID",
                      "resource_type": "space_table"
                    }
                  ]
                }
              },
              {
                "key": "sql_input",
                "value": [
                  "output_parser_1.result"
                ]
              },
              {
                "key": "sql_key",
                "value": "sql"
              },
              {
                "key": "output",
                "value": [
                  {
                    "key": "sql_result"
                  }
                ]
              }
            ]
          }
        ]
      }
    },
    {
      "id": "output_1",
      "type": "output",
      "data": {
        "id": "output_1",
        "type": "output",
        "name": "最终输出",
        "v": 2,
        "group_params": [
          {
            "name": "basic",
            "params": [
              {
                "key": "output_result",
                "value": {
                  "type": "text",
                  "value": ""
                }
              },
              {
                "key": "message",
                "value": {
                  "msg": "SQL：\n{{#output_parser_1.result.sql#}}\n\nSQL说明：\n{{#output_parser_1.result.summary#}}\n\n查询结果：\n{{#sql_executor_1.sql_result.markdown#}}",
                  "files": []
                }
              }
            ]
          }
        ]
      }
    },
    {
      "id": "end_1",
      "type": "end",
      "data": {
        "id": "end_1",
        "type": "end",
        "name": "结束",
        "v": 2,
        "group_params": []
      }
    }
  ],
  "edges": [
    {
      "id": "e_start_input",
      "source": "start_1",
      "sourceHandle": "out",
      "target": "input_1",
      "targetHandle": "in",
      "sourceType": "start",
      "targetType": "input"
    },
    {
      "id": "e_input_schema",
      "source": "input_1",
      "sourceHandle": "out",
      "target": "db_schema_retriever_1",
      "targetHandle": "in",
      "sourceType": "input",
      "targetType": "db_schema_retriever"
    },
    {
      "id": "e_schema_linking",
      "source": "db_schema_retriever_1",
      "sourceHandle": "out",
      "target": "schema_linking_1",
      "targetHandle": "in",
      "sourceType": "db_schema_retriever",
      "targetType": "schema_linking"
    },
    {
      "id": "e_linking_llm",
      "source": "schema_linking_1",
      "sourceHandle": "out",
      "target": "llm_1",
      "targetHandle": "in",
      "sourceType": "schema_linking",
      "targetType": "llm"
    },
    {
      "id": "e_llm_parser",
      "source": "llm_1",
      "sourceHandle": "out",
      "target": "output_parser_1",
      "targetHandle": "in",
      "sourceType": "llm",
      "targetType": "output_parser"
    },
    {
      "id": "e_parser_sql",
      "source": "output_parser_1",
      "sourceHandle": "out",
      "target": "sql_executor_1",
      "targetHandle": "in",
      "sourceType": "output_parser",
      "targetType": "sql_executor"
    },
    {
      "id": "e_sql_output",
      "source": "sql_executor_1",
      "sourceHandle": "out",
      "target": "output_1",
      "targetHandle": "in",
      "sourceType": "sql_executor",
      "targetType": "output"
    },
    {
      "id": "e_output_end",
      "source": "output_1",
      "sourceHandle": "out",
      "target": "end_1",
      "targetHandle": "in",
      "sourceType": "output",
      "targetType": "end"
    }
  ]
}
```

使用建议：

- 如果前端 AI 需要生成创建工作流请求，可以把这段 JSON 直接放进接口请求体里的 `data`
- 如果前端 AI 只需要生成画布内容，可以直接复用这里的 `nodes` 和 `edges`
- 这份模板优先保证“可跑通”和“变量引用清晰”，不是追求最复杂能力覆盖

## 8. 前端联调建议

### 7.1 当前应按“后端注册节点类型”维护节点面板

前端如果维护一份 DB-GPT 节点面板，请以下面的“当前项目 `type`”为准，而不是 DB-GPT 原始名称。

例如：

- 面板展示可以写“DB-GPT 数据源检索”
- 但下发的 `type` 必须是 `datasource_retriever`
- 面板展示可以写“DB-GPT Schema Linking”
- 但下发的 `type` 必须是 `schema_linking`

### 7.2 当前不要下发的类型

前端请直接在节点面板或 JSON 保存层拦掉这些类型：

- `dbgpt_trigger_http`
- `http_trigger`
- `ext_http_trigger`
- 所有 DB-GPT resource 节点
- 所有当前未迁移的 evaluator / storage / knowledge graph 节点

### 7.3 数据库节点必须按新结构传资源

前端不要再继续下发下面这种旧格式：

```json
{
  "key": "database_id",
  "value": 12
}
```

请统一改成：

```json
{
  "key": "database_id",
  "value": {
    "value": [
      {
        "key": 12,
        "resource_type": "space_table"
      }
    ]
  }
}
```

## 9. 后续如果要继续扩展

如果前端后面要接更多 DB-GPT 方向能力，建议按下面顺序推进：

1. 只接当前已注册的节点 `type`
2. 需要新增节点时，先以后端 `NodeType` / `NodeFactory` 注册为准
3. 不要先按 DB-GPT 原始 AWEL 名称直接做前端模板
4. 数据库链路统一继续走“内部表 / 外部视图”口径
