import mysqlIcon from '@/assets/imgs/mysql.png'
import oracleIcon from '@/assets/imgs/oracle.png'
import postgresqlIcon from '@/assets/imgs/postgresql.png'
import sqlserverIcon from '@/assets/imgs/sqlserver.png'
import type { ConfigurableParam } from './types'

// --- 通用参数模板 ---

const hostParam = (required = true): ConfigurableParam => ({
  param_name: 'host',
  param_type: 'string',
  label: 'host',
  default_value: '',
  description: 'dbParam.hostDesc',
  required,
})

const portParam = (
  defaultPort: number,
  required = true
): ConfigurableParam => ({
  param_name: 'port',
  param_type: 'int',
  label: 'port',
  default_value: defaultPort,
  description: 'dbParam.portDesc',
  required,
})

const userParam = (defaultUser = '', required = true): ConfigurableParam => ({
  param_name: 'user',
  param_type: 'string',
  label: 'user',
  default_value: defaultUser,
  description: 'dbParam.userDesc',
  required,
})

const passwordParam = (required = false): ConfigurableParam => ({
  param_name: 'password',
  param_type: 'string',
  label: 'password',
  default_value: '',
  description: 'dbParam.passwordDesc',
  required,
  is_password: true,
})

const databaseParam = (required = true): ConfigurableParam => ({
  param_name: 'database',
  param_type: 'string',
  label: 'database',
  default_value: '',
  description: 'dbParam.databaseDesc',
  required,
})

const driverParam = (defaultDriver: string): ConfigurableParam => ({
  param_name: 'driver',
  param_type: 'string',
  label: 'driver',
  default_value: defaultDriver,
  description: 'dbParam.driverDesc',
  required: false,
})

const filePathParam = (): ConfigurableParam => ({
  param_name: 'file_path',
  param_type: 'string',
  label: 'file_path',
  default_value: '',
  description: 'dbParam.filePathDesc',
  required: true,
})

// --- 标准参数组合 ---

const standardRelational = (
  port: number,
  driver: string
): ConfigurableParam[] => [
    hostParam(),
    portParam(port),
    userParam(),
    passwordParam(),
    databaseParam(),
    driverParam(driver),
  ]

const standardAnalytical = (port: number): ConfigurableParam[] => [
  hostParam(),
  portParam(port),
  userParam(),
  passwordParam(),
  databaseParam(),
]

const standardGraph = (port: number): ConfigurableParam[] => [
  hostParam(),
  portParam(port),
  userParam(),
  passwordParam(),
  databaseParam(),
]

// --- 各数据库类型参数配置 ---

export type DBTypeId = 'sqlserver'
  | 'mysql'
  | 'postgresql'
  | 'mssql'
  | 'oracle'
  | 'oceanbase'
  | 'opengauss'
  | 'gaussdb'
  | 'db2'
  | 'access'
  | 'clickhouse'
  | 'vertica'
  | 'starrocks'
  | 'doris'
  | 'spark'
  | 'hive'
  | 'sqlite'
  | 'duckdb'
  | 'mongodb'
  | 'redis'
  | 'tugraph'
  | 'neo4j'
  | 'hbase'
  | 'cassandra'
  | 'couchbase'

export type DBTypeMeta = {
  label: string
  color: string
  desc: string
  icon?: string
  isRecommended?: boolean
}

export const DB_TYPE_META: Record<DBTypeId, DBTypeMeta> = {
  sqlserver: {
    label: 'SQL Server',
    color: '#CC2927',
    desc: 'dbDesc.mssql',
    icon: sqlserverIcon,
  },
  mysql: {
    label: 'MySQL',
    color: '#00758F',
    desc: 'dbDesc.mysql',
    icon: mysqlIcon,
  },
  postgresql: {
    label: 'PostgreSQL',
    color: '#336791',
    desc: 'dbDesc.postgresql',
    icon: postgresqlIcon,
    isRecommended: true,
  },
  mssql: { label: 'MSSQL', color: '#CC2927', desc: 'dbDesc.mssql' },
  oracle: {
    label: 'Oracle',
    color: '#F80000',
    desc: 'dbDesc.oracle',
    icon: oracleIcon,
  },
  oceanbase: { label: 'OceanBase', color: '#006AFF', desc: 'dbDesc.oceanbase' },
  opengauss: { label: 'openGauss', color: '#6236FF', desc: 'dbDesc.opengauss' },
  gaussdb: { label: 'GaussDB', color: '#CF0A2C', desc: 'dbDesc.gaussdb' },
  db2: { label: 'DB2', color: '#054ADA', desc: 'dbDesc.db2' },
  access: { label: 'Access', color: '#A4373A', desc: 'dbDesc.access' },
  clickhouse: {
    label: 'ClickHouse',
    color: '#FFCC01',
    desc: 'dbDesc.clickhouse',
  },
  vertica: { label: 'Vertica', color: '#0EA5E9', desc: 'dbDesc.vertica' },
  starrocks: { label: 'StarRocks', color: '#6366F1', desc: 'dbDesc.starrocks' },
  doris: { label: 'ApacheDoris', color: '#0EA5E9', desc: 'dbDesc.doris' },
  spark: { label: 'Spark', color: '#E25A1C', desc: 'dbDesc.spark' },
  hive: { label: 'Hive', color: '#FDEE21', desc: 'dbDesc.hive' },
  sqlite: { label: 'SQLite', color: '#003B57', desc: 'dbDesc.sqlite' },
  duckdb: { label: 'DuckDB', color: '#FFC107', desc: 'dbDesc.duckdb' },
  mongodb: { label: 'MongoDB', color: '#47A248', desc: 'dbDesc.mongodb' },
  redis: { label: 'Redis', color: '#DC382D', desc: 'dbDesc.redis' },
  tugraph: { label: 'TuGraph', color: '#2563EB', desc: 'dbDesc.tugraph' },
  neo4j: { label: 'Neo4j', color: '#008CC1', desc: 'dbDesc.neo4j' },
  hbase: { label: 'HBase', color: '#C62A36', desc: 'dbDesc.hbase' },
  cassandra: { label: 'Cassandra', color: '#1287B1', desc: 'dbDesc.cassandra' },
  couchbase: { label: 'Couchbase', color: '#EA2328', desc: 'dbDesc.couchbase' },
}

export const DB_TYPE_PARAMS: Record<DBTypeId, ConfigurableParam[]> = {
  // 关系型
  mysql: standardRelational(3306, 'mysql+pymysql'),
  // mysql: standardRelational(3306, 'mysql+pymysql'),
  sqlserver: standardRelational(1433, 'mssql+pymssql'),
  postgresql: standardRelational(5432, 'postgresql+psycopg2'),
  mssql: standardRelational(1433, 'mssql+pymssql'),
  oracle: standardRelational(1521, 'oracle+cx_oracle'),
  oceanbase: standardRelational(2881, 'mysql+pymysql'),
  opengauss: standardRelational(5432, 'postgresql+psycopg2'),
  gaussdb: standardRelational(5432, 'postgresql+psycopg2'),
  db2: standardRelational(50000, 'db2+ibm_db'),
  access: [filePathParam()],

  // 分析型
  clickhouse: standardAnalytical(8123),
  vertica: standardAnalytical(5433),
  starrocks: standardAnalytical(9030),
  doris: standardAnalytical(9030),

  // 大数据
  spark: standardAnalytical(10000),
  hive: standardAnalytical(10000),

  // 嵌入式
  sqlite: [filePathParam()],
  duckdb: [filePathParam()],

  // NoSQL
  mongodb: [
    hostParam(),
    portParam(27017),
    userParam('', false),
    passwordParam(),
    databaseParam(),
  ],

  // 缓存
  redis: [
    hostParam(),
    portParam(6379),
    passwordParam(),
    {
      param_name: 'db',
      param_type: 'int',
      label: 'db',
      default_value: 0,
      description: 'dbParam.redisDbDesc',
      required: false,
    },
  ],

  // 图数据库
  tugraph: standardGraph(7687),
  neo4j: standardGraph(7687),

  // 其他
  hbase: [hostParam(), portParam(16010)],
  cassandra: [
    hostParam(),
    portParam(9042),
    userParam('', false),
    passwordParam(),
  ],
  couchbase: [
    hostParam(),
    portParam(8091),
    userParam(),
    passwordParam(),
    databaseParam(),
  ],
}

/** 数据库类型 ID 列表（展示顺序） */
export const DB_TYPE_ORDER: DBTypeId[] = [
  'mysql',
  'postgresql',
  // 'clickhouse',
  'sqlserver',
  'oracle',
  // 'mssql',
  // 'sqlite',
  // 'duckdb',
  // 'mongodb',
  // 'redis',
  // 'spark',
  // 'hive',
  // 'starrocks',
  // 'doris',
  // 'oceanbase',
  // 'opengauss',
  // 'gaussdb',
  // 'db2',
  // 'vertica',
  // 'tugraph',
  // 'neo4j',
  // 'hbase',
  // 'cassandra',
  // 'couchbase',
  // 'access',
]
