import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState, } from "react";
import { useTranslation } from "react-i18next";
import Upload from '@/components/upload'
import DialogComp from "@/components/common/dialog";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel,
  Button, downloadBlob
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import { dictDataImportBaseInfoPost, dictDataTemplateGet } from "@/servers";
const DEFAULT_FORM: any = {
  file: undefined
};
// @ts-ignore
const ImportUser = forwardRef(({ onChange }: any, ref) => {
  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  // const { form, formRef, rules, setForm } = useForm({
  //   formModel: { ...DEFAULT_FORM },
  //   rulesConf: { file: { required: true, message: t('uploadFile.selectFile') } }
  // })
  const initForm = () => {
    return { ...DEFAULT_FORM }
  }
  const [loading, setLoading] = useState(false)
  const formSchema = z.object({
    "file": z.file(t('uploadFile.selectFile')),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const { message } = useToast();
  useImperativeHandle(ref, () => ({
    open(item?: any) {
      setOpen(true);
      // setForm({ ...DEFAULT_FORM });
      form.reset()
    }
  }));

  const handleSubmit = async (formData: FormValues) => {
    const params = {
      ...formData
    }
    setLoading(true)
    const { error, data } = await dictDataImportBaseInfoPost(params)
    if (!error) {
      message({
        variant: 'success',
        description: t('page.system.innerUser.importSuccess')
      });
      setOpen(false);
      onChange?.();
    }
    setLoading(false)
  };
  const handleFilePreCheck = (file: File) => {
    return
  }
  const handleOnSuccess = (field: any, [path, filename, files]: any) => {
    // setForm({
    //   file: files[0]
    // })
    // form.setValue('file', files[0])
    field.onChange(files[0])
  }
  const handleDownloadFile = async () => {
    const { error, data } = await dictDataTemplateGet({
      responseType: 'blob'
    });
    if (!error) {
      downloadBlob(data as unknown as Blob, '导入字典模板.xlsx')
      message({
        variant: 'success',
        description: t('uploadFile.downloadSuccessful')
      });
    }
  }
  return (
    <DialogComp loading={loading} className="w-[500px]" title={t('page.system.dictType.import')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
      <Form {...form}>
        <FormField
          control={form.control}
          name='file'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('uploadFile.uploadFile')}</FormRequiredLabel>
              <FormControl>
                <Upload
                  uploadUrl=''
                  accept={[/* 'csv',  */'xls', 'xlsx']}
                  filekey='file'
                  preCheck={handleFilePreCheck}
                  onSuccess={(...args: any[]) => { handleOnSuccess(field, args) }}
                ></Upload>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>
      <div className="mt-1">
        <Button type="button" variant="outline" size="sm" onClick={handleDownloadFile}>{t('uploadFile.dowunLoadTemplate')}</Button>
      </div>
    </DialogComp >
  );
});

export default ImportUser;
