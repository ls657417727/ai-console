export type Rule = {
  required: boolean,
  pattern?: RegExp,
  message?: string,
  validate?: (...rest: any) => void
}
export type FormProps = {
  formModel: Record<string, any>,
  rules?: {
    [key: string]: Rule | undefined;
  },
  className?: string;
  labelWidth?: string;
  /*Label位置 默认top */
  labelPosition?: 'left' | 'right' | 'top';
  /** */
  /**行内展示 默认false*/
  inline?: boolean;
  /**显示错误弹窗提示 默认 true */
  showAlertError?: boolean;
  /**显示FormItem错误提示 默认 true */
  showFieldError?: boolean;
  setFormModel?: (...rest: any) => any

}
export type FormItemProps = {
  prop?: string,
  label?: string,
  /**规则 */
  rule?: Rule,
  className?: string;
  children?: any
  /**验证出错回调 */
  onError?: (error: boolean) => {}
  /**要么input显示，要么formItem子级盒子显示错误边框 */
  showErrorBorder?: boolean;
}

// Form组件传给FormItem组件的数据
export type FormItemContextProps = {
  /**label宽度 */
  labelWidth?: any
  labelPosition?: 'left' | 'right' | 'top'
  errors?: Record<string, string>;
  rules?: {
    [key: string]: Rule | undefined;
  },
  /**渲染到页面的formItem prop列表，判断是否校验rule规则 */
  renderFormItemList?: Set<string>,
  showFieldError?: boolean
};

interface NodeProps {
  prop: string;
  label?: React.ReactNode;
  children?: React.ReactNode;
  // 其他可能的 props...
}
export interface TraverseNode {
  type: {
    displayName?: string
  },
  props: NodeProps
}


export interface FormInstance {
  validate: (cb: (val: boolean) => void) => boolean;
  clearValidate: () => void
  resetFields: () => void
}
