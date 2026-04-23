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
    <div className='w-full pb-2'>
      <div className='flex flex-col items-start gap-2'>
        {questions.map((item, index) => (
          <button
            key={`${item}-${index}`}
            type='button'
            disabled={disabled}
            onClick={() => onSelect(item)}
            className={`w-fit max-w-full self-start rounded-[8px] border px-3 py-1 text-left text-xs leading-5 transition disabled:cursor-not-allowed ${
              disabled
                ? 'text-muted-foreground border-black/10 dark:border-white/10 dark:text-white/40'
                : 'text-text-primary border-[#eee] hover:bg-[#f5f7fb]/40 dark:border-white/15 dark:text-white/80 dark:hover:bg-white/10'
            }`}
          >
            {item}
          </button>
        ))}
      </div>
    </div>
  )
}
