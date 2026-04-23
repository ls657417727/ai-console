import { RbDragIcon } from "@/components/bs-icons/rbDrag";
import { Button, Dialog, DialogContent, DialogTrigger, Label, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@gce/ui";
import { isVarInFlow } from "@/lib/flowUtils";
import { Expand, UploadCloud } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type ClipboardEvent, type RefObject, type MouseEvent as ReactMouseEvent } from "react";
import { useTranslation } from "react-i18next";
import useFlowStore from "../../flowStore";
import SelectVar from "./SelectVar";
import type { WorkflowNodeParam } from "../../flow";
import type { VarLabelMap, VarValidateRegistrar } from "./types";

function encodeHTMLEntities(text: string) {
  const textarea = document.createElement("textarea");
  textarea.textContent = text;
  return textarea.innerHTML;
}

function decodeHTMLEntities(text: string) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(text, "text/html");
  return doc.documentElement.textContent;
}
// 解析富文本内容为保存格式
function parseToValue(input: string, flowNode: VarInputNode) {
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = input.replace(
    /<span[^>]*?>(.*?)<\/span>/g, // 匹配所有 <span> 标签
    (_match: string, content: string) => {
      const _content = decodeHTMLEntities(content);
      // 在对象中查找匹配的 key
      const varMap = flowNode.varZh ?? {};
      const key = Object.keys(varMap).find((k) => varMap[k] === _content);
      return key ? `{{#${key}#}}` : content; // 如果找到 key，返回 key，否则保持原内容
    }
  );

  // 遍历子节点，将 <br> 转换为 \n，同时处理文本内容
  const traverseNodes = (node: Node) => {
    let result = tempDiv !== node && node.nodeName === 'DIV' ? '\n' : '';
    node.childNodes.forEach((child) => {
      if (child.nodeName === 'BR') {
        result += '\n'; // 换行符
      } else if (child.nodeType === Node.TEXT_NODE) {
        result += child.textContent; // 文本内容
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        result += traverseNodes(child); // 递归解析子元素
      }
    });
    return result;
  };
  return traverseNodes(tempDiv);
}


type VarInputNode = WorkflowNodeParam & {
  varZh?: VarLabelMap;
};

type VarInputProps = {
  nodeId: string;
  itemKey: string;
  placeholder?: string;
  flowNode: VarInputNode;
  label?: string;
  full?: boolean;
  value?: string;
  mini?: boolean;
  error?: boolean;
  children?: ReactNode;
  onUpload?: () => void;
  onChange: (value: string) => void;
  onVarEvent?: VarValidateRegistrar;
};

type SelectVarNode = { id: string; name: string };
type SelectVarOption = { value: string; label: string };

export default function VarInput({
  nodeId,
  itemKey,
  placeholder = '',
  flowNode,
  label = undefined,
  full = false,
  value,
  mini = false,
  error = false,
  children = null,
  onUpload = undefined,
  onChange,
  onVarEvent = undefined,
}: VarInputProps) {
  const { textareaRef, handleFocus, handleBlur, removePlaceholder } = usePlaceholder(placeholder);
  const valueRef = useRef<string>(value || '');
  const [fullVarInputValue, setFullVarInputValue] = useState<string>(value || '');
  const selectVarRef = useRef<{ open: (inputOpen?: boolean) => void } | null>(null);
  const { t } = useTranslation('flow')

  const { flow } = useFlowStore();
  // 校验变量是否可用
  const validateVarAvailble = () => {
    const value = valueRef.current;
    if (!value.trim()) return Promise.resolve('');

    if (!textareaRef.current) return Promise.resolve('');
    const [html, error] = parseToHTML(value || '', true);
    textareaRef.current.innerHTML = html;
    return Promise.resolve(error);
  };

  useEffect(() => {
    onVarEvent && onVarEvent(validateVarAvailble);
    return () => onVarEvent && onVarEvent(() => false);
  }, [flowNode]);

  const printPyRef = useRef(false); // 正在输入pyin
  const handleInput = () => {
    if (printPyRef.current) return;
    if (!textareaRef.current) return;
    const value = parseToValue(textareaRef.current.innerHTML, flowNode);
    // console.log('textarea value :>> ', value);
    valueRef.current = value;
    setFullVarInputValue(value)
    onChange(value);
    removePlaceholder()
  };

  function parseToHTML(input: string, validate = false): [string, string] {
    let error = '';
    const flowNodes = (flow?.nodes ?? []) as Parameters<typeof isVarInFlow>[1];
    const html = encodeHTMLEntities(input)
      .replace(/{{#(.*?)#}}/g, (_match: string, part: string) => {
        const _error = validate ? isVarInFlow(nodeId, flowNodes, part, flowNode.varZh?.[part]) : ''
        error = _error || error;
        const msgZh = flowNode.varZh?.[part] || part;
        return `<span class=${_error ? 'textarea-error' : 'textarea-badge'} contentEditable="false">${msgZh}</span>`;
      })
      .replace(/\n/g, '<br>');
    return [html, error];
  }

  useEffect(() => {
    // console.log('value :>> ', value);
    if (!textareaRef.current) return;
    textareaRef.current.innerHTML = parseToHTML(value || '')[0];
    handleBlur();
  }, []);

  // 在光标位置插入内容
  function handleInsertVariable(item: SelectVarNode, _var: SelectVarOption, inputOpen?: boolean) {
    if (!textareaRef.current) return;
    handleFocus();

    const selection = window.getSelection();
    if (!selection) return;
    if (!selection.rangeCount) {
      // 没有选区时创建默认选区（可选）
      const range = document.createRange();
      range.selectNodeContents(textareaRef.current); // 或选择特定位置
      selection.addRange(range);
    }
    let range = selection.getRangeAt(0);

    if (!textareaRef.current.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(textareaRef.current); // 设置范围为富文本框内容
      range.collapse(false); // 将光标定位到内容末尾
      selection.removeAllRanges();
      selection.addRange(range);
    }

    // 文本框内容
    const key = `${item.id}.${_var.value}`;
    const label = `${item.name.trim()}/${_var.label}`;

    const varZh = flowNode.varZh;
    if (varZh) {
      const existingProp = Object.keys(varZh).find(prop => varZh[prop] === label);
      if (existingProp) delete varZh[existingProp];
      varZh[key] = label;
    } else {
      flowNode.varZh = { [key]: label };
    }

    const html = `<span class="textarea-badge" contentEditable="false">${label}</span>`;
    const fragment = range.createContextualFragment(html);

    if (inputOpen) {
      // 删除光标前一个字符{
      const r = selection.getRangeAt(0);
      r.setStart(r.endContainer, r.endOffset - 1);
      range.deleteContents();
    }

    const lastChild = fragment.lastChild; // 提前保存引用
    if (lastChild) {
      range.deleteContents();
      range.insertNode(fragment);

      // 现在用保存的引用而不是 fragment.lastChild
      range.setStartAfter(lastChild);
      range.setEndAfter(lastChild);
      selection.removeAllRanges();
      selection.addRange(range);
    } else {
      console.warn('No valid child nodes to insert.');
    }

    handleInput();
  }

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>) => {
    // fomat text
    e.preventDefault(); // 阻止默认粘贴行为
    const text = e.clipboardData.getData('text'); // 从剪贴板中获取纯文本内容
    document.execCommand('insertText', false, text);
  };
  // resize
  const heightClass = mini ? 'max-h-64' : full ? 'min-h-64' : 'max-h-64 min-h-[80px]';
  const { height, handleMouseDown } = useResize(textareaRef, mini ? 40 : 80, 40);

  return (
    <div
      className={`nodrag mt-2 flex flex-col w-full relative rounded-sm border bg-search-input text-sm shadow-sm ${error ? 'border-red-500' : 'border-input'
        }`}
    >
      {mini ?
        <div className="absolute top-2 right-2 flex gap-1">
          <SelectVar ref={selectVarRef} nodeId={nodeId} itemKey={itemKey} onSelect={handleInsertVariable}>
            <span className="text-muted-foreground hover:text-gray-800 text-xs"  >{"{x}"}</span>
          </SelectVar>
        </div>
        : <div className="flex items-center justify-between gap-2 border-b dark:border-gray-600 px-2 py-1" onClick={() => textareaRef.current?.focus()}>
          <Label className="atai-label text-xs flex-1 min-w-0" onClick={validateVarAvailble}>
            {flowNode.required && <span className="text-red-500">*</span>}
            {label ?? flowNode.label}
          </Label>
          <div className="flex items-center gap-2 shrink-0">
            <SelectVar ref={selectVarRef} nodeId={nodeId} itemKey={itemKey} onSelect={handleInsertVariable}>
              <span className="text-muted-foreground hover:text-gray-800 text-xs"  >{"{x}"}</span>
            </SelectVar>
            {onUpload && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      className="p-0 h-4 text-muted-foreground"
                      onClick={onUpload}
                    >
                      <UploadCloud size={16} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>上传文件</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {!full && <Dialog >
              <DialogTrigger asChild>
                <Button className="text-muted-foreground size-5" size="icon" variant="ghost"><Expand size={14} /></Button>
              </DialogTrigger>
              <DialogContent className="lg:max-w-[800px]">
                {/* <DialogHeader>
                                <DialogTitle className="flex items-center"></DialogTitle>
                            </DialogHeader> */}
                <div>
                  <VarInput
                    full
                    nodeId={nodeId}
                    itemKey={itemKey}
                    placeholder={placeholder}
                    flowNode={flowNode}
                    value={fullVarInputValue}
                    error={error}
                    children={children}
                    onUpload={onUpload}
                    onChange={(val) => {
                      if (!textareaRef.current) return;
                      textareaRef.current.innerHTML = parseToHTML(val || '')[0];
                      handleBlur();
                      handleInput();
                    }}
                  >
                  </VarInput>
                </div>
              </DialogContent>
            </Dialog>}
          </div>
        </div>}
      <div
        ref={textareaRef}
        contentEditable
        style={{ height }}
        onInput={handleInput}
        onPaste={handlePaste}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onCompositionStart={() => printPyRef.current = true}
        onCompositionEnd={() => {
          printPyRef.current = false
          handleInput()
        }}
        onKeyDown={(e) => {
          // 唤起插入变量
          if (e.key === '{') {
            requestAnimationFrame(() => {
              selectVarRef.current?.open(true);
            });
            e.stopPropagation()
          }
          if (e.key === 'Backspace') {
            // del hook
            const selection = window.getSelection();
            if (!selection || !textareaRef.current) return;
            const range = selection.getRangeAt(0);
            const node = range.startContainer;
            if (textareaRef.current === node) {
              range.setStart(range.endContainer, range.endOffset - 1);
              range.deleteContents();
              handleInput()
              e.preventDefault();  // 阻止默认行为
            }
          }
          e.stopPropagation()
        }}
        className={`${heightClass} nowheel atai-richtext px-3 py-2 cursor-text whitespace-pre-line overflow-y-auto overflow-x-hidden border-none outline-none bg-search-input rounded-sm dark:text-gray-50 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50`}
      ></div>
      {children}
      {/* drag size */}
      <div
        className="resize-handle w-4 h-4 text-transparent absolute cursor-ns-resize right-0 bottom-0 rounded-ee-md overflow-hidden select-none"
        onMouseDown={handleMouseDown}
      ><RbDragIcon /></div>
    </div>
  );
}

const useResize = (textareaRef: RefObject<HTMLDivElement | null>, initialHeight = 80, minHeight = 40) => {
  const [height, setHeight] = useState(initialHeight); // 初始高度

  // 处理拖拽调整高度
  const handleDrag = (e: MouseEvent) => {
    e.preventDefault();
    if (!textareaRef.current) return;
    const newHeight = e.clientY - textareaRef.current.getBoundingClientRect().top;
    if (newHeight > minHeight) {
      setHeight(newHeight); // 更新高度
    }
  };

  const handleMouseUp = () => {
    document.removeEventListener('mousemove', handleDrag); // 停止拖拽
    document.removeEventListener('mouseup', handleMouseUp);
  };

  const handleMouseDown = (_event: ReactMouseEvent<HTMLDivElement>) => {
    document.addEventListener('mousemove', handleDrag); // 开始拖拽
    document.addEventListener('mouseup', handleMouseUp);
  };

  useEffect(() => {
    // 在组件卸载时清理事件监听器
    return () => {
      document.removeEventListener('mousemove', handleDrag);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return {
    height,
    textareaRef,
    handleMouseDown
  };
};


function usePlaceholder(placeholder: string) {
  const divRef = useRef<HTMLDivElement | null>(null);

  const handleFocus = () => {
    if (divRef.current && divRef.current.innerHTML.trim() === placeholder) {
      divRef.current.innerHTML = "";
      divRef.current.classList.remove("placeholder");
      divRef.current.focus();
    }
  };

  const handleBlur = () => {
    if (divRef.current && ['<br>', ''].includes(divRef.current.innerHTML.trim())) {
      divRef.current.innerHTML = placeholder;
      divRef.current.classList.add("placeholder");
    }
  };

  const removePlaceholder = () => {
    if (!divRef.current) return;
    divRef.current.classList.remove("placeholder");
  }

  useEffect(() => {
    if (!placeholder) return
    if (divRef.current) {
      // 添加事件监听
      divRef.current.addEventListener("focus", handleFocus);
      divRef.current.addEventListener("blur", handleBlur);

      // 清理事件监听
      return () => {
        if (divRef.current) {
          divRef.current.removeEventListener("focus", handleFocus);
          divRef.current.removeEventListener("blur", handleBlur);
        }
      };
    }
  }, [placeholder]);

  return { textareaRef: divRef, handleFocus, handleBlur, removePlaceholder };
}
