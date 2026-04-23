import { defineConfig, type Config } from 'orval'

// 服务列表
const serversList = [
  {
    name: '/atai-agent/system',
    url: '/atai-agent/system/v3/api-docs',
  },
  {
    name: '/atai-agent-training',
    url: '/atai-agent-training/v3/api-docs',
  },
  {
    name: '/atai-agent-serve',
    url: '/atai-agent-serve/v3/api-docs',
  },
]

const target = 'http://10.10.30.26:31276'

// 1. 去除 Nullable 变体的辅助函数
const stripNullable = (schema: any): any => {
  const isNullSchema = (node: any) => {
    if (!node || typeof node !== 'object') return false
    if (node.type === 'null') return true
    if (Array.isArray(node.type) && node.type.includes('null')) return true
    if (node.const === null) return true
    if (Array.isArray(node.enum) && node.enum.every((v: any) => v === null))
      return true
    return false
  }

  if (Array.isArray(schema)) {
    return schema
      .map(stripNullable)
      .filter(
        (item) => !isNullSchema(item) && item !== null && item !== undefined
      )
  }

  if (schema && typeof schema === 'object') {
    const next: Record<string, any> = {}
    Object.entries(schema).forEach(([key, value]) => {
      if (key === 'nullable' || key === 'x-nullable') return
      let cleaned = stripNullable(value)
      if (key === 'type' && Array.isArray(cleaned)) {
        cleaned = cleaned.filter((item) => item !== 'null')
        if (cleaned.length === 0) return
        if (cleaned.length === 1) cleaned = cleaned[0]
      }
      if (key === 'enum' && Array.isArray(cleaned)) {
        cleaned = cleaned.filter((item) => item !== null)
      }
      if (key === 'anyOf' || key === 'oneOf' || key === 'allOf') {
        if (Array.isArray(cleaned)) {
          cleaned = cleaned.filter((item) => !isNullSchema(item))
          if (cleaned.length === 0) return
        }
      }
      if (isNullSchema(cleaned)) return
      next[key] = cleaned
    })
    return next
  }
  return schema
}

const normalizeSchemaConstraints = (schema: any): any => {
  const numericKeys = new Set([
    'maxLength',
    'minLength',
    'maximum',
    'minimum',
    'maxItems',
    'minItems',
  ])

  const toFiniteNumber = (value: any): number | undefined => {
    const candidate = Array.isArray(value) ? value[0] : value
    if (typeof candidate === 'number' && Number.isFinite(candidate))
      return candidate
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      const parsed = Number(candidate)
      if (Number.isFinite(parsed)) return parsed
    }
    return undefined
  }

  const toPatternString = (value: any): string | undefined => {
    const candidate = Array.isArray(value) ? value[0] : value
    if (typeof candidate === 'string' && candidate.trim() !== '')
      return candidate
    return undefined
  }

  if (Array.isArray(schema)) {
    return schema.map(normalizeSchemaConstraints)
  }

  if (schema && typeof schema === 'object') {
    const next: Record<string, any> = {}

    Object.entries(schema).forEach(([key, value]) => {
      if (numericKeys.has(key)) {
        const normalized = toFiniteNumber(value)
        if (normalized !== undefined) next[key] = normalized
        return
      }

      if (key === 'pattern') {
        const normalized = toPatternString(value)
        if (normalized !== undefined) next[key] = normalized
        return
      }

      next[key] = normalizeSchemaConstraints(value)
    })

    return next
  }

  return schema
}

// 2. 自动生成 OperationId 的函数
const generateOperationId = (method: string, path: string) => {
  const cleanPath = path
    .replace(
      /\{([^}]+)\}/g,
      (match, p1) => `By${p1.charAt(0).toUpperCase() + p1.slice(1)}`
    )
    .replace(/\/api\//, '/')
    .replace(/\/v\d+\//, '/')

  const parts = cleanPath.split('/').filter(Boolean)
  const pathName = parts
    .map((part, index) => {
      const word = part.replace(/[-_]([a-z])/g, (g) => g[1].toUpperCase())
      return index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join('')

  const methodSuffix =
    method.charAt(0).toUpperCase() + method.toLowerCase().slice(1)
  return `${pathName}${methodSuffix}`
}

// 3. 核心修正逻辑：修复后端不规范的 Schema
const createFixSchema = (servicePrefix: string) => {
  return (schema: any): any => {
    const newPaths: Record<string, any> = {}

    // --- 修复 A: 解决 components/schemas 命名不规范 (包含 « » 等特殊字符) ---
    if (schema.components && schema.components.schemas) {
      const oldSchemas = schema.components.schemas
      const newSchemas: Record<string, any> = {}
      Object.keys(oldSchemas).forEach((key) => {
        // 只保留字母、数字、点、下划线、连字符
        const newKey = key.replace(/[^\w.-]/g, '_')
        newSchemas[newKey] = oldSchemas[key]
      })
      schema.components.schemas = newSchemas
    }

    // --- 修复 B: 遍历路径，修复参数定义 ---
    Object.entries(schema.paths || {}).forEach(
      ([path, pathItem]: [string, any]) => {
        const newPathItem: Record<string, any> = {}

        Object.entries(pathItem).forEach(
          ([method, methodItem]: [string, any]) => {
            if (method === 'parameters') return // 忽略根路径参数，统一在 verb 里处理

            if (!methodItem.parameters) {
              methodItem.parameters = []
            }

            // 1. 自动注入路径中缺失的参数 (解决 qaKnowledgeId can't be found)
            const pathParamMatches = path.match(/\{([^}]+)\}/g) || []
            pathParamMatches.forEach((match) => {
              const paramName = match.slice(1, -1)
              const hasParam = methodItem.parameters.some(
                (p: any) =>
                  (p.name === paramName || p.$ref?.includes(paramName)) &&
                  (p.in === 'path' || !p.in)
              )

              if (!hasParam) {
                methodItem.parameters.push({
                  name: paramName,
                  in: 'path',
                  required: true,
                  schema: { type: 'string' },
                })
              }
            })

            // 2. 修复现有参数的合法性 (解决 must have required property 'schema')
            methodItem.parameters = methodItem.parameters.map((param: any) => {
              const newParam = { ...param }

              // 如果没有指定位置，默认是 query
              if (!newParam.in) newParam.in = 'query'

              // 修复类型定义
              if (newParam.type && !newParam.schema) {
                newParam.schema = { type: newParam.type }
                delete newParam.type
              }

              // 如果完全没定义 schema, content 或 $ref，Orval 会报错，强行补一个 string
              if (!newParam.schema && !newParam.content && !newParam.$ref) {
                newParam.schema = { type: 'string' }
              }

              return newParam
            })

            // 3. 修复空的 requestBody
            if (methodItem.requestBody && !methodItem.requestBody.content) {
              delete methodItem.requestBody
            }

            // 4. 提取 Tag 和 OperationId
            const parts = path.split('/')
            let tag = parts[2]
            if (!tag || tag.startsWith('{')) tag = 'default'

            newPathItem[method] = {
              ...methodItem,
              tags: [tag],
              operationId: generateOperationId(method, path),
            }
          }
        )

        // 5. 拼接服务前缀
        const cleanPrefix = servicePrefix.replace(/\/$/, '')
        const cleanPath = path.startsWith('/') ? path : `/${path}`
        const fullPath = `${cleanPrefix}${cleanPath}`

        newPaths[fullPath] = newPathItem
      }
    )

    return normalizeSchemaConstraints(
      stripNullable({
        ...schema,
        paths: newPaths,
      })
    )
  }
}

const toCamelCase = (str: string) => {
  return str
    .replace(/^\//, '')
    .replace(/[-/]([a-z])/g, (g) => g[1].toUpperCase())
}

// 动态构建配置
const configObj: Config = {}

serversList.forEach((server) => {
  const projectKey = toCamelCase(server.name)
  const outputDir = `api${server.name}`
  const targetUrl = `${target}${server.url}`

  // API 生成配置
  configObj[projectKey] = {
    output: {
      mode: 'tags-split',
      workspace: 'src/servers',
      target: outputDir,
      override: {
        mutator: {
          path: 'request/request.ts',
          name: 'requestInstance',
        },
      },
    },
    input: {
      target: targetUrl,
      validation: false,
      converterOptions: true,
      override: {
        transformer: createFixSchema(server.name),
      },
    },
    hooks: {
      afterAllFilesWrite: 'npx prettier --write "src/servers/api/**/*.ts"',
    },
  }

  // Zod 生成配置
  configObj[`${projectKey}Zod`] = {
    input: {
      target: targetUrl,
      validation: false,
      converterOptions: true,
      override: {
        transformer: createFixSchema(server.name),
      },
    },
    output: {
      workspace: 'src/servers',
      mode: 'tags-split',
      client: 'zod',
      target: outputDir,
      fileExtension: '.zod.ts',
      schemas: `${outputDir}/${projectKey}.schemas.zod.ts`,
    },
  }
})

export default defineConfig(configObj)
