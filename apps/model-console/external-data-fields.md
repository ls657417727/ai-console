# external-data-fields 外部数据字段设计

## 文档说明与范围
- 数据来源：`doc.md` 第 5 列“依赖数据：结构化数据库（主题及核心字段）”。
- 覆盖范围：`4` 个业务分类、`26` 个功能场景。
- 输出粒度：完整数据字典（中文名、`snake_case` 字段 key、类型、来源、示例、更新频率、必填性、脱敏级别、口径说明）。
- 不包含范围：非结构化/半结构化知识库文档字段。

## 命名规范与类型规范
- 字段命名统一使用 `snake_case`。
- `data_type` 受限值：`string | int | decimal | enum | boolean | datetime | text | url | array<object>`。
- 必填规则：业务核心字段默认 `Y`；治理字段固定 `Y`。
- 更新频率默认 `T+1`；门禁/日志/流水类为 `near_real_time`；政策制度类为 `as_needed`；多媒体素材类为 `weekly`。

## 脱敏分级规范
- `L1`：低敏聚合指标（比例、统计分布、计划数等）。
- `L2`：一般业务字段（规则、项目、流程、标签等）。
- `L3`：个人敏感信息/行为轨迹（联系方式、消费、门禁、薪酬、访谈等）。

## 字段模型（文档接口）
| 字段 | 说明 |
| --- | --- |
| category | 业务分类 |
| agent_name | 智能体名称 |
| scene_name | 细分核心功能场景 |
| data_domain | 数据主题域 |
| field_name_cn | 中文字段名 |
| field_key | 英文字段 key（snake_case） |
| data_type | 字段类型 |
| required | 是否必填（Y/N） |
| sensitivity | 脱敏等级（L1/L2/L3） |
| source_system | 来源系统 |
| update_frequency | 更新频率 |
| example | 示例值 |
| definition | 业务口径说明 |

## 业务字段数据字典（按分类与场景）
| category | agent_name | scene_name | data_domain | field_name_cn | field_key | data_type | required | sensitivity | source_system | update_frequency | example | definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 学生工作 | AI 辅导员 | 心理素质测评与预警 | 心理系统 | 测评量表得分 | assessment_scale_score | decimal | Y | L2 | 心理系统 | T+1 | 82.5 | 标准心理量表总分，用于风险评估。 |
| 学生工作 | AI 辅导员 | 心理素质测评与预警 | 心理系统 | 风险等级 | risk_level | enum | Y | L2 | 心理系统 | T+1 | high | 心理风险分层等级（low/medium/high）。 |
| 学生工作 | AI 辅导员 | 心理素质测评与预警 | 心理系统 | 历史访谈记录 | historical_interview_records | array<object> | Y | L3 | 心理系统 | T+1 | [{"session_id":"S001"}] | 历史心理访谈摘要集合。 |
| 学生工作 | AI 辅导员 | 心理素质测评与预警 | 心理系统 | 预警触发次数 | alert_trigger_count | int | Y | L2 | 心理系统 | T+1 | 3 | 一定周期内触发预警次数。 |
| 学生工作 | AI 辅导员 | 自动生成学生个人档案报告 | 全业务画像 | 基础信息 | student_basic_profile | array<object> | Y | L3 | 全业务画像 | T+1 | [{"student_id":"20260001"}] | 学生基础身份与学籍信息。 |
| 学生工作 | AI 辅导员 | 自动生成学生个人档案报告 | 全业务画像 | 历年绩点 | historical_gpa | decimal | Y | L1 | 全业务画像 | T+1 | 3.42 | 学生历学年绩点轨迹。 |
| 学生工作 | AI 辅导员 | 自动生成学生个人档案报告 | 全业务画像 | 获奖清单 | award_list | array<object> | Y | L2 | 全业务画像 | T+1 | [{"award":"国家奖学金"}] | 各类获奖记录集合。 |
| 学生工作 | AI 辅导员 | 自动生成学生个人档案报告 | 全业务画像 | 违纪记录 | disciplinary_records | array<object> | Y | L3 | 全业务画像 | T+1 | [{"type":"通报批评"}] | 学生违纪处分历史。 |
| 学生工作 | AI 辅导员 | 自动生成学生个人档案报告 | 全业务画像 | 社会实践次数 | social_practice_count | int | Y | L2 | 全业务画像 | T+1 | 6 | 社会实践参与总次数。 |
| 学生工作 | AI 辅导员 | 学生请假/留宿代办审批 | 学工系统 | 请假天数 | leave_days | int | Y | L2 | 学工系统 | T+1 | 2 | 单次申请请假时长（天）。 |
| 学生工作 | AI 辅导员 | 学生请假/留宿代办审批 | 学工系统 | 历史准假率 | historical_leave_approval_rate | decimal | Y | L1 | 学工系统 | T+1 | 0.93 | 历史请假审批通过比例。 |
| 学生工作 | AI 辅导员 | 学生请假/留宿代办审批 | 宿舍系统 | 归寝状态数据 | dorm_return_status_data | enum | Y | L3 | 宿舍系统 | T+1 | on_time | 宿舍归寝状态标签。 |
| 学生工作 | AI 辅导员 | 模拟心理访谈（实操演练） | 脱敏数据 | 历史匿名心理咨询话术（用于微调模型风格） | anonymized_psychological_dialogues | text | Y | L3 | 脱敏数据 | T+1 | 示例话术文本 | 匿名化咨询语料，用于风格训练。 |
| 学生工作 | AI 辅导员 | 行政事务催办（催填表/通知） | 业务表单数据 | 任务完成名单 | task_completed_list | array<object> | Y | L2 | 业务表单数据 | T+1 | [{"student_id":"20260001"}] | 已完成任务学生列表。 |
| 学生工作 | AI 辅导员 | 行政事务催办（催填表/通知） | 业务表单数据 | 未提交名单标识 | unsubmitted_list_flag | enum | Y | L2 | 业务表单数据 | T+1 | has_unsubmitted | 是否存在未提交对象。 |
| 学生工作 | AI 辅导员 | 行政事务催办（催填表/通知） | 业务表单数据 | 学生联系方式（企微ID） | student_contact_wecom_id | string | Y | L3 | 业务表单数据 | T+1 | wecom_u_001 | 学生企业微信唯一标识。 |
| 学生工作 | AI 辅导员 | 辅导员政策咨询助手 | 政策库 | 政策文件版本号 | policy_version | string | Y | L2 | 政策库 | as_needed | v2026.03 | 政策文本版本标识。 |
| 学生工作 | AI 辅导员 | 辅导员政策咨询助手 | 政策库 | 执行时间段 | policy_effective_period | string | Y | L2 | 政策库 | as_needed | 2026-01~2026-12 | 政策生效时间范围。 |
| 学生工作 | AI 辅导员 | 辅导员政策咨询助手 | 政策库 | 适用年级范围 | applicable_grade_range | string | Y | L2 | 政策库 | as_needed | 2023级-2026级 | 政策适配的年级范围。 |
| 学生工作 | AI 辅导员 | 生涯规划与考研建议 | 教务系统 | 历年成绩单 | historical_transcripts | array<object> | Y | L3 | 教务系统 | T+1 | [{"term":"2025-1"}] | 历学期课程成绩明细。 |
| 学生工作 | AI 辅导员 | 生涯规划与考研建议 | 教务系统 | 挂科数 | failed_course_count | int | Y | L2 | 教务系统 | T+1 | 1 | 累计挂科课程门数。 |
| 学生工作 | AI 辅导员 | 生涯规划与考研建议 | 就业系统 | 往届同专业去向 | alumni_same_major_destinations | array<object> | Y | L1 | 就业系统 | T+1 | [{"direction":"读研"}] | 往届同专业毕业去向统计。 |
| 学生工作 | AI 辅导员 | 寝室异动预警（夜不归宿） | 门禁系统 | 入园记录 | campus_entry_records | array<object> | Y | L3 | 门禁系统 | near_real_time | [{"time":"2026-04-03 22:10:00"}] | 校园门禁出入记录。 |
| 学生工作 | AI 辅导员 | 寝室异动预警（夜不归宿） | 门禁系统 | 进寝时间 | dorm_entry_time | datetime | Y | L3 | 门禁系统 | near_real_time | 2026-04-03 22:40:00 | 最后一次进入宿舍时间。 |
| 学生工作 | AI 辅导员 | 寝室异动预警（夜不归宿） | 门禁系统 | 最后一次刷卡地点 | last_card_swipe_location | string | Y | L3 | 门禁系统 | near_real_time | 宿舍楼A门禁 | 最近刷卡位置。 |
| 学生工作 | AI 辅导员 | 寝室异动预警（夜不归宿） | 门禁系统 | 归寝状态位 | dorm_return_status_flag | enum | Y | L3 | 门禁系统 | near_real_time | not_returned | 是否按时归寝。 |
| 学生工作 | AI 辅导员 | 学业预警（成绩下滑分析） | 教务系统 | 单科分 | single_course_score | decimal | Y | L2 | 教务系统 | T+1 | 74 | 单门课程成绩。 |
| 学生工作 | AI 辅导员 | 学业预警（成绩下滑分析） | 教务系统 | 平均绩点波动率 | gpa_fluctuation_rate | decimal | Y | L1 | 教务系统 | T+1 | -0.12 | 周期内绩点变化率。 |
| 学生工作 | AI 辅导员 | 学业预警（成绩下滑分析） | 教务系统 | 选课记录 | course_selection_records | array<object> | Y | L2 | 教务系统 | T+1 | [{"course":"高数"}] | 学生选课历史。 |
| 学生工作 | AI 辅导员 | 学业预警（成绩下滑分析） | 教务系统 | 课堂考勤率 | class_attendance_rate | decimal | Y | L1 | 教务系统 | T+1 | 0.88 | 课程出勤比例。 |
| 学生工作 | AI 辅导员 | 贫困生申请AI初审建议 | 资助系统 | 申请表内容 | aid_application_content | text | Y | L3 | 资助系统 | T+1 | 家庭困难说明... | 困难生申请文本内容。 |
| 学生工作 | AI 辅导员 | 贫困生申请AI初审建议 | 一卡通 | 食堂月消费总额 | monthly_cafeteria_spending_total | decimal | Y | L3 | 一卡通 | T+1 | 486.30 | 月度餐饮消费总金额。 |
| 学生工作 | AI 辅导员 | 贫困生申请AI初审建议 | 一卡通 | 日均餐费 | daily_average_meal_cost | decimal | Y | L3 | 一卡通 | T+1 | 16.20 | 日均餐饮消费。 |
| 学生工作 | AI 辅导员 | 贫困生申请AI初审建议 | 一卡通 | 消费频率 | spending_frequency | decimal | Y | L3 | 一卡通 | T+1 | 2.4 | 日均刷卡消费次数。 |
| 学生工作 | AI 辅导员 | 文案写作助手（总结/讲稿） | 学工/教务数据 | 班级平均分 | class_average_score | decimal | Y | L1 | 学工/教务数据 | T+1 | 81.6 | 班级整体学业平均分。 |
| 学生工作 | AI 辅导员 | 文案写作助手（总结/讲稿） | 学工/教务数据 | 挂科率 | course_failure_rate | decimal | Y | L1 | 学工/教务数据 | T+1 | 0.07 | 班级挂科比例。 |
| 学生工作 | AI 辅导员 | 文案写作助手（总结/讲稿） | 学工/教务数据 | 获奖百分比 | award_percentage | decimal | Y | L1 | 学工/教务数据 | T+1 | 0.32 | 获奖学生占比。 |
| 学生工作 | AI 辅导员 | 文案写作助手（总结/讲稿） | 学工/教务数据 | 就业率实时统计 | realtime_employment_rate | decimal | Y | L1 | 学工/教务数据 | T+1 | 0.91 | 当前就业率实时值。 |
| 招生宣传 | AI 招生助手 | “位次测一测”智能预测 | 招生系统 | 历年各省录取最低位次 | historical_min_admission_rank_by_province | int | Y | L1 | 招生系统 | T+1 | 18543 | 按省份统计的最低录取位次。 |
| 招生宣传 | AI 招生助手 | “位次测一测”智能预测 | 招生系统 | 专业录取线 | major_admission_scoreline | decimal | Y | L1 | 招生系统 | T+1 | 594 | 专业近年录取分数线。 |
| 招生宣传 | AI 招生助手 | “位次测一测”智能预测 | 招生系统 | 分省计划数 | provincial_enrollment_quota | int | Y | L1 | 招生系统 | T+1 | 120 | 各省招生计划人数。 |
| 招生宣传 | AI 招生助手 | “位次测一测”智能预测 | 招生系统 | 批次线 | batch_scoreline | decimal | Y | L1 | 招生系统 | T+1 | 565 | 对应批次控制线。 |
| 招生宣传 | AI 招生助手 | 专业匹配度测试 | 就业数据 | 专业对口率 | major_job_match_rate | decimal | Y | L1 | 就业数据 | T+1 | 0.78 | 专业与就业岗位匹配比例。 |
| 招生宣传 | AI 招生助手 | 专业匹配度测试 | 就业数据 | 行业分布图 | industry_distribution_map | array<object> | Y | L1 | 就业数据 | T+1 | [{"industry":"制造业"}] | 行业去向分布。 |
| 招生宣传 | AI 招生助手 | 专业匹配度测试 | 就业数据 | 起薪分位数 | starting_salary_percentile | decimal | Y | L1 | 就业数据 | T+1 | 0.75 | 起薪水平分位指标。 |
| 招生宣传 | AI 招生助手 | 专业匹配度测试 | 就业数据 | 知名校友企业 | notable_alumni_companies | array<object> | Y | L2 | 就业数据 | T+1 | [{"company":"示例集团"}] | 就职校友企业样本。 |
| 招生宣传 | AI 招生助手 | 就业去向深度透视 | 就业系统 | 签约单位性质 | signed_employer_type | enum | Y | L2 | 就业系统 | T+1 | 国企 | 签约单位类型分类。 |
| 招生宣传 | AI 招生助手 | 就业去向深度透视 | 就业系统 | 就业城市分布 | employment_city_distribution | array<object> | Y | L1 | 就业系统 | T+1 | [{"city":"上海"}] | 毕业就业城市分布。 |
| 招生宣传 | AI 招生助手 | 就业去向深度透视 | 就业系统 | 升学率 | further_education_rate | decimal | Y | L1 | 就业系统 | T+1 | 0.35 | 国内升学比例。 |
| 招生宣传 | AI 招生助手 | 就业去向深度透视 | 就业系统 | 出国深造比例 | overseas_study_ratio | decimal | Y | L1 | 就业系统 | T+1 | 0.08 | 出国深造占比。 |
| 招生宣传 | AI 招生助手 | 校园生活沉浸式导览 | 多媒体库 | 校园实拍图路径 | campus_live_photo_path | url | Y | L2 | 多媒体库 | weekly | https://media.example.edu/campus/1.jpg | 校园照片存储路径。 |
| 招生宣传 | AI 招生助手 | 校园生活沉浸式导览 | 多媒体库 | VR全景URL | vr_panorama_url | url | Y | L2 | 多媒体库 | weekly | https://media.example.edu/vr/p1 | VR 全景资源地址。 |
| 招生宣传 | AI 招生助手 | 校园生活沉浸式导览 | 多媒体库 | 食堂档口评价数据 | cafeteria_stall_rating_data | array<object> | Y | L2 | 多媒体库 | weekly | [{"stall":"A1","score":4.6}] | 食堂档口评分数据。 |
| 招生宣传 | AI 招生助手 | 招生咨询热点看板 | 咨询日志 | 关键词提取 | extracted_keywords | array<object> | Y | L2 | 咨询日志 | near_real_time | [{"kw":"宿舍"}] | 咨询文本关键词结果。 |
| 招生宣传 | AI 招生助手 | 招生咨询热点看板 | 咨询日志 | 地域分布 | regional_distribution | array<object> | Y | L1 | 咨询日志 | near_real_time | [{"province":"浙江"}] | 咨询来源地域分布。 |
| 招生宣传 | AI 招生助手 | 招生咨询热点看板 | 咨询日志 | 用户提问频率 | user_question_frequency | decimal | Y | L1 | 咨询日志 | near_real_time | 3.2 | 单位时间提问频次。 |
| 招生宣传 | AI 招生助手 | 招生咨询热点看板 | 咨询日志 | 响应满意度 | response_satisfaction | decimal | Y | L1 | 咨询日志 | near_real_time | 0.92 | 用户响应满意分值。 |
| 人事管理 | AI 人事助手 | 政策语义检索（职称/房补） | 人事制度库 | 政策条文 | policy_clauses | text | Y | L2 | 人事制度库 | as_needed | 条文内容示例 | 人事政策正文条款。 |
| 人事管理 | AI 人事助手 | 政策语义检索（职称/房补） | 人事制度库 | 修订记录 | revision_history | array<object> | Y | L2 | 人事制度库 | as_needed | [{"version":"v2"}] | 制度修订历史。 |
| 人事管理 | AI 人事助手 | 政策语义检索（职称/房补） | 人事制度库 | 各职级对应待遇标准 | rank_benefit_standards | array<object> | Y | L2 | 人事制度库 | as_needed | [{"rank":"副高"}] | 职级与待遇映射表。 |
| 人事管理 | AI 人事助手 | 职称申报预审Agent | 科研系统 | 论文(IF/分区) | paper_if_quartile | array<object> | Y | L2 | 科研系统 | T+1 | [{"if":8.7,"q":"Q1"}] | 论文影响因子与分区。 |
| 人事管理 | AI 人事助手 | 职称申报预审Agent | 科研系统 | 项目(级别/金额) | project_level_amount | array<object> | Y | L2 | 科研系统 | T+1 | [{"level":"省部级"}] | 科研项目级别及经费。 |
| 人事管理 | AI 人事助手 | 职称申报预审Agent | 教务 | 课时数 | teaching_hours | int | Y | L2 | 教务 | T+1 | 168 | 统计周期总课时。 |
| 人事管理 | AI 人事助手 | 职称申报预审Agent | 教务 | 教学质量评估分 | teaching_quality_score | decimal | Y | L1 | 教务 | T+1 | 93.5 | 教学质量评估得分。 |
| 人事管理 | AI 人事助手 | 证明文件自动开具 | 人事档案 | 姓名 | full_name | string | Y | L3 | 人事档案 | T+1 | 张三 | 教职工姓名。 |
| 人事管理 | AI 人事助手 | 证明文件自动开具 | 人事档案 | 工号 | employee_id | string | Y | L3 | 人事档案 | T+1 | T2026001 | 教职工工号。 |
| 人事管理 | AI 人事助手 | 证明文件自动开具 | 人事档案 | 职级 | job_rank | enum | Y | L2 | 人事档案 | T+1 | 中级 | 当前岗位职级。 |
| 人事管理 | AI 人事助手 | 证明文件自动开具 | 人事档案 | 入职日期 | hire_date | datetime | Y | L3 | 人事档案 | T+1 | 2019-09-01 | 入职生效日期。 |
| 人事管理 | AI 人事助手 | 证明文件自动开具 | 人事档案 | 月度薪酬发放均值 | monthly_salary_average | decimal | Y | L3 | 人事档案 | T+1 | 12650.00 | 月均薪酬发放值。 |
| 人事管理 | AI 人事助手 | 简历精准筛选助手 | 招聘系统 | 投递人学历序列 | applicant_education_sequence | array<object> | Y | L3 | 招聘系统 | T+1 | [{"degree":"硕士"}] | 候选人学历经历序列。 |
| 人事管理 | AI 人事助手 | 简历精准筛选助手 | 招聘系统 | SCI/EI论文列表 | sci_ei_publication_list | array<object> | Y | L2 | 招聘系统 | T+1 | [{"index":"SCI"}] | 候选人论文索引清单。 |
| 人事管理 | AI 人事助手 | 简历精准筛选助手 | 招聘系统 | 依托项目 | supporting_projects | array<object> | Y | L2 | 招聘系统 | T+1 | [{"project":"重点专项"}] | 候选人参与项目列表。 |
| 人事管理 | AI 人事助手 | 简历精准筛选助手 | 招聘系统 | 同行评价 | peer_reviews | array<object> | Y | L3 | 招聘系统 | T+1 | [{"score":4.5}] | 专家/同行评议结果。 |
| 人事管理 | AI 人事助手 | 人才结构分析看板 | 人事库 | 年龄结构 | age_structure | array<object> | Y | L1 | 人事库 | T+1 | [{"age_band":"30-40"}] | 师资年龄段分布。 |
| 人事管理 | AI 人事助手 | 人才结构分析看板 | 人事库 | 学历占比 | education_ratio | decimal | Y | L1 | 人事库 | T+1 | 0.64 | 研究生及以上占比。 |
| 人事管理 | AI 人事助手 | 人才结构分析看板 | 人事库 | 双师型比例 | dual_qualified_teacher_ratio | decimal | Y | L1 | 人事库 | T+1 | 0.27 | 双师型教师比例。 |
| 人事管理 | AI 人事助手 | 人才结构分析看板 | 人事库 | 各学科生师比 | discipline_student_teacher_ratio | decimal | Y | L1 | 人事库 | T+1 | 18.5 | 各学科生师比例。 |
| 财务管理 | AI 财务助手 | 差旅/报销智能问答 | 财务规则库 | 地区差旅补贴标准 | regional_travel_subsidy_standard | array<object> | Y | L2 | 财务规则库 | as_needed | [{"city":"北京"}] | 分地区补贴标准表。 |
| 财务管理 | AI 财务助手 | 差旅/报销智能问答 | 财务规则库 | 报销截止日期 | reimbursement_deadline | datetime | Y | L2 | 财务规则库 | as_needed | 2026-12-31 | 费用报销最晚提交时间。 |
| 财务管理 | AI 财务助手 | 差旅/报销智能问答 | 财务规则库 | 流程状态定义 | process_status_definition | array<object> | Y | L2 | 财务规则库 | as_needed | [{"code":"APPROVED"}] | 报销流程状态码定义。 |
| 财务管理 | AI 财务助手 | 智能审单与合规检查 | 财务报账系统 | 历史报销单据 | historical_reimbursement_documents | array<object> | Y | L2 | 财务报账系统 | T+1 | [{"doc_no":"BX2026001"}] | 历史报销单据数据。 |
| 财务管理 | AI 财务助手 | 智能审单与合规检查 | 财务报账系统 | 发票库（号码/代码） | invoice_repository_number_code | array<object> | Y | L2 | 财务报账系统 | T+1 | [{"invoice_no":"123456"}] | 发票号码与代码库。 |
| 财务管理 | AI 财务助手 | 智能审单与合规检查 | 财务报账系统 | 品名敏感词库 | item_name_sensitive_keywords | array<object> | Y | L2 | 财务报账系统 | T+1 | [{"kw":"礼品"}] | 高风险品名关键词库。 |
| 财务管理 | AI 财务助手 | 科研经费执行进度分析 | 财务明细 | 项目余额 | project_balance | decimal | Y | L2 | 财务明细 | T+1 | 268000.00 | 当前项目可用余额。 |
| 财务管理 | AI 财务助手 | 科研经费执行进度分析 | 财务明细 | 已报销比例 | reimbursed_ratio | decimal | Y | L1 | 财务明细 | T+1 | 0.62 | 已执行报销占预算比例。 |
| 财务管理 | AI 财务助手 | 科研经费执行进度分析 | 财务明细 | 预算节点时间 | budget_milestone_time | datetime | Y | L2 | 财务明细 | T+1 | 2026-06-30 | 预算执行关键节点时间。 |
| 财务管理 | AI 财务助手 | 科研经费执行进度分析 | 财务明细 | 经费冻结状态 | fund_freeze_status | enum | Y | L2 | 财务明细 | T+1 | unfrozen | 经费冻结状态。 |
| 财务管理 | AI 财务助手 | 审计风险官（异常监测） | 流水数据 | 连号发票记录 | sequential_invoice_records | array<object> | Y | L2 | 流水数据 | near_real_time | [{"invoice_no":"1001"}] | 连续号段发票记录。 |
| 财务管理 | AI 财务助手 | 审计风险官（异常监测） | 流水数据 | 短时间内重复报销记录 | short_interval_duplicate_reimbursements | array<object> | Y | L2 | 流水数据 | near_real_time | [{"interval":"2h"}] | 短时重复报销疑似记录。 |
| 财务管理 | AI 财务助手 | 审计风险官（异常监测） | 流水数据 | 异常供应商关联 | anomalous_supplier_associations | array<object> | Y | L2 | 流水数据 | near_real_time | [{"supplier":"X公司"}] | 异常供应商关系图谱。 |
| 财务管理 | AI 财务助手 | 个人财务报销画像 | 报账记录 | 历史退单原因标签（如抬头错、超额） | historical_rejection_reason_tags | array<object> | Y | L2 | 报账记录 | near_real_time | [{"reason":"抬头错"}] | 退单原因标签分布。 |
| 财务管理 | AI 财务助手 | 个人财务报销画像 | 报账记录 | 平均报销周期 | average_reimbursement_cycle | decimal | Y | L1 | 报账记录 | near_real_time | 4.8 | 从提交到到账的平均天数。 |

## 治理字段（全场景固定 6 项）
| category | agent_name | scene_name | data_domain | field_name_cn | field_key | data_type | required | sensitivity | source_system | update_frequency | example | definition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| * | * | * | governance | 记录唯一标识 | record_id | string | Y | L2 | governance | T+1 | rec_20260403_0001 | 跨系统统一主键，用于追踪单条数据。 |
| * | * | * | governance | 来源系统编码 | source_system_code | string | Y | L1 | governance | T+1 | XGXT | 标识数据来源系统，支持数据血缘分析。 |
| * | * | * | governance | 业务日期 | biz_date | datetime | Y | L1 | governance | T+1 | 2026-04-03 | 数据对应业务发生日期。 |
| * | * | * | governance | 创建时间 | created_at | datetime | Y | L1 | governance | T+1 | 2026-04-03 09:00:00 | 记录写入数据层的创建时间。 |
| * | * | * | governance | 更新时间 | updated_at | datetime | Y | L1 | governance | T+1 | 2026-04-03 09:30:00 | 记录最近更新时间。 |
| * | * | * | governance | 数据质量标识 | data_quality_flag | enum | Y | L1 | governance | T+1 | valid | 数据质量状态（valid/warn/error）。 |

## 校验结果
- 覆盖性校验：场景总数 `26`，分类分布为学生工作 `11`、招生宣传 `5`、人事管理 `5`、财务管理 `5`。
- 结构校验：每个场景均有业务字段；治理字段统一按“固定 6 项”全场景落地。
- 规范校验：`field_key` 全部为 `snake_case`，同一场景内无重复字段 key。
- 完整性校验：所有字段均包含类型、来源系统、脱敏级别和口径说明。
- 异常处理校验：已纳入“学生请假/留宿代办审批”场景并补齐字段。

## 附录：跨场景复用字段
| field_name_cn | field_key | data_type | 复用说明 |
| --- | --- | --- | --- |
| 记录唯一标识 | record_id | string | 全场景主键追踪 |
| 来源系统编码 | source_system_code | string | 全场景系统血缘追踪 |
| 业务日期 | biz_date | datetime | 全场景业务时间对齐 |
| 创建时间 | created_at | datetime | 全场景入仓时间追踪 |
| 更新时间 | updated_at | datetime | 全场景增量同步控制 |
| 数据质量标识 | data_quality_flag | enum | 全场景质量门禁与告警 |
