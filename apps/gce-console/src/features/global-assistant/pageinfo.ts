import type { SysMenuTreeVO } from '@/servers'
import { matchAllowedPath, normalizePath } from '@/lib/path-match'

type BreadcrumbMatch = {
  score: number
  labels: string[]
}

const sanitizeValue = (value: string) =>
  value.replace(/[\r\n;]+/g, ' ').replace(/\s+/g, ' ').trim()

const walkMenuTree = (
  nodes: SysMenuTreeVO[],
  targetPath: string,
  trail: string[],
  result: BreadcrumbMatch[]
) => {
  nodes.forEach((node) => {
    const label = (node.name || '').trim()
    const nextTrail = label ? [...trail, label] : trail
    const linkUrl = (node.linkUrl || '').trim()
    if (linkUrl) {
      const normalizedLink = normalizePath(linkUrl)
      if (matchAllowedPath(targetPath, normalizedLink)) {
        result.push({
          score: normalizedLink.length + nextTrail.length / 100,
          labels: nextTrail,
        })
      }
    }

    if (Array.isArray(node.children) && node.children.length > 0) {
      walkMenuTree(
        node.children as SysMenuTreeVO[],
        targetPath,
        nextTrail,
        result
      )
    }
  })
}

export const getBreadcrumbByPath = (
  menuTree: SysMenuTreeVO[],
  pathname: string
): string => {
  if (!Array.isArray(menuTree) || menuTree.length === 0) return ''
  const normalizedPath = normalizePath(pathname || '/')
  const candidates: BreadcrumbMatch[] = []
  walkMenuTree(menuTree, normalizedPath, [], candidates)
  if (!candidates.length) return ''
  candidates.sort((a, b) => b.score - a.score)
  return candidates[0].labels.join(' > ')
}

export const buildPageInfo = ({
  pathname,
  title,
  breadcrumb,
}: {
  pathname: string
  title?: string
  breadcrumb?: string
}) => {
  const safePath = sanitizeValue(pathname || '/')
  const safeTitle = sanitizeValue(title || '-')
  const safeBreadcrumb = sanitizeValue(breadcrumb || '-')
  return `path=${safePath}; title=${safeTitle}; breadcrumb=${safeBreadcrumb}`
}

