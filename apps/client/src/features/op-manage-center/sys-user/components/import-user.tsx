import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState } from "react";
import { useTranslation } from "react-i18next";
import Upload from '@/components/upload'
import DialogComp from "@/components/common/dialog";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormMessage,
  FormRequiredLabel, Button, downloadBlob
} from '@gce/ui'
import { useForm, } from 'react-hook-form';
import { sysUserImportSystemUserPost, sysUserImportSystemUserPostBody, sysUserSystemUserTemplateGet } from "@/servers";
const DEFAULT_FORM: any = {
  file: undefined
};
/**
 *
 * @description todo !注意智能体导入接口和其他平台导入接口不一致
 */
// @ts-ignore
const ImportUser = forwardRef(({ onChange }: any, ref) => {
  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const initForm = () => {
    return { ...DEFAULT_FORM }
  }
  const [loading, setLoading] = useState(false);
  const formSchema = sysUserImportSystemUserPostBody.extend({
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
      form.reset()
    }
  }));

  const handleSubmit = async (formData: FormValues) => {
    const params = {
      ...formData
    }
    setLoading(true)
    const { error, data } = await sysUserImportSystemUserPost(params)
    if (!error) {
      const errorList = data?.content || []//返回的错误信息
      if (errorList.length === 0) {
        message({
          variant: 'success',
          description: t('page.system.innerUser.importSuccess')
        });
        setOpen(false);
        onChange?.();
      } else {
        message({
          type: 'error',
          description: errorList.map((item) => (item?.columnName + ': ' + item?.errorMsg))
        })
      }
    }
    setLoading(false);
  };
  const handleFilePreCheck = (file: File) => {
    return
  }
  const handleOnSuccess = (field: any, [path, filename, files]: any) => {
    field.onChange(files[0])
  }
  const handleDownloadFile = async () => {
    const { error, data } = await sysUserSystemUserTemplateGet({
      responseType: 'blob'
    });
    if (!error) {
      downloadBlob(data as unknown as Blob, '导入用户模板.xlsx')
      message({
        variant: 'success',
        description: t('uploadFile.downloadSuccessful')
      });
    }
  }
  return (
    <DialogComp loading={loading} className="w-[500px]" title={t('page.system.innerUser.importUser')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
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
      <div className="text-xs text-gray-500 leading-5">
        <div>{t('page.system.innerUser.importTitleInstruction')}:</div>
        <p>1、 {t('page.system.innerUser.importTitleInstruction1')}</p>
        <p>2、{t('page.system.innerUser.importTitleInstruction2')}</p>
        <p>3、{t('page.system.innerUser.importTitleInstruction3')}</p>
        <p>4、{t('page.system.innerUser.importTitleInstruction4')}</p>
      </div>

    </DialogComp >
  );
});

export default ImportUser;
