import accessIcon from '@/assets/db-icons/access.png'
import cassandraIcon from '@/assets/db-icons/cassandra.svg'
import clickhouseIcon from '@/assets/db-icons/clickhouse.svg'
import couchbaseIcon from '@/assets/db-icons/couchbase.svg'
import db2Icon from '@/assets/db-icons/db2.png'
import dorisIcon from '@/assets/db-icons/doris.svg'
import duckdbIcon from '@/assets/db-icons/duckdb.svg'
import gaussdbIcon from '@/assets/db-icons/gaussdb.svg'
import hbaseIcon from '@/assets/db-icons/hbase.svg'
import hiveIcon from '@/assets/db-icons/hive.svg'
import mongodbIcon from '@/assets/db-icons/mongodb.svg'
import mssqlIcon from '@/assets/db-icons/mssql.svg'
import mysqlIcon from '@/assets/db-icons/mysql.svg'
import neo4jIcon from '@/assets/db-icons/neo4j.svg'
import oceanbaseIcon from '@/assets/db-icons/oceanbase.svg'
import opengaussIcon from '@/assets/db-icons/opengauss.ico'
import oracleIcon from '@/assets/db-icons/oracle.svg'
import postgresqlIcon from '@/assets/db-icons/postgresql.svg'
import redisIcon from '@/assets/db-icons/redis.svg'
import sparkIcon from '@/assets/db-icons/spark.svg'
import sqliteIcon from '@/assets/db-icons/sqlite.svg'
import starrocksIcon from '@/assets/db-icons/starrocks.ico'
import tugraphIcon from '@/assets/db-icons/tugraph.svg'
import verticaIcon from '@/assets/db-icons/vertica.svg'
import otherIcon from '@/assets/svgs/other.svg'

const DB_ICON_MAP: Record<string, string> = {
  mysql: mysqlIcon,
  postgresql: postgresqlIcon,
  clickhouse: clickhouseIcon,
  oracle: oracleIcon,
  mssql: mssqlIcon,
  sqlite: sqliteIcon,
  duckdb: duckdbIcon,
  mongodb: mongodbIcon,
  redis: redisIcon,
  spark: sparkIcon,
  hive: hiveIcon,
  starrocks: starrocksIcon,
  doris: dorisIcon,
  oceanbase: oceanbaseIcon,
  opengauss: opengaussIcon,
  gaussdb: gaussdbIcon,
  db2: db2Icon,
  vertica: verticaIcon,
  tugraph: tugraphIcon,
  neo4j: neo4jIcon,
  hbase: hbaseIcon,
  cassandra: cassandraIcon,
  couchbase: couchbaseIcon,
  access: accessIcon,
  other: otherIcon,
}

const DB_ICON_ALIAS_MAP: Record<string, string> = {
  mysql: 'mysql',
  mysql57: 'mysql',
  postgresql: 'postgresql',
  postgresql16: 'postgresql',
  postgres: 'postgresql',
  pgsql: 'postgresql',
  clickhouse: 'clickhouse',
  oracle: 'oracle',
  mssql: 'mssql',
  sqlserver: 'mssql',
  microsoftsqlserver: 'mssql',
  sqlite: 'sqlite',
  duckdb: 'duckdb',
  mongodb: 'mongodb',
  mongo: 'mongodb',
  redis: 'redis',
  apachespark: 'spark',
  spark: 'spark',
  apachehive: 'hive',
  hive: 'hive',
  starrocks: 'starrocks',
  apachedoris: 'doris',
  doris: 'doris',
  oceanbase: 'oceanbase',
  opengauss: 'opengauss',
  gaussdb: 'gaussdb',
  db2: 'db2',
  ibmdb2: 'db2',
  vertica: 'vertica',
  tugraph: 'tugraph',
  neo4j: 'neo4j',
  apachehbase: 'hbase',
  hbase: 'hbase',
  apachecassandra: 'cassandra',
  cassandra: 'cassandra',
  couchbase: 'couchbase',
  access: 'access',
  microsoftaccess: 'access',
}

export const normalizeDatabaseIconKey = (value?: string): string => {
  const normalized = (value || '')
    .trim()
    .toLowerCase()
    .replace(/["'`]/g, '')
    .replace(/[^a-z0-9]/g, '')
  if (!normalized) return 'other'
  const mapped = DB_ICON_ALIAS_MAP[normalized] ?? normalized
  return DB_ICON_MAP[mapped] ? mapped : 'other'
}

export const resolveDatabaseIconSrc = (value?: string): string => {
  const key = normalizeDatabaseIconKey(value)
  return DB_ICON_MAP[key] || DB_ICON_MAP.other
}

