import { useToast } from "@/hooks/use-toast";
import { forwardRef, useImperativeHandle, useState } from "react";
import { useTranslation } from "react-i18next";
import DialogComp from "@/components/common/dialog";
import { dictDataCreatePost, dictDataCreatePostBody, dictDataUpdatePost, type DictDataCreateReqDTO } from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel, Textarea,
  Input, Switch
} from '@gce/ui'
import { useForm } from 'react-hook-form';
import SelectComp from "@/components/select/select";
type FormModel = DictDataCreateReqDTO & {
  id: string;
}

const CreateDictData = forwardRef(({ onChange, type }: any, ref) => {
  const colorTypes: FormModel['colorType'][] = ['default', 'primary', 'success', 'info', 'warning', 'danger']
  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const initForm = () => {
    return {
      id: "",
      label: "",
      labelEn: '',
      statusEnum: 'ENABLE',
      sort: 0,
      value: "",
      cssClass: undefined,
      ext: '',
      remark: undefined,
      colorType: undefined,
      dictType: type,
    } as FormModel
  };
  const formSchema = dictDataCreatePostBody.extend({
    "id": z.string(),
    "label": z.string().min(1, t('page.system.dictData.pleaseDictLabel')),
    "value": z.string().min(1, t('page.system.dictData.pleaseInputDictValue')).max(100, t('page.system.dictData.maxLength100')),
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
      const result: any = {};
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
    console.log('formData', formData)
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
    const { error } = dataId ? await dictDataUpdatePost(params) : await dictDataCreatePost(params);
    if (!error) {
      finishSuccessful()
    }
  };
  return (
    <DialogComp className="max-h-[70vh] w-[718px]" title={isEdit ? t('page.system.dictData.edit') : t('page.system.dictData.add')} open={open} setOpen={setOpen} onSubmit={form.handleSubmit(handleSubmit)}>
      <Form {...form}>
        <div className="grid grid-cols-2 gap-x-4">
          <FormField
            control={form.control}
            name='label'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel >{t('page.system.dictData.label')}</FormRequiredLabel>
                <FormControl>
                  <Input placeholder={t('common.pleaseInput')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='labelEn'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.dictData.labelEn')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('common.pleaseInput')} {...field} />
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
            name='value'
            render={({ field }) => (
              <FormItem>
                <FormRequiredLabel >{t('page.system.dictData.value')}</FormRequiredLabel>
                <FormControl>
                  <Input placeholder={t('common.pleaseInput')} maxLength={100} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='sort'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.menu.sort')}</FormLabel>
                <FormControl>
                  <Input {...field} type='number' step={1} min={0} placeholder={t('common.pleaseInput')} onChange={(e) => field.onChange(Number(parseInt(e.target.value || '0')))} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='colorType'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.dictData.color')}</FormLabel>
                <FormControl>
                  <SelectComp
                    {...field}
                    options={colorTypes.map((item) => ({ label: item || '', value: item || '' }))}
                    onValueChange={(val) => field.onChange(val)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='cssClass'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.dictData.cssStyle')}</FormLabel>
                <FormControl>
                  <Input placeholder={t('common.pleaseInput')} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='ext'
            render={({ field }) => (
              <FormItem>
                <FormLabel >{t('page.system.menu.ext')}</FormLabel>
                <FormControl>
                  <Textarea placeholder={t('common.pleaseInput')} rows={3} {...field} />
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
                  <Textarea placeholder={t('common.pleaseInput')} rows={3} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </DialogComp>
  );
});

export default CreateDictData;
