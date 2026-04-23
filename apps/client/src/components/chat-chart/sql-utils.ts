export const formatSqlForDisplay = (sql: string): string => {
  const normalized = sql.replace(/\s+/g, ' ').trim()
  if (!normalized) return ''

  const replacements: Array<[RegExp, string]> = [
    [/\bSELECT\b/gi, 'SELECT'],
    [/\bFROM\b/gi, '\nFROM'],
    [/\bWHERE\b/gi, '\nWHERE'],
    [/\bGROUP\s+BY\b/gi, '\nGROUP BY'],
    [/\bORDER\s+BY\b/gi, '\nORDER BY'],
    [/\bHAVING\b/gi, '\nHAVING'],
    [/\bLIMIT\b/gi, '\nLIMIT'],
    [/\bOFFSET\b/gi, '\nOFFSET'],
    [/\bINNER\s+JOIN\b/gi, '\nINNER JOIN'],
    [/\bLEFT\s+JOIN\b/gi, '\nLEFT JOIN'],
    [/\bRIGHT\s+JOIN\b/gi, '\nRIGHT JOIN'],
    [/\bFULL\s+JOIN\b/gi, '\nFULL JOIN'],
    [/\bJOIN\b/gi, '\nJOIN'],
    [/\bUNION\s+ALL\b/gi, '\nUNION ALL'],
    [/\bUNION\b/gi, '\nUNION'],
    [/\bVALUES\b/gi, '\nVALUES'],
    [/\bSET\b/gi, '\nSET'],
    [/\bAND\b/gi, '\n  AND'],
    [/\bOR\b/gi, '\n  OR'],
  ]

  const formatted = replacements.reduce(
    (result, [pattern, replacement]) => result.replace(pattern, replacement),
    normalized
  )

  return formatted.replace(/^\n+/, '').trim()
}
