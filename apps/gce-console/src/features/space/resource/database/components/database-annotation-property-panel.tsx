import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  Input,
  Textarea,
} from '@gce/ui'
import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DatabaseAnnotationViewItem } from '../types'

interface DatabaseAnnotationPropertyPanelProps {
  view: DatabaseAnnotationViewItem
  onViewChange: (
    updater: (view: DatabaseAnnotationViewItem) => DatabaseAnnotationViewItem
  ) => void
}

export default function DatabaseAnnotationPropertyPanel({
  view,
  onViewChange,
}: DatabaseAnnotationPropertyPanelProps) {
  const { t } = useTranslation('space')
  const form = useForm({
    defaultValues: {
      originalTableName: view.originalTableName || view.key,
      annotatedName: view.annotatedName,
      generatedViewName: view.originalViewName || '',
      originalDescription: view.originalDescription,
      annotatedDescription: view.annotatedDescription,
    },
  })

  useEffect(() => {
    form.reset({
      originalTableName: view.originalTableName || view.key,
      annotatedName: view.annotatedName,
      generatedViewName: view.originalViewName || '',
      originalDescription: view.originalDescription,
      annotatedDescription: view.annotatedDescription,
    })
  }, [form, t, view])

  const updateQuestion = (index: number, value: string) => {
    onViewChange((currentView) => ({
      ...currentView,
      exampleQuestions: currentView.exampleQuestions.map(
        (question, questionIndex) =>
          questionIndex === index ? value : question
      ),
    }))
  }

  const addQuestion = () => {
    onViewChange((currentView) => ({
      ...currentView,
      exampleQuestions: [...currentView.exampleQuestions, ''],
    }))
  }

  const removeQuestion = (index: number) => {
    onViewChange((currentView) => ({
      ...currentView,
      exampleQuestions:
        currentView.exampleQuestions.length > 1
          ? currentView.exampleQuestions.filter(
            (_, questionIndex) => questionIndex !== index
          )
          : [''],
    }))
  }

  return (
    <div className='space-y-3 pt-3 pb-6'>
      <Form {...form}>
        <div className='grid grid-cols-2 gap-x-4 '>
          <FormField
            control={form.control}
            name='originalTableName'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-[13px] font-medium text-[#344054] dark:text-text-primary'>
                  {t('databaseAnnotation.originalTableName')}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled
                    className='h-7 rounded-[4px] border-[#D9E1EC] bg-[#F5F7FA] px-3 text-[12px] text-[#98A2B3] dark:border-b1 dark:bg-layout dark:text-text-regular'
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='annotatedName'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-[13px] font-medium text-[#344054] dark:text-text-primary'>
                  {t('databaseAnnotation.annotatedViewName')}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder={t('common.pleaseInput')}
                    onChange={(event) => {
                      field.onChange(event)
                      onViewChange((currentView) => ({
                        ...currentView,
                        annotatedName: event.target.value,
                      }))
                    }}
                    className='h-7 rounded-[4px] border-[#D9E1EC] bg-white px-3 text-[12px] text-[#344054] dark:border-b1 dark:bg-background dark:text-text-primary'
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='generatedViewName'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-[13px] font-medium text-[#344054] dark:text-text-primary'>
                  {t('databaseAnnotation.generatedViewName')}
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    disabled
                    className='h-7 rounded-[4px] border-[#D9E1EC] bg-[#F5F7FA] px-3 text-[12px] text-[#98A2B3] dark:border-b1 dark:bg-layout dark:text-text-regular'
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <div />

          <FormField
            control={form.control}
            name='originalDescription'
            render={({ field }) => (
              <FormItem>
                <FormLabel className='text-[13px] font-medium text-[#344054] dark:text-text-primary'>
                  {t('databaseAnnotation.originalDescription')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    disabled
                    rows={4}
                    className='min-h-[104px] rounded-[4px] border-[#D9E1EC] bg-[#F5F7FA] px-3 py-2 text-[12px] leading-5 text-[#98A2B3] dark:border-b1 dark:bg-layout dark:text-text-regular'
                  />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name='annotatedDescription'
            render={({ field }) => (
              <FormItem className='relative'>
                <FormLabel className='text-[13px] font-medium text-[#344054] dark:text-text-primary'>
                  {t('databaseAnnotation.annotatedDescription')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    placeholder={t('common.pleaseInput')}
                    maxLength={200}
                    rows={5}
                    onChange={(event) => {
                      field.onChange(event)
                      onViewChange((currentView) => ({
                        ...currentView,
                        annotatedDescription: event.target.value,
                      }))
                    }}
                    className='min-h-[104px] rounded-[4px] border-[#D9E1EC] bg-white px-3 py-2 pr-12 text-[12px] leading-5 text-[#344054] dark:border-b1 dark:bg-background dark:text-text-primary'
                  />
                </FormControl>
                <span className='absolute right-3 bottom-3 text-[11px] text-[#98A2B3] dark:text-text-regular'>
                  {`${(field.value || '').length}/200`}
                </span>
              </FormItem>
            )}
          />
        </div>
      </Form>

      <div>
        <div className='mb-2 text-[13px] font-medium text-[#344054] dark:text-text-primary'>
          {t('databaseAnnotation.exampleQuestions')}
        </div>
        <div className='space-y-2'>
          {view.exampleQuestions.map((question, index) => (
            <div
              key={`${view.id}-question-${index}`}
              className='flex items-center gap-2'
            >
              <div className='flex h-5 w-5 items-center justify-center rounded-full bg-[#2F6BFF] text-[11px] text-white'>
                {index + 1}
              </div>
              <Input
                value={question}
                onChange={(event) => updateQuestion(index, event.target.value)}
                className='h-7 flex-1 rounded-[4px] border-[#D9E1EC] bg-white px-3 text-[12px] text-[#344054] dark:border-b1 dark:bg-background dark:text-text-primary'
              />
              <button
                type='button'
                className='flex h-7 w-7 items-center justify-center text-[#2F6BFF]'
                onClick={() => removeQuestion(index)}
              >
                <Trash2 className='size-3.5' />
              </button>
            </div>
          ))}
        </div>

        <button
          type='button'
          className='mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-[#2F6BFF]'
          onClick={addQuestion}
        >
          <Plus className='size-3.5' />
          {t('databaseAnnotation.addExampleQuestion')}
        </button>
      </div>
    </div>
  )
}
