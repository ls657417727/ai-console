import { Label } from "@gce/ui/components/label";
import { useToast } from "@/hooks/use-toast";
import React, { forwardRef, useImperativeHandle, useRef, useState, isValidElement, createContext, useContext, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import './index.scss'
import type { Rule, FormProps, FormItemProps, FormItemContextProps, TraverseNode, FormInstance } from './type'
export type { FormInstance } from './type'
const FormContext = createContext<FormItemContextProps>({
  renderFormItemList: new Set<string>()
});

function FormProvider({ children, labelWidth, labelPosition, rules, errors, renderFormItemList, showFieldError }: { children: React.ReactNode } & FormItemContextProps) {
  return (
    <FormContext.Provider value={{ labelWidth, labelPosition, rules, errors, renderFormItemList, showFieldError }}>
      {children}
    </FormContext.Provider>
  );
}

const FormItem = ({ children, prop = '', label = "", rule, className = '', showErrorBorder = false, onError }: FormItemProps) => {
  const { t } = useTranslation();
  const { labelWidth, labelPosition, rules, errors, renderFormItemList = new Set(), showFieldError } = useContext<FormItemContextProps>(FormContext);
  const error = errors?.[prop] || '';
  rule = rule || rules?.[prop] || { required: false, message: '' }
  const isErrorClassName = `${error ? 'border-error border-[1px] rounded-sm' : ''}`;
  //  递归遍历所有 children，找到 FormItem 并注入属性
  const isErrorClass = !showErrorBorder && error ? 'formItem-error-2kfb2h3' : ''
  const { message, required } = rule || {}
  const classesout = cn(
    'relative mx-2 mb-6 formItemClass',
    isErrorClass,
    labelPosition === 'top' ? 'top' : '',
    labelPosition === 'left' ? `left` : '',
    labelPosition === 'right' ? 'right' : '',
    className
  );
  if (prop) {
    renderFormItemList.add(prop)
  }
  onError?.(error ? true : false)
  // console.log(showFieldError, 'showFieldError')
  return <>
    <div className={`${classesout}`}>
      <Label htmlFor={prop} className="formItemLabel  border-error" style={{ width: labelWidth || 'auto' }}>
        {rule && required === true && <span className="text-error">* </span>}  {label ? label + ': ' : ''}
      </Label>

      <div className={`formItemContent  relative ${prop ? 'mt-2' : ''}  p-[1px] ${showErrorBorder && error ? isErrorClassName : ''}`}>
        {children}
        {
          error && showFieldError && <div className="ml-1 text-[12px] text-error w-full absolute bottom-[-1.25rem] truncate">
            {getMessage(message || error || '', prop, t)}
          </div>
        }
      </div>

    </div>

  </>
};
FormItem.displayName = 'FormItem'
// @ts-ignore
const Form = forwardRef(({
  formModel = {},
  className = '',
  rules = {},
  children,
  labelWidth = 'auto',
  labelPosition = 'top',
  inline = false,
  showAlertError = true,
  showFieldError = true,
  setFormModel = () => { },
  ...props
}: FormProps & React.HTMLAttributes<HTMLDivElement> & FormItemContextProps, ref) => {
  const { t } = useTranslation();
  const [form, setForm] = useState(formModel);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { message } = useToast();
  const idRef = useRef('');
  const renderFormItemList = new Set<string>()

  // 验证逻辑
  const validate = useCallback(() => {
    let isValid = true;
    const newErrors: Record<string, string> = {};
    const errors: string[] = []
    // console.log('renderFormItemList',renderFormItemList)
    // console.log('rules',rules)
    // console.log('formModel',formModel)
    for (const key in rules) {

      if (!formModel.hasOwnProperty(key)) continue // formModel要有校验的属性
      if (!renderFormItemList.has(key)) continue
      if (!rules[key]?.required && !rules[key]?.validate) {
        continue
      } else if (rules[key].validate && typeof rules[key].validate === 'function') {
        const callback = (error?: Error) => {
          if (error) {
            newErrors[key] = getMessage(error instanceof Error ? error.message : error, key, t);
            errors.push(newErrors[key])
            isValid = false;
          }
        }
        rules[key].validate(rules[key], formModel[key], callback)
        continue
      } //判断空值空数组

      if (!(rules[key].pattern || new RegExp(``)).test(formModel[key]) || (formModel[key] === '' || formModel[key] === undefined || formModel[key] === null || (formModel[key] && formModel[key].length === 0))) {
        newErrors[key] = getMessage(rules[key].message || '', key, t);
        errors.push(newErrors[key])
        isValid = false;
      }
    }
    errors.length > 0 && !isValid && showAlertError && message({
      variant: 'warning',
      description: errors,
    })
    setErrors(newErrors);
    return isValid
  }, [formModel, rules]);

  // 使用useImperativeHandle来暴露validate方法给父组件
  useImperativeHandle(ref, () => ({
    validate(cb?: (val: boolean) => void) {
      const val = validate()
      cb?.(val);
      return val
    },
    clearValidate() {
      setErrors({})
    },
    /**需要传属性setFormModel才能更新页面默认值 */
    resetFields() {
      this.clearValidate();
      Object.assign(formModel, form)
      setFormModel?.(form)
    }
  } as FormInstance));

  //  递归遍历所有 children，找到 FormItem 并注入属性
  const traverse = (node: React.ReactNode & TraverseNode): React.ReactNode => {
    // 1. 如果是数组，递归每个元素
    if (Array.isArray(node)) {
      return node.map(traverse);
    }

    // 2. 如果不是 React 元素（如 string, number, null）
    if (!isValidElement(node)) {
      return node;
    }
    // 3. 如果是 FormItem，注入属性
    if (node.type.displayName === 'FormItem') {
      const { prop, children: itemChildren } = node.props;
      if (!prop) return node;
      return React.cloneElement(node, {
        //@ts-ignore
        prop: prop,
        label: node.props.label,
        error: errors[node.props.prop],
        rule: rules[node.props.prop],
        children: itemChildren,
      } as any);
    }

    // 4. 如果是普通元素（如 div、section），递归其 children
    if (node.props && node.props.children) {
      return React.cloneElement(
        node,
        {},
        traverse(node.props.children as any) // 递归处理子节点
      );
    }

    return node;
  };
  // 开始遍历
  const renderedChildren = traverse(children as any);
  const formClasses = cn(
    'w-full flex-col gap-4 FormComClass',
    inline === true ? 'inlineClass' : '',
    className,
  );
  return (
    <FormProvider labelPosition={labelPosition} labelWidth={labelWidth} errors={errors} rules={rules} showFieldError={showFieldError} renderFormItemList={renderFormItemList}>
      <div className={`${formClasses}`} {...props}>
        {/* {renderedChildren} */}
        {children}
      </div>
    </FormProvider>
  );
});
Form.displayName = 'Form'
export { Form, FormItem };

function getMessage(message: string, key: string, t: Function) {
  return message || `${key}${t('components.formComponent.isRequired')}`
}

export default {
  Form,
  FormItem
}
