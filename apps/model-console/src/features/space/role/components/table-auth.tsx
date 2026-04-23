
import { useConfirm } from "@/hooks/use-confirm";
import { useToast, } from "@/hooks/use-toast";
import { useTable } from "@/hooks/use-table";
import { useRef, useState, useContext } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import Table from "@/components/table";
import SearchForm, { type TableFormSearchConfig } from '@/components/table/table-form-search'
import { TableLayout } from '@/components/table/table-layout'
import { Plus } from "lucide-react";
import { pageTypeContext, type pageTypeContextType } from "./context";
import { Button, Label, Switch } from "@gce/ui";
import { spaceGetSpaceResourcesGet, type RolePageGetParams } from "@/servers";
import AuthButton from "@/components/common/auth-button";
import { cloneDeep } from "lodash-es";
import { Checkbox } from "@gce/ui";
import { is } from "date-fns/locale";
type Item = {
  dataId: string;
  roleTypes: number[];
}
type Props = {
  resourceType: number;
  checked: boolean;
  selectDatas: Item[];
  /**角色id */
  roleId?: number | string;
  onChange?: (allVal: boolean, enableVal: Item[]) => void
}
/**
 *
 * @param param0
 * MENU = 1  # 菜单  废弃
  MODEL(2, "模型授权"),
DATASET(3, "数据集授权"),
MODEL_FINETUNING(4, "模型微调"),
MODEL_DISTILLATION(5, "模型蒸馏"),
MODEL_INFERENCE(6, "模型推理"),
MODEL_EVALUATION(7, "模型评测")
MODEL_VIEW(11, "模型查看"),
MODEL_USE(12, "模型使用"),
MODEL_COPY(13, "模型复制"),
MODEL_EDIT(14, "模型编辑"),



DATASET_VIEW(15, "数据集查看"),
DATASET_USE(16, "数据集使用"),
DATASET_COPY(17, "数据集复制"),
DATASET_EDIT(18, "数据集编辑"),

MODEL_DISTILLATION_VIEW(19, "模型蒸馏查看"),
MODEL_DISTILLATION_USE(20, "模型蒸馏使用"),
MODEL_DISTILLATION_COPY(21, "模型蒸馏复制"),
MODEL_DISTILLATION_EDIT(22, "模型蒸馏编辑"),


MODEL_EVALUATION_VIEW(23, "模型评测查看"),
MODEL_EVALUATION_USE(24, "模型评测使用"),
MODEL_EVALUATION_COPY(25, "模型评测复制"),
MODEL_EVALUATION_EDIT(26, "模型评测编辑"),


MODEL_INFERENCE_VIEW(27, "模型推理查看"),
MODEL_INFERENCE_USE(28, "模型推理使用"),
MODEL_INFERENCE_COPY(29, "模型推理复制"),
MODEL_INFERENCE_EDIT(30, "模型推理编辑"),


MODEL_FINETUNING_VIEW(31, "模型微调查看"),
MODEL_FINETUNING_USE(32, "模型微调使用"),
MODEL_FINETUNING_COPY(33, "模型微调复制"),
MODEL_FINETUNING_EDIT(34, "模型微调编辑"),
 * @returns
 */
export default function SpaceRoleTableAuth({ roleId, checked, selectDatas, resourceType, onChange }: Props) {
  const { t } = useTranslation();
  // pageType渲染的页面类型
  const { pageType, togglepageType, spaceId } = useContext<pageTypeContextType>(pageTypeContext);
  const isBuildInSystemRole = pageType === 'systemSpaceRole';
  const getTitle = () => {
    const title: Record<number, string> = {
      2: '模型授权',
      3: '数据集授权',
      4: '模型微调',
      5: '模型蒸馏',
      6: '模型推理',
      7:'模型评测' ,
    }
    return title[resourceType] || ''
  }
  const getColTitle = () => {
    const title: Record<number, string> = {
      2: '模型名称',
      3: '数据集名称',
      4: '模型微调',
      5: '模型蒸馏',
      6: '模型推理',
      7: '模型评测',
    }
    return title[resourceType] || ''
  }
  const getAuthCodes = () => {
    const codes: Record<number, number[]> = {
      /**分别为：查看、使用、复制、编辑 */
      // 2: [4, 5, 6, 7],
      2: [11, 12, 13, 14],
      3: [15, 16, 17, 18],
      4: [32, 32, 33, 34],
      5: [19, 20, 21, 22],
      6: [27, 28, 29, 30],
      7: [23, 24, 25, 26],
    }
    return codes[resourceType] || []
  }
  const renderSwitch = (value: any, record: any, key: string) => {
    const index = key === 'show' ? 0 : key === 'use' ? 1 : key === 'copy' ? 2 : 3;
    const code = getAuthCodes()[index]; //绑定的code
    if (!code) return '-'
    //设置值
    const setValue = (val: boolean) => {
      const _selectDatas = cloneDeep(selectDatas)
      const item = _selectDatas.find((item) => item.dataId === record.dataId)
      if (item) {
        // 去重
        item.roleTypes = val ? [...new Set([...item.roleTypes, code])] : [...new Set(item.roleTypes.filter((item) => item !== code))]
      } else {
        _selectDatas.push({
          dataId: record.dataId,
          roleTypes: val ? [code] : []
        })
      }

      onChange?.(checked, _selectDatas.filter((item) => item.roleTypes?.length > 0))
    }
    // 获取值
    const getValue = () => {
      if (checked) return true
      const find = selectDatas.find((item) => item.dataId === record.dataId)
      if (find) {
        return find.roleTypes.includes(code)
      }
      return false

    }
    return <Switch checked={getValue() ? true : false} disabled={checked} onCheckedChange={setValue}></Switch>
  }
  const { columns, pagination, searchParams, data: datalist, total, loading, setSearchParams, reset, setData, setPage, search, reload } = useTable({
    apiParams: {
      resourceType: String(resourceType),
      spaceId: spaceId ? String(spaceId) : '',
      // role_id:roleId ?? undefined
    },
    apiFn: spaceGetSpaceResourcesGet,
    columns: [
      { key: 'name', title: getColTitle(), dataIndex: 'name', align: 'left', width: '260px' },

      { key: 'createIdName', title: t('common.creator'), dataIndex: 'createIdName' },
      {
        key: 'show', title: t('page.space.role.viewPermission'), dataIndex: 'show' as any, render(value, record, index) {
          return renderSwitch(value, record, 'show')
        },
      },
      {
        key: 'use', title: t('page.space.role.usePermission'), dataIndex: 'use' as any, render(value, record, index) {
          return renderSwitch(value, record, 'use')
        },
      },
      {
        key: 'copy', title: t('page.space.role.copyPermission'), dataIndex: 'copy' as any, render(value, record, index) {
          return renderSwitch(value, record, 'copy')
        },
      },
      {
        key: 'edit', title: t('page.space.role.editPermission'), dataIndex: 'edit' as any, render(value, record, index) {
          return renderSwitch(value, record, 'edit')
        },
      },
      // { key: 'createdTime', title: t('common.createTime'), dataIndex: 'createdTime', width: '180px' },
    ]
  });

  const searchOptions: TableFormSearchConfig<RolePageGetParams> = {
    searchFields: [{ label: getColTitle(), key: 'name', type: 'input', },]
  }

  const { toast, message } = useToast();
  console.log(selectDatas)
  return <div className="max-h-[500px] pt-2 overflow-hidden flex-col flex gap-[16px]"
  >
    <div className="text-[18px] font-[500] flex items-center gap-4">{getTitle()}
      <div className="flex items-center gap-1">
        <Checkbox id="knowledgeRoleAll" checked={checked} onCheckedChange={(val) => onChange?.(val as boolean, selectDatas)}></Checkbox>
        <Label className="text-text-regular cursor-pointer" htmlFor="knowledgeRoleAll">{t('page.space.role.isAllType')}</Label>
      </div>
    </div>
    <SearchForm options={searchOptions} onChange={setSearchParams as any} onSearch={search as any} onReset={reset}></SearchForm>

    <Table loading={loading} data={datalist} rowSelection={null}
      pagination={pagination}
      columns={columns}
    ></Table>
  </div>
}
