'use client'

import { useCallback, useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createGroupSpaceApiV1SpaceCreateGroupSpacePost,
  type BodyCreateGroupSpaceApiV1SpaceCreateGroupSpacePost,
} from '@/servers'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  GDropzone,
  GDropzoneContent,
  GDropzoneEmptyState,
  Input,
  Textarea,
} from '@gce/ui'
import { UploadIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

type TeamActionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function TeamActionDialog({
  open,
  onOpenChange,
}: TeamActionDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const formSchema = z.object({
    name: z.string().min(1, `${t('space.spaceTeam')}${t('required')}`),
    remark: z.string().min(1, `${t('desc')}${t('required')}`),
    file: z.instanceof(File, {
      message: `${t('space.spaceLogo')}${t('required')}`,
    }),
  })
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      remark: '',
      file: undefined,
    },
  })

  const [files, setFiles] = useState<File[] | undefined>()
  const [filePreview, setFilePreview] = useState<string | undefined>()

  const handleDrop = useCallback(
    (files: File[]) => {
      if (files.length > 0) {
        const file = files[0]
        setFiles(files)
        form.setValue('file', file)
        const reader = new FileReader()
        reader.onload = (e) => {
          if (typeof e.target?.result === 'string') {
            setFilePreview(e.target?.result)
          }
        }
        reader.readAsDataURL(file)
      }
      form.trigger('file')
    },
    [form]
  )

  const handleError = (error: Error) => {
    toast.error(error.message)
  }

  const mutation = useMutation({
    mutationFn: (data: BodyCreateGroupSpaceApiV1SpaceCreateGroupSpacePost) => {
      return createGroupSpaceApiV1SpaceCreateGroupSpacePost(data)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teamSpaceList'] })
      onOpenChange(false)
    },
  })

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    form.reset()
    setFiles(undefined)
    setFilePreview('')
    mutation.mutate(values)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(state) => {
        form.reset()
        onOpenChange(state)
      }}
    >
      <DialogContent className='sm:max-w-lg'>
        <DialogHeader className='text-start'>
          <DialogTitle>{t('space.createTeamSpace')}</DialogTitle>
          <DialogDescription>
            {t('space.createTeamSpaceDescription')}
          </DialogDescription>
        </DialogHeader>
        <div className='py-1 pe-3'>
          <Form {...form}>
            <form
              id='user-form'
              onSubmit={form.handleSubmit(onSubmit)}
              className='space-y-4 px-0.5'
            >
              <FormField
                control={form.control}
                name='name'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('space.spaceName')}</FormLabel>
                    <FormControl>
                      <Input placeholder={t('space.spaceName')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='remark'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('desc')}</FormLabel>
                    <FormControl>
                      <Textarea placeholder={t('desc')} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='file'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('space.spaceLogo')}</FormLabel>
                    <FormControl>
                      <div>
                        <GDropzone
                          className='h-40 w-40'
                          accept={{ 'image/*': ['.png', '.jpg', '.jpeg'] }}
                          onDrop={handleDrop}
                          onError={handleError}
                          src={files}
                        >
                          <GDropzoneEmptyState>
                            <div className='flex-col items-center'>
                              <div className='bg-muted mb-1 flex size-16 items-center justify-center rounded-lg'>
                                <UploadIcon size={24} />
                              </div>
                              <p className='text-sm font-medium'>
                                {t('space.spaceLogo')}
                              </p>
                            </div>
                          </GDropzoneEmptyState>
                          <GDropzoneContent>
                            {filePreview && (
                              <div className='h-[102px] w-full'>
                                <img
                                  alt='Preview'
                                  className='absolute top-0 left-0 h-full w-full object-cover'
                                  src={filePreview}
                                />
                              </div>
                            )}
                          </GDropzoneContent>
                        </GDropzone>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </div>
        <DialogFooter>
          <Button
            onClick={() =>
              queryClient.invalidateQueries({ queryKey: ['teamSpaceList'] })
            }
          >
            111
          </Button>
          <Button type='submit' form='user-form'>
            {t('space.create')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
