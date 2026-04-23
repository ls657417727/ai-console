import type { ReactNode } from 'react'
import {
  BrainCircuit,
  Copy,
  Database,
  Globe,
  Maximize2,
  RefreshCcw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react'
import textToImage from '@/assets/imgs/vision-model/text-to-image.png'
import type {
  ChatPlaygroundComposerAction,
  ChatPlaygroundHistoryItem,
  ChatPlaygroundMessage,
  ChatPlaygroundMode,
} from './components/chat'

type Translate = (key: string) => string

const assistantActions = [
  <Copy key='copy' className='size-3.5' strokeWidth={2.1} />,
  <RefreshCcw key='refresh' className='size-3.5' strokeWidth={2.1} />,
  <ThumbsUp key='like' className='size-3.5' strokeWidth={2.1} />,
  <ThumbsDown key='dislike' className='size-3.5' strokeWidth={2.1} />,
]

function renderMessageTitle(children: ReactNode) {
  return (
    <div className='text-text-primary flex items-center gap-1.5 text-[14px] font-medium'>
      {children}
    </div>
  )
}

function renderUserAvatar() {
  return (
    <div className='flex size-7 items-center justify-center rounded-full bg-[linear-gradient(135deg,#ffe3c9_0%,#f7b48f_100%)] text-[13px] shadow-[0px_1px_3px_0px_rgba(0,0,0,0.08)]'>
      <span>👩🏻</span>
    </div>
  )
}

function getVisionModeIcon(type: 'text' | 'image') {
  return type === 'text' ? (
    <img src={textToImage} alt='' />
  ) : (
    <img src={textToImage} alt='' />
  )
}

export function buildHistoryItems(
  activeIndex: number,
  onSelect: (index: number) => void,
  t: Translate
): ChatPlaygroundHistoryItem[] {
  const historyLabels = [
    t('page.modelExperience.demo.historyLabel1'),
    t('page.modelExperience.demo.historyLabel2'),
    t('page.modelExperience.demo.historyLabel3'),
    t('page.modelExperience.demo.historyLabel4'),
  ]

  return historyLabels.map((label, index) => ({
    id: `${index}`,
    label,
    active: index === activeIndex,
    onClick: () => onSelect(index),
  }))
}

export function buildComposerActions(
  activeIds: string[],
  onToggle: (id: string) => void,
  t: Translate
): ChatPlaygroundComposerAction[] {
  const composerMeta = [
    {
      id: 'deep-think',
      label: t('page.modelExperience.composer.deepThink'),
      icon: <BrainCircuit className='size-3.5' strokeWidth={2.2} />,
    },
    {
      id: 'web-search',
      label: t('page.modelExperience.composer.webSearch'),
      icon: <Globe className='size-3.5' strokeWidth={2.2} />,
    },
    {
      id: 'knowledge',
      label: t('page.modelExperience.composer.knowledgeBase'),
      icon: <Database className='size-3.5' strokeWidth={2.2} />,
    },
  ]

  return composerMeta.map((action) => ({
    ...action,
    active: activeIds.includes(action.id),
    onClick: () => onToggle(action.id),
  }))
}

export function buildVisionModes(
  activeMode: 'text-to-image' | 'image-understanding',
  onChange: (mode: 'text-to-image' | 'image-understanding') => void,
  t: Translate
): ChatPlaygroundMode[] {
  return [
    {
      id: 'text-to-image',
      title: t('page.modelExperience.modes.textToImage.title'),
      description: t('page.modelExperience.modes.textToImage.description'),
      icon: getVisionModeIcon('text'),
      active: activeMode === 'text-to-image',
      onClick: () => onChange('text-to-image'),
    },
    {
      id: 'image-understanding',
      title: t('page.modelExperience.modes.imageUnderstanding.title'),
      description: t(
        'page.modelExperience.modes.imageUnderstanding.description'
      ),
      icon: getVisionModeIcon('image'),
      active: activeMode === 'image-understanding',
      onClick: () => onChange('image-understanding'),
    },
  ]
}

export function buildMessages(
  mode: 'text' | 'text-to-image' | 'image-understanding',
  question = '',
  t: Translate
): ChatPlaygroundMessage[] {
  const getText = (key: string, fallback: string) => (t ? t(key) : fallback)
  const safeQuestion = question || t('page.modelExperience.demo.question')
  const assistantText =
    mode === 'image-understanding'
      ? t('page.modelExperience.demo.assistantText')
      : t('page.modelExperience.demo.assistantText')

  return [
    {
      id: 'assistant-intro',
      role: 'assistant',
      content: assistantText,
      actions: assistantActions.map((icon, index) => ({
        id: `assistant-action-${index}`,
        icon,
      })),
    },
    {
      id: 'user-question',
      role: 'user',
      content: safeQuestion,
      avatar: renderUserAvatar(),
    },
    {
      id: 'thinking-panel',
      role: 'panel',
      title: renderMessageTitle(
        <>
          <BrainCircuit
            className='text-text-primary size-3.5'
            strokeWidth={2.1}
          />
          <span>
            {getText('page.modelExperience.message.thinking', '思考中')}
          </span>
        </>
      ),
      trailing: <Maximize2 className='text-text-hint size-4' strokeWidth={2} />,
      content: t('page.modelExperience.demo.thinkingText'),
    },
  ]
}
