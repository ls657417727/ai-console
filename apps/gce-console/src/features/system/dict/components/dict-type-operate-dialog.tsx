import { useToast } from "@/hooks/use-toast";

import { forwardRef, useImperativeHandle, useState } from "react";
import { useTranslation } from "react-i18next";
import DialogComp from "@/components/common/dialog";
import { dictTypeCreatePost, dictTypeCreatePostBody, dictTypeUpdatePost, type DictTypeCreateReqDTO } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel,
  Input, Switch
} from '@gce/ui'
import { useForm } from 'react-hook-form';
type FormModel = DictTypeCreateReqDTO & {
  id: string;
}

const CreateDictType = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const initForm = () => {
    return {
      id: "",
      name: "",
      remark: "",
      type: "",
      statusEnum: 'ENABLE',
    } as FormModel
  };
  const formSchema = dictTypeCreatePostBody.extend({
    "id": z.string(),
    "name": z.string().min(1, t('page.system.dictType.pleaseInputDictName')),
    "type": z.string().min(1, t('page.system.dictData.pleaseInputDictType')),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    },
  })
  const [statusEnum] = form.watch(['statusEnum']); //表单值对象可享应的
  const { message } = useToast();
  const [isEdit, setIsEdit] = useState(false);
  useImperativeHandle(ref, () => ({
    open(item?: FormValues) {
      setIsEdit(item ? true : false);
      setOpen(true);
      const result: any = {}
      if (item) {
        for (const [key, value] of Object.entries(initForm())) {
          result[key] = item[key as never] ?? value; //必须要这个 zod校验规则的特性。默认值
        }
      }
      form.reset({ ...initForm(), ...result })
    }
  }));

  const handleSubmit = async (formData: FormValues) => {
    const dataId = formData.id || undefined
    const params = {
      ...formData
    }
    const finishSuccessful = () => {
      message({
        variant: 'success',
        description: dataId ? t('common.editSuccess') : t('common.createSuccess')
      });
      setOpen(false);
      onChange?.();
    }
    const { error } = dataId ? await dictTypeUpdatePost(params) : await dictTypeCreatePost(params);
    if (!error) {
      finishSuccessful()
    }
  };
  return (
    <DialogComp className="max-h-[70vh] w-[608px]" title={isEdit ? t('common.edit') : t('common.add')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>

      <Form {...form}>
        <FormField
          control={form.control}
          name='name'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.system.dictType.name')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='type'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.system.dictType.type')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')}
                  disabled={isEdit}
                  {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='statusEnum'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('common.status')}</FormRequiredLabel>
              <FormControl>
                <div>
                  <Switch checked={statusEnum === 'ENABLE'} onCheckedChange={(val) => field.onChange(val ? 'ENABLE' : 'DISABLE')}></Switch>
                </div>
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
              <FormLabel >{t('common.remark')}</FormLabel>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Form>

    </DialogComp>
  );
});

export default CreateDictType;
