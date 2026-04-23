export default {
  petstore: {
    output: {
      mode: 'tags-split',
      workspace: 'src/servers',
      target: 'api/petstore.ts',
      override: {
        mutator: {
          path: 'request/request.ts',
          name: 'requestInstance',
        },
      },
    },
    input: {
      target: 'http://127.0.0.1:7860/openapi.json',
      filters: {
        mode: 'exclude',
        tags: ['default'],
      },
      converterOptions: true,
      override: {
        transformer: (inputSchema) => {
          return {
            ...inputSchema,
            paths: Object.entries(inputSchema.paths).reduce(
              (acc, [path, pathItem]) => {
                return {
                  ...acc,
                  [path]: Object.entries(pathItem).reduce(
                    (pathItemAcc, [method, methodItem]) => {
                      return {
                        ...pathItemAcc,
                        [method]: {
                          ...methodItem,
                          tags: [path.split('/')[3] || 'default'],
                        },
                      }
                    },
                    {}
                  ),
                }
              },
              {}
            ),
          }
        },
      },
    },
    hooks: {
      afterAllFilesWrite: 'npx prettier --write \"src/servers/api/**/*.ts\"',
    },
  },
  petstoreZod: {
    input: {
      target: 'http://127.0.0.1:7860/openapi.json',
      filters: {
        mode: 'exclude',
        tags: ['default'],
      },
      converterOptions: true,
      override: {
        transformer: (inputSchema) => {
          return {
            ...inputSchema,
            paths: Object.entries(inputSchema.paths).reduce(
              (acc, [path, pathItem]) => {
                return {
                  ...acc,
                  [path]: Object.entries(pathItem).reduce(
                    (pathItemAcc, [method, methodItem]) => {
                      return {
                        ...pathItemAcc,
                        [method]: {
                          ...methodItem,
                          tags: [path.split('/')[3] || 'default'],
                        },
                      }
                    },
                    {}
                  ),
                }
              },
              {}
            ),
          }
        },
      },
    },
    output: {
      workspace: 'src/servers',
      mode: 'tags-split',
      client: 'zod',
      target: 'api/petstore.ts',
      fileExtension: '.zod.ts',
    },
  },
}
