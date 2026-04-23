import { useToast } from "@/hooks/use-toast";

import { forwardRef, useImperativeHandle, useRef, useState, useContext, useMemo, useEffect, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@gce/ui'
import Tree from "@/components/tree";
import DrillingTree from "@/components/drilling-tree";
import DialogComp from "@/components/common/dialog";
import { configCreatePost, configCreatePostBody, configUpdatePost} from "@/servers";
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Form, FormControl, FormField,
  FormItem, FormLabel, FormMessage,
  FormRequiredLabel, Textarea,
  Input, Label, RadioGroup, RadioGroupItem
} from '@gce/ui'
import { useForm, type ControllerRenderProps } from 'react-hook-form';
import SectionTitle from "@gce/ui/custom/section-title";
import { Switch } from "@gce/ui";
import SelectComp from "@/components/select/select";
import { useDataOptions } from "./data";
// import { systemTypes } from "./data";

const CreateConfig = forwardRef(({ onChange }: any, ref) => {

  // pageType渲染的页面类型
  const { t } = useTranslation()
  const [open, setOpen] = useState(false);
  const { systemTypes } = useDataOptions();
  const initForm = () => {
    return {
      "id": "",
      "key": "",
      "typeEnum": "",
      "name": "",
      "value": "",
      "visible": true,
      "remark": "",
    }
  };
  const formSchema = configCreatePostBody.extend({
    "id": z.string(),
    "name": z.string().min(1, t('page.system.systemConfig.pleaseInputName')),
    "key": z.string().min(1, t('page.system.systemConfig.pleaseInputKey')),
    "value": z.string().min(1, t('page.system.systemConfig.pleaseInputValue')),
    "typeEnum": z.enum(["CUSTOM", "SYSTEM"],t('page.system.systemConfig.pleaseSelectType')),
  })
  type FormValues = z.infer<typeof formSchema>
  // 2. 初始化 useForm
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...initForm()
    } as any,
  })
  const [visible] = form.watch(['visible']); //表单值对象可享应的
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
    const { error } = dataId ? await configUpdatePost(params) : await configCreatePost(params);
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
              <FormRequiredLabel >{t('page.system.systemConfig.name')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='key'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.system.systemConfig.key')}</FormRequiredLabel>
              <FormControl>
                <Input placeholder={t('common.pleaseInput')} {...field} disabled={isEdit}/>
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
              <FormRequiredLabel >{t('page.system.systemConfig.value')}</FormRequiredLabel>
              <FormControl>
                <Textarea placeholder={t('common.pleaseInput')} {...field}  rows={6}/>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='typeEnum'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('page.system.systemConfig.type')}</FormRequiredLabel>
              <FormControl>
                <SelectComp
                  {...field}
                  options={systemTypes}
                  onValueChange={(val) => field.onChange(val)}
                >

                </SelectComp>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='visible'
          render={({ field }) => (
            <FormItem>
              <FormRequiredLabel >{t('common.status')}</FormRequiredLabel>
              <FormControl>
                <div>
                  <Switch checked={visible} onCheckedChange={(val) => field.onChange(val)}></Switch>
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

export default CreateConfig;
