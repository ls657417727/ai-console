
import { Button, Checkbox, Textarea, Label, RadioGroup, RadioGroupItem } from "@gce/ui";
import { Upload } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import type { SensitiveWordsFormState } from "./types";

type FormSetProps = {
  data: SensitiveWordsFormState;
  onChange: (form: SensitiveWordsFormState) => Promise<boolean> | boolean;
  onSave: () => void;
  onCancel: () => void;
};

export default function FormSet({ data, onChange, onSave, onCancel }: FormSetProps) {
  const { t } = useTranslation('flow');

  const [form, setForm] = useState<SensitiveWordsFormState>(data);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    setForm(data)
  }, [data])

  const handleCheckboxChange = (val: boolean | "indeterminate", name: number) => {
    const nextVal = val === true
    const nextWords = form.wordsType || []
    // setForm({ ...form, wordsType: [1] })
    nextVal ? setForm({
      ...form, wordsType: [...nextWords, name]
    }) : setForm({
      ...form, wordsType: nextWords.filter(v => v !== name)
    })
  }

  const handleUploadFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (evt) => {
        const text = typeof evt.target?.result === 'string' ? evt.target.result : ''
        const formatContent = text.replace(/[\s,，\r\n]+/g, '\n') // 将所有符号替换成换行符
        setForm({ ...form, words: formatContent })
      }
      reader.readAsText(file)
    }
  }

  const handleSave = async () => {
    const shouldKeepOpen = await onChange(form)
    if (!shouldKeepOpen) {
      onSave()
    }
  }
  return <>
    <div className="px-4 mt-6">
      <span className="atai-label">{t('build.reviewType')}</span>
      <RadioGroup value="1"
        className="flex space-x-2 h-[20px] mt-4 mb-6">
        <div>
          <Label className="flex justify-center">
            <RadioGroupItem className="mr-2" value="1" />{t('build.sensitiveWordListMatch')}
          </Label>
        </div>
        <div>
          <Label className="flex justify-center">
            <RadioGroupItem disabled className="mr-2" value="modelReview" />{t('build.modelReview')}
          </Label>
        </div>
      </RadioGroup>
      <div className="mb-6">
        <span className="atai-label">{t('build.wordListType')}</span>
        <div className="mt-4 mb-6 space-y-3">
          <div className="space-x-2 flex items-center">
            <Checkbox
              id="c1"
              value="1"
              checked={form.wordsType?.includes(1)}
              onCheckedChange={(val) => handleCheckboxChange(val, 1)}
            />
            <Label htmlFor="c1" className="cursor-pointer">{t('build.builtinWordList')}</Label>
          </div>
          <div className="space-x-2 flex items-center">
            <Checkbox
              id="c2"
              value="2"
              checked={form.wordsType?.includes(2)}
              onCheckedChange={(val) => handleCheckboxChange(val, 2)}
            />
            <Label htmlFor="c2" className="cursor-pointer">{t('build.customWordList')}</Label>
          </div>
        </div>
        <div className="flex justify-center relative">
          <Textarea className="h-[100px] resize-none" value={form.words}
            onChange={(e) => setForm({ ...form, words: e.target.value })}
            placeholder={t('build.useNewlineToSeparate')}></Textarea>
          <input ref={fileInputRef} type="file" accept=".txt" id="fileUpload" className="hidden" onChange={handleUploadFile} />
          <div className="flex items-center absolute right-1 top-1 cursor-pointer" onClick={() => fileInputRef.current?.click()}>
            <Upload id="ul" color="blue" className="w-3 h-3" />
            <Label htmlFor="ul"><span className="text-xs text-primary cursor-pointer">{t('build.txtFile')}</span></Label>
          </div>
        </div>
      </div>
      <span className="atai-label">{t('build.autoReplyContent')}</span>
      <div className="flex justify-center mt-4">
        <Textarea className="h-[100px] resize-none" value={form.autoReply}
          onChange={(e) => setForm({ ...form, autoReply: e.target.value })}
          maxLength={500}
          placeholder={t('build.defaultAutoReply')}></Textarea>
      </div>
    </div>
    <div className="absolute bottom-10 right-4 sapce-x-10 flex space-x-8">
      <Button onClick={onCancel} variant="outline">{t('cancel')}</Button>
      <Button onClick={handleSave}>{t('save')}</Button>
    </div>
  </>
};
