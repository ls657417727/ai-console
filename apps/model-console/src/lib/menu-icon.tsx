import type { ComponentType } from 'react'
import * as phosphorIcons from '@phosphor-icons/react'
import { icons as lucideIcons, type LucideIcon } from 'lucide-react'
import SvgIcon from '@/components/common/svg-icon'

export type MenuIconLibrary = 'none' | 'ph' | 'lc' | 'legacy' | 'unknown'
export type PhosphorIconWeight =
  | 'thin'
  | 'light'
  | 'regular'
  | 'bold'
  | 'fill'
  | 'duotone'

export const DEFAULT_PHOSPHOR_ICON_WEIGHT: PhosphorIconWeight = 'duotone'

export const PHOSPHOR_ICON_WEIGHT_OPTIONS: {
  value: PhosphorIconWeight
  label: string
}[] = [
  { value: 'thin', label: 'Thin' },
  { value: 'light', label: 'Light' },
  { value: 'regular', label: 'Regular' },
  { value: 'bold', label: 'Bold' },
  { value: 'fill', label: 'Fill' },
  { value: 'duotone', label: 'Duotone' },
]

export type ParsedMenuIcon = {
  library: MenuIconLibrary
  name: string
  weight: PhosphorIconWeight | null
  raw: string
}

const PH_PREFIX = 'ph:'
const LC_PREFIX = 'lc:'
type PhosphorIconComponent = ComponentType<{ className?: string; weight?: string }>

function normalizeIconValue(iconUrl?: string) {
  return (iconUrl || '').trim()
}

function toPascalCase(input: string) {
  return input
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('')
}

function isPhosphorIconComponent(candidate: unknown): candidate is PhosphorIconComponent {
  if (typeof candidate === 'function') return true
  if (!candidate || typeof candidate !== 'object') return false
  return typeof (candidate as { render?: unknown }).render === 'function'
}

function normalizePhosphorWeight(weight?: string | null): PhosphorIconWeight {
  const lower = (weight || '').trim().toLowerCase()
  const matched = PHOSPHOR_ICON_WEIGHT_OPTIONS.find((item) => item.value === lower)
  return matched?.value || DEFAULT_PHOSPHOR_ICON_WEIGHT
}

function toPhosphorWeightLabel(weight: PhosphorIconWeight) {
  const matched = PHOSPHOR_ICON_WEIGHT_OPTIONS.find((item) => item.value === weight)
  return matched?.label || 'Duotone'
}

export function resolveLucideIcon(name?: string): LucideIcon | null {
  const targetName = (name || '').trim()
  if (!targetName) return null
  const IconComp = lucideIcons?.[targetName as keyof typeof lucideIcons] as
    | LucideIcon
    | undefined
  return IconComp || null
}

export function resolvePhosphorIcon(
  name?: string
): PhosphorIconComponent | null {
  const targetName = (name || '').trim()
  if (!targetName) return null
  const normalizedPascal = toPascalCase(targetName)
  const candidates = [
    targetName,
    normalizedPascal,
    targetName.charAt(0).toUpperCase() + targetName.slice(1),
  ]
  for (const key of candidates) {
    if (!key) continue
    const candidate = (phosphorIcons as Record<string, unknown>)?.[key]
    if (isPhosphorIconComponent(candidate)) {
      return candidate as PhosphorIconComponent
    }
  }
  return null
}

export function parseMenuIcon(iconUrl?: string): ParsedMenuIcon {
  const raw = normalizeIconValue(iconUrl)
  if (!raw) return { library: 'none', name: '', weight: null, raw: '' }

  if (raw.startsWith(PH_PREFIX)) {
    const payload = raw.slice(PH_PREFIX.length).trim()
    const [maybeWeight, ...rest] = payload.split(':')
    if (rest.length > 0) {
      return {
        library: 'ph',
        name: rest.join(':').trim(),
        weight: normalizePhosphorWeight(maybeWeight),
        raw,
      }
    }
    return {
      library: 'ph',
      name: payload,
      weight: DEFAULT_PHOSPHOR_ICON_WEIGHT,
      raw,
    }
  }

  if (raw.startsWith(LC_PREFIX)) {
    return { library: 'lc', name: raw.slice(LC_PREFIX.length).trim(), weight: null, raw }
  }

  if (resolveLucideIcon(raw)) {
    return { library: 'legacy', name: raw, weight: null, raw }
  }

  return { library: 'unknown', name: raw, weight: null, raw }
}

export function buildMenuIconValue(
  library: 'ph' | 'lc',
  name?: string,
  options?: { weight?: string }
): string {
  const iconName = (name || '').trim()
  if (!iconName) return ''
  if (library === 'ph') {
    const weight = normalizePhosphorWeight(options?.weight)
    return `${library}:${toPhosphorWeightLabel(weight)}:${iconName}`
  }
  return `${library}:${iconName}`
}

function renderDefaultFallbackIcon(className?: string) {
  const FallbackIcon = resolveLucideIcon('CircleHelp')
  return FallbackIcon ? <FallbackIcon className={className} /> : null
}

export function renderMenuIcon(iconUrl?: string, className?: string) {
  const parsed = parseMenuIcon(iconUrl)
  if (parsed.library === 'none') return null

  if (parsed.library === 'ph') {
    const IconComp = resolvePhosphorIcon(parsed.name)
    if (IconComp) return <IconComp className={className} weight={parsed.weight || DEFAULT_PHOSPHOR_ICON_WEIGHT} />
    return renderDefaultFallbackIcon(className)
  }

  if (parsed.library === 'lc' || parsed.library === 'legacy') {
    const IconComp = resolveLucideIcon(parsed.name)
    if (IconComp) return <IconComp className={className} />
    return renderDefaultFallbackIcon(className)
  }

  return parsed.raw ? <SvgIcon className={className} name={parsed.raw} /> : null
}

export function MenuIcon({
  iconUrl,
  className,
}: {
  iconUrl?: string
  className?: string
}) {
  return renderMenuIcon(iconUrl, className)
}
