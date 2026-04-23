import { AnimatedList } from '@gce/ui'

type GuideQuestionsProps = {
  questions: string[]
  disabled?: boolean
  onSelect: (question: string) => void
}

export default function GuideQuestions({
  questions,
  disabled = false,
  onSelect,
}: GuideQuestionsProps) {
  if (!questions.length) return null

  return (
    <AnimatedList
      delay={300}
      className="!w-full !items-start !gap-2 !pb-2 !flex-col-reverse"
    >
      {questions.map((item) => (
        <button
          key={item}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(item)}
          className={`w-fit self-start rounded-[8px] border px-3 py-1 text-xs transition ${disabled
            ? 'border-black/10 text-muted-foreground dark:border-white/10 dark:text-white/40'
            : 'border-[#eee] text-text-primary hover:bg-[#f5f7fb]/40 dark:border-white/15 dark:text-white/80 dark:hover:bg-white/10'
            }`}
        >
          {item}
        </button>
      ))}
    </AnimatedList>
  )
}
