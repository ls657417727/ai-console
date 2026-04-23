import { SettingIcon } from "@/components/bs-icons";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, Switch, AccordionContent, AccordionItem, AccordionTrigger, Sheet, SheetContent, SheetTitle, SheetTrigger } from "@gce/ui";
import { CircleHelp } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import FormSet from "./FormSet";
import FormView from "./FormView";
import { useToast } from "@/hooks/use-toast";
// import { fetchSensitiveWords, saveSensitiveWords } from "./api";
import { buildSensitiveSaveBody, getDefaultSensitiveFormState, normalizeSensitiveFormState, type SensitiveWordsFormState } from "./types";

interface AssistantSettingProps {
  id: string | number;
  type: number | string;
}

export interface AssistantSettingRef {
  create: (id?: number) => Promise<boolean>;
}

const AssistantSetting = forwardRef<AssistantSettingRef, AssistantSettingProps>(({ id, type }, ref) => {
  const { t } = useTranslation('flow');
  const [open, setOpen] = useState(false);
  const { message } = useToast();
  const [form, setForm] = useState<SensitiveWordsFormState>(getDefaultSensitiveFormState());
  const resourceId = useMemo(() => Number(id), [id]);
  const resourceType = type;

  // load
  // useEffect(() => {
  //   if (!Number.isFinite(resourceId) || resourceId === 3) return;
  //   const load = async () => {
  //     const detail = await fetchSensitiveWords({
  //       resourceId,
  //       resourceType,
  //     });
  //     if (!detail) return;
  //     setForm(normalizeSensitiveFormState(detail));
  //   };
  //   void load();
  // }, [resourceId, resourceType]);

  // 验证表单
  const validateForm = (formData: SensitiveWordsFormState) => {
    if (!formData.isCheck) return true
    const errors = [];
    if (formData.wordsType.length === 0) {
      errors.push(t('build.errors.selectAtLeastOneWordType'));
    }
    if (formData.autoReply === '') {
      errors.push(t('build.errors.autoReplyNotEmpty'));
    }
    if (errors.length) {
      message({ title: t('prompt'), variant: 'error', description: errors.join(', ') });
      return false
    }
    return true
  };

  // 暴露 save 方法给 ref
  // useImperativeHandle(ref, () => ({
  //   create: async (saveId?: number) => {
  //     if (!form.isCheck) return true
  //     if (!validateForm(form)) return false
  //     const targetId = saveId ?? resourceId;
  //     if (!Number.isFinite(targetId)) return false;
  //     const payload = buildSensitiveSaveBody(
  //       { id: targetId, type: resourceType },
  //       form
  //     );
  //     return saveSensitiveWords(payload);
  //   }
  // }));

  const handleFormChange = async (_form: SensitiveWordsFormState) => {
    if (!validateForm(_form)) return true;

    setForm(_form);
    if (!Number.isFinite(resourceId)) return true;
    const payload = buildSensitiveSaveBody(
      { id: resourceId, type: resourceType },
      _form
    );
    // const saved = await saveSensitiveWords(payload);
    // if (saved) {
    //   message({ title: t('prompt'), variant: 'success', description: t('build.saveSuccess') });
    // }
    // return !saved;
    return false
  };

  const onOff = (bln: boolean) => {
    const nextForm = { ...form, isCheck: bln };
    setForm(nextForm);
    // if (Number.isFinite(resourceId)) {
    //   const payload = buildSensitiveSaveBody(
    //     { id: resourceId, type: resourceType },
    //     nextForm
    //   );
    //   void saveSensitiveWords(payload);
    // }
    // if (bln) setOpen(true);
  };

  return (
    <AccordionItem value="item-3">
      <AccordionTrigger>
        <div className="flex flex-1 items-center justify-between">
          <div className="flex items-center space-x-2">
            <span>{t('build.contentSecurityR')}</span>
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger>
                  <CircleHelp className="w-4 h-4" />
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-slate-50">{t('build.contentSecurityDesc')}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <div className="h-[20px] flex items-center">
            <Sheet open={open} onOpenChange={(bln) => setOpen(bln)}>
              <SheetTrigger>
                {/* @ts-ignore */}
                {form.isCheck && <SettingIcon onClick={(e) => { e.stopPropagation(); setOpen(!open) }} className="w-[32px] h-[32px]" />}
              </SheetTrigger>
              <SheetContent className="w-[500px]" onClick={(e) => e.stopPropagation()}>
                <SheetTitle className="font-[500] pl-3 pt-2">{t('build.contentSecuritySettings')}</SheetTitle>
                <FormSet data={form} onChange={handleFormChange} onSave={() => setOpen(false)} onCancel={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <Switch
              className="mx-4"
              onClick={(e) => e.stopPropagation()}
              checked={form.isCheck}
              onCheckedChange={onOff}
            />
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="mb-[-16px]">
        {form.isCheck && <FormView data={form} />}
      </AccordionContent>
    </AccordionItem>
  );
})


AssistantSetting.displayName = "AssistantSetting";

export default AssistantSetting;
