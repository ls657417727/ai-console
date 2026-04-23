
import { cloneDeep } from "lodash-es";
import { useRef, useState } from "react"
import type { Rule } from '@/components/form/type'
type Props<T extends Record<string, any>> = {
  formModel: T;
  rulesConf?: {
    [K in keyof T]?: Rule;
  }
}
/**
 * @deprecated 请使用 'react-form-hooks'代替
 */
function useForm<T extends Record<string, any>>({
  formModel,
  rulesConf
}: Props<T>) {
  const formRef = useRef<{
    /**校验 */
    validate: (val?: (val: boolean) => void) => boolean;
  }>(null)
  const [form, setForm] = useState<T>(createDefaultForm())
  const [rules, setRules] = useState<Props<T>['rulesConf']>(rulesConf || {})
  const validate = async (cb?: (val: boolean) => void) => {
    const val = formRef.current?.validate(cb)
    if (val) {
      return val
    } else {
      return Promise.reject('表单校验失败')
    }
  }

  function createDefaultForm() {
    return cloneDeep(formModel)
  }
  function resetForm() {
    setForm(createDefaultForm());
  }
  return {
    formRef,
    form,
    rules,
    setForm,
    resetForm,
    setRules,
    createDefaultForm,
    validate,
  }
}
export default useForm
