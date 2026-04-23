import { DelIcon } from '@/components/bs-icons';
import { Button, Input, RadioGroup, RadioGroupItem } from '@gce/ui';
import { useState } from 'react';
import { DragDropContext, Draggable, Droppable } from 'react-beautiful-dnd';
import { useTranslation } from 'react-i18next';

type SplitStrategy = {
  id: string;
  regex: string;
  position: string;
  rule: string;
};

type FileUploadSplitStrategyProps = {
  data: SplitStrategy[];
  onChange: (next: SplitStrategy[]) => void;
};

// 生成稳定的策略ID（与父组件保持一致）
const getStrategyId = (regexStr: string, position: string) => {
  // 简单的哈希函数，确保相同内容生成相同ID
  let hash = 0;
  const str = `${regexStr}-${position}`;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash = hash & hash; // Convert to 32bit integer
  }
  return `strategy-${Math.abs(hash)}`;
};

const FileUploadSplitStrategy = ({ data: strategies, onChange: setStrategies }: FileUploadSplitStrategyProps) => {
  const { t, i18n } = useTranslation('knowledge')
  const [customRegex, setCustomRegex] = useState('');
  const [position, setPosition] = useState('after');

  const handleDragEnd = (result: any) => {
    if (!result.destination) return;

    const items = Array.from(strategies);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setStrategies(items);
  };

  const handleAddCustomStrategy = () => {
    if (customRegex.trim()) {
      const newStrategy = {
        id: getStrategyId(customRegex.trim(), position),
        regex: customRegex.trim(),
        position,
        rule: `自定义规则: ${customRegex.trim()}`
      };
      setStrategies([...strategies, newStrategy]);
      setCustomRegex('');
      // 检查是否已存在相同策略
      // const exists = strategies.some(s => s.id === newStrategy.id);
      // if (!exists) {
      //   setStrategies([...strategies, newStrategy]);
      //   setCustomRegex('');
      // }
    }
  };

  const handleRegexClick = (reg: string, pos: string, rule: string) => {
    const newStrategy = {
      id: getStrategyId(reg, pos),
      regex: reg,
      position: pos,
      rule
    };
    setStrategies([...strategies, newStrategy]);
    // 检查是否已存在相同策略
    // const exists = strategies.some(s => s.id === newStrategy.id);
    // if (!exists) {
    //   setStrategies([...strategies, newStrategy]);
    // }
  };

  const handleDelete = (id: string) => {
    setStrategies(strategies.filter(item => item.id !== id));
  };

  return (
    <div className='flex gap-6'>
      {/* 左侧拖拽区域 */}
      <div className='flex-1'>
        <div className='py-2 px-0 pr-1 overflow-y-auto max-h-[11.5rem] select-none'>
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="strategies">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef}>
                  {strategies.map((strategy, index) => (
                    <Draggable key={strategy.id} draggableId={strategy.id} index={index}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="my-1 border rounded bg-accent text-sm h-8"
                        >
                          <div className='relative group h-full py-1 px-2 whitespace-nowrap overflow-hidden max-w-96'>
                            {strategy.position === 'before' ? (
                              <>
                                <span>✂️{strategy.regex}</span>
                                <span className='ml-3 text-xs text-gray-500'>{strategy.rule}</span>
                              </>
                            ) : (
                              <>
                                <span>{strategy.regex}✂️</span>
                                <span className='ml-3 text-xs text-gray-500'>{strategy.rule}</span>
                              </>
                            )}
                            {/* 右侧渐变遮罩 */}
                            <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-accent to-transparent pointer-events-none"></div>
                            <button
                              type="button"
                              onClick={() => handleDelete(strategy.id)}
                              className='absolute right-1 top-0 hidden group-hover:block cursor-pointer'
                            >
                              <DelIcon className="pointer-events-none" />
                            </button>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}

                  {/* 添加占位符直到5个 */}
                  {strategies.length < 5 && (
                    Array(5 - strategies.length).fill(null).map((_, index) => (
                      <div
                        key={`placeholder-${index}`}
                        className="my-1 border rounded bg-gray-100 text-sm opacity-50 h-8"
                      >
                        <div className='relative group h-full py-1 px-2'>
                          <span className="text-gray-400"> </span>
                        </div>
                      </div>
                    ))
                  )}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
        <p className='text-xs text-gray-500 pt-1'>{t('splitPriorityInfo')}</p>
      </div>
      
      <div className="relative flex-1 flex flex-col gap-4">
        <h3 className="text-sm text-left font-medium text-gray-700">{t('splitRules')}:</h3>
        <div className="flex flex-wrap gap-2">
          <Button className="px-2 h-6" variant='secondary' onClick={() => handleRegexClick('\\n', 'after', t('ruleSingleNewline'))}>\n✂️</Button>
          <Button className="px-2 h-6" variant="secondary" onClick={() => handleRegexClick('\\n\\n', 'after', t('ruleDoubleNewline'))}>\n\n✂️</Button>
          {i18n.language === 'zh' && <>
            <Button className="px-2 h-6" variant='secondary' onClick={() => handleRegexClick('第.{1,3}章', 'before', t('ruleChapterBefore'))}>{'✂️第.{1,3}章'}</Button>
            <Button className="px-2 h-6" variant='secondary' onClick={() => handleRegexClick('第.{1,3}条', 'before', t('ruleArticleBefore'))}>{'✂️第.{1,3}条'}</Button>
          </>}
          <Button className="px-2 h-6" variant='secondary' onClick={() => handleRegexClick('。', 'after', t('ruleChinesePeriod'))}>。✂️</Button>
          <Button className="px-2 h-6" variant='secondary' onClick={() => handleRegexClick('\\.', 'after', t('ruleEnglishPeriod'))}>\.✂️</Button>
        </div>
        
        <h3 className="text-sm text-left font-medium text-gray-700"> {t('addCustomRule')}:</h3>
        <div className="text-sm flex flex-wrap items-center gap-2">
          <div className='flex items-center gap-1'>
            <span>{t('in')}</span>
            <Input
              value={customRegex}
              onChange={(e) => setCustomRegex(e.target.value)}
              placeholder={t('enterRegex')}
              className='w-full py-0 h-6'
            />
          </div>
        </div>
        
        <RadioGroup value={position} onValueChange={setPosition} className="flex items-center text-sm">
          <RadioGroupItem value="before" />{t('before')}
          <RadioGroupItem value="after" />{t('after')}
          <span>{t('splitAction')}</span>
        </RadioGroup>
        
        <div className="flex justify-end absolute right-0 bottom-0">
          <Button onClick={handleAddCustomStrategy} className="h-6">
            {t('add')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FileUploadSplitStrategy;
