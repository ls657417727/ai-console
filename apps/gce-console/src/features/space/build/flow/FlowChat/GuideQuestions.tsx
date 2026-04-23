import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useMessageStore } from "./messageStore"

type GuideQuestionsProps = {
    locked?: boolean
    questions: string[]
    onClick: (question: string) => void
}

export default function GuideQuestions({ locked = false, questions, onClick }: GuideQuestionsProps) {
    const { t } = useTranslation('flow')
    const showGuideQuestion = useMessageStore((state) => state.showGuideQuestion)
    const setShowGuideQuestion = useMessageStore((state) => state.setShowGuideQuestion)

    useEffect(() => {
        setShowGuideQuestion(questions.length > 0)
    }, [questions, setShowGuideQuestion])

    const words = useMemo(() => {
        if (questions.length < 4) return questions
        // 随机按序取三个
        const res: string[] = []
        const randomIndex = Math.floor(Math.random() * questions.length)
        for (let i = 0; i < 3; i++) {
            const item = questions[(randomIndex + i) % (questions.length - 1)]
            res.push(item)
        }
        return res
    }, [questions])

    if (locked || !words.length || !showGuideQuestion) return null

    return (
        <div className="mt-4">
            <p className="mb-3 text-sm text-text-regular">
                {t('chat.recommendationQuestions')}
            </p>
            {
                words.map((question, index) => (
                    <div
                        key={`${question}-${index}`}
                        className="mb-2 w-fit cursor-pointer rounded-lg border border-primary/15 bg-primary/10 px-5 py-2.5 text-sm text-text-regular shadow-sm transition-colors hover:bg-primary/15 dark:text-foreground"
                        onClick={() => {
                            setShowGuideQuestion(false)
                            onClick(question)
                        }}
                    >
                        {question}
                    </div>
                ))
            }
        </div>
    )
}
