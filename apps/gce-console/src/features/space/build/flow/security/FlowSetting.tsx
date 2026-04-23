import { SettingIcon } from "@/components/bs-icons";
import { Switch, Sheet, SheetContent, SheetTitle, SheetTrigger, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@gce/ui";
import { CircleHelp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import FormSet from "./FormSet";
import FormView from "./FormView";
import { useToast } from "@/hooks/use-toast";
// import { fetchSensitiveWords, saveSensitiveWords } from "./api";
import { buildSensitiveSaveBody, getDefaultSensitiveFormState, normalizeSensitiveFormState, type SensitiveWordsFormState } from "./types";

type FlowSettingProps = {
  id?: number | string;
  type: number | string;
  isOnline?: boolean;
  onSubTask?: (task: (resourceId: number) => Promise<void>) => void;
};

export default function FlowSetting({ id, type, isOnline, onSubTask }: FlowSettingProps) {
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
  // }, [resourceId, resourceType])

  const handleFormChange = async (_form: SensitiveWordsFormState) => {
    const errors = [];
    if (_form.wordsType.length === 0) errors.push(t('build.errors.selectAtLeastOneWordType'));
    if (_form.autoReply === '') errors.push(t('build.errors.autoReplyNotEmpty'));
    if (errors.length) {
      message({ title: t('prompt'), variant: 'error', description: errors.join(', ') });
      return true;
    }

    setForm(_form);
    if (isOnline) return true; // 在线状态不允许修改
    // const handleSave = async (targetId: number) => {
    //   const payload = buildSensitiveSaveBody(
    //     { id: targetId, type: resourceType },
    //     _form
    //   );
    //   const saved = await saveSensitiveWords(payload);
    //   if (saved) {
    //     message({ title: t('prompt'), variant: 'success', description: t('build.saveSuccess') });
    //   }
    //   return saved;
    // };

    // if (Number.isFinite(resourceId)) {
    //   const saved = await handleSave(resourceId);
    //   return !saved;
    // }

    // if (onSubTask) {
    //   onSubTask(async (nextId) => {
    //     await handleSave(nextId);
    //   });
    // }
    return false;
  };

  const onOff = (bln: boolean) => {
    const nextForm = { ...form, isCheck: bln };
    setForm(nextForm);
    if (bln) setOpen(true);
    // if (isOnline) return; // 在线状态不允许修改
    // const handleSave = async (targetId: number) => {
    //   const payload = buildSensitiveSaveBody(
    //     { id: targetId, type: resourceType },
    //     nextForm
    //   );
    //   await saveSensitiveWords(payload);
    // };

    // if (Number.isFinite(resourceId)) {
    //   void handleSave(resourceId);
    //   return;
    // }
    // if (onSubTask) {
    //   onSubTask(handleSave);
    // }
  };

  return (
    <div>
      <div className="mt-6 flex items-center h-[30px] mb-4 px-6">
        {/* <span className="text-sm font-medium leading-none">开启内容安全审查</span> */}
        <div className="flex items-center space-x-2">
          <span>{t('build.enableContentSecurityReview')}</span>
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger>
                <CircleHelp className="w-4 h-4" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-[white]">{t('build.contentSecurityDesc')}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <div className="flex items-center ml-6">
          <Sheet open={open} onOpenChange={(bln) => setOpen(bln)}>
            <SheetTrigger>
              {form.isCheck && <SettingIcon onClick={(e) => { e.stopPropagation(); setOpen(!open) }} className="w-[32px] h-[32px]" />}
            </SheetTrigger>
            <SheetContent className="w-[500px] bg-background-login" onClick={(e) => e.stopPropagation()}>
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
      <div className="text-sm">
        {form.isCheck && <FormView data={form} />}
      </div>
    </div>
  );
}
