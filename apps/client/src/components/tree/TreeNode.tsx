// src/components/Tree/TreeNode.tsx
import { Checkbox } from '@gce/ui/components/checkbox';
import { ChevronDown, ChevronRight, Loader } from 'lucide-react';
import React, { useState } from 'react';
import type { FieldNames, TreeDataNode } from './types';
import { getNodeChildren, getNodeKey, getNodeTitle, hasMatchingDescendant } from './utils';
interface TreeNodeProps {
  node: TreeDataNode;
  fieldNames: FieldNames;
  level: number;
  expandedKeys: Set<string | number>;
  selectedKeys: Set<string | number>;
  checkedKeys: Set<string | number>;
  multiple?: boolean;
  defaultExpandedAll?: boolean;
  halfCheckedKeys: Set<string | number>;
  onNodeExpand: (key: string | number) => void;
  onNodeSelect: (key: string | number, node: TreeDataNode) => void;
  onNodeCheck: (key: string | number, node: TreeDataNode, checked: boolean) => void;
  loadData?: (node: TreeDataNode) => Promise<void>;
  searchValue: string;
}
export default function TreeNode({
  node,
  fieldNames,
  level,
  defaultExpandedAll = false,
  expandedKeys,
  selectedKeys,
  checkedKeys,
  halfCheckedKeys,
  multiple = true,
  onNodeExpand,
  onNodeSelect,
  onNodeCheck,
  loadData,
  searchValue,
}: TreeNodeProps) {
  const [loadDataLoading, setLoadDataLoading] = useState(false)
  const nodeKey = getNodeKey(fieldNames, node);
  const title = getNodeTitle(fieldNames, node);
  const children = getNodeChildren(fieldNames, node);
  const hasChildren = !!children.length || (!node.isLeaf && loadData);

  const isExpanded = hasChildren && (expandedKeys.has(nodeKey)/*  || defaultExpandedAll */);
  const isSelected = selectedKeys.has(nodeKey);
  const isChecked = checkedKeys.has(nodeKey);
  const isHalfChecked = halfCheckedKeys.has(nodeKey);
  const isDisabled = node.disabled;
  const showCheckbox = node.disableCheckbox !== true && multiple;

  // const shouldShow = !searchValue ||
  //   String(title).toLowerCase().includes(searchValue.toLowerCase()) ||
  //   (children && children.some(child =>
  //     String(getNodeTitle(fieldNames, child)).toLowerCase().includes(searchValue.toLowerCase())
  //   ));
  const shouldShow = hasMatchingDescendant(node, fieldNames, searchValue);
  if (!shouldShow) return null;

  const handleExpand = async () => {
    if (loadData && (!children || children.length === 0)) {
      setLoadDataLoading(true)
      try {
        const _childrenAPI = await loadData?.(node)
      } catch (error) {
      } finally {
        setLoadDataLoading(false)

      }
      onNodeExpand(nodeKey);
      return;
    }
    onNodeExpand(nodeKey);
  };

  const handleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDisabled || node.selectable === false || multiple) return;
    onNodeSelect(nodeKey, node);
  };

  const handleCheck = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!multiple || isDisabled || !showCheckbox) return;
    onNodeCheck(nodeKey, node, e.target.checked);
  };

  return (
    <li className="relative">
      <div
        className={`
                    flex items-center my-0.5 rounded text-sm
                    ${isDisabled ? 'text-gray-400  cursor-not-allowed' : 'cursor-pointer hover:bg-blue-100 hover:text-primary dark:hover:bg-background dark:hover:text-primary  dark:text-[#fff]'}
                    ${isSelected ? 'bg-blue-100 dark:bg-secondary text-primary dark:text-primary font-medium' : ''}
                `}
        style={{ padding: `0.25rem 0.5rem`, paddingLeft: `${level * 1.5 + 0.5}rem` }}
        onClick={handleSelect}
      >
        {showCheckbox && (
          <label className="inline-flex items-center mr-2 cursor-pointer" onClick={e => e.stopPropagation()}>
            <Checkbox checked={isHalfChecked === true ? 'indeterminate' : isChecked} onCheckedChange={(val) => handleCheck({ target: { checked: val } } as React.ChangeEvent<HTMLInputElement>)} disabled={isDisabled}>
            </Checkbox>
          </label>
        )}

        {hasChildren && (
          <span
            className="inline-flex items-center justify-center h-5 mr-1 transition-transform duration-150"
            onClick={e => {
              e.stopPropagation();
              handleExpand();
            }}
          >
            {loadDataLoading ?
              // <LoadingIcon></LoadingIcon>
              <Loader size={16} className='animate-spin text-primary'></Loader>
              : isExpanded ? (
                <ChevronDown size={16}></ChevronDown>
              ) : (
                <ChevronRight size={16}></ChevronRight>
              )}
          </span>
        )}
        {!hasChildren && showCheckbox && <span className="mr-1"></span>}

        <span className={`truncate ${!multiple && !hasChildren ? 'ml-[0.6rem]' : ''}`} title={title as string}
          onClick={(e) => {
            e.stopPropagation();
            handleSelect(e);
            handleCheck({ target: { checked: !isChecked } } as React.ChangeEvent<HTMLInputElement>)
          }}
        >{title}</span>
      </div>

      {isExpanded && children && (
        <ul className="mt-0.5">
          {children.map(child => (
            <TreeNode
              key={getNodeKey(fieldNames, child)}
              node={child}
              fieldNames={fieldNames}
              level={level + 1}
              expandedKeys={expandedKeys}
              defaultExpandedAll={defaultExpandedAll}
              selectedKeys={selectedKeys}
              checkedKeys={checkedKeys}
              halfCheckedKeys={halfCheckedKeys}
              onNodeExpand={onNodeExpand}
              onNodeSelect={onNodeSelect}
              onNodeCheck={onNodeCheck}
              loadData={loadData}
              searchValue={searchValue}
              multiple={multiple}
            />
          ))}
        </ul>
      )}
    </li>
  );
}
