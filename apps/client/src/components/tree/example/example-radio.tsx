
// @ts-nocheck
import { useRef, useState, useContext, useEffect, useMemo, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import DrillingTree from "@/components/drilling-tree";
import { Button } from "@gce/ui";
import { useToast } from "@/hooks/use-toast";
import { applicationAuthUserListGet, applicationUpdateAuthUserPost, orgOrgUserTreeGet, type ApplicationAuthUserUpdateReqDTO, type UserDataDTO } from "@/servers";
import { TableLayout } from "@/components/table/table-layout";
export default function VisibleRange() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState<{ ids: string[] }>({
    ids: [],
  })
  const { message, toast } = useToast()
  const [treeMap, setTreeMapList] = useState<Map<string, any>>()
  const cacheKey = 'cacheOrgAndUserTree'
  const getRangeDetails = async () => {
    setLoading(true);
    const { error, data } = await applicationAuthUserListGet()

    if (!error) {
      setForm((prev) => {
        return {
          ...prev,
          ids: (data?.content || []).map((item) => item.dataId)
        }
      })
    }
    setLoading(false);
  }
  const handleSubmitClick = async () => {
    if (form.ids?.length === 0) return message({
      // title: t('common.tip'),
      description: t('components.formComponent.isRequired'),
      variant: 'warning'
    })
    const params: ApplicationAuthUserUpdateReqDTO = {
      dataList: getALlCheckedKeys(form.ids)
    }
    setLoading(true)
    const { error } = await applicationUpdateAuthUserPost(params)
    if (!error) {
      message({
        // title: t('common.tip'),
        description: t('common.saveSuccess'),
        variant: 'success'
      })
    }
    setLoading(false);


  }
  const drillingTreeRequest = useMemo(() => {
    return {
      responsePath: 'data',
      params: {},
      httpFn(params: any) {
        // return getUserOrgTreeApiV1OrgUserOrgTreeGet(params)
        return orgOrgUserTreeGet(params)
      }
    }
  }, [])

  // const getTreeList = () => {
  //     if (cacheKey && globalCacheData[cacheKey]) {
  //         const data = deepClone(globalCacheData[cacheKey]);
  //         return data;
  //     }
  // }
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prevForm) => ({
      ...prevForm,
      [name]: value
    }));
  };
  const getALlCheckedKeys = (keys: any): UserDataDTO[] => {
    const selectRangeData = keys.map((key: string) => {
      const node = treeMap?.get(key) || { id: '', dataType: 1 };
      return {
        dataId: key,
        dataType: node?.data?.dataType
      }
    })
    return selectRangeData
  }

  const onTreeChange = (checkedKeys: any, node: any) => {
    // console.log('checkedKeys',checkedKeys)
    checkedKeys && handleInputChange({ target: { name: 'ids', value: checkedKeys } } as ChangeEvent<HTMLInputElement>)

  }

  const onHalfChange = (halfKeys: any) => {
    // halfKeys && setALlCheckedKeys(halfKeys)
  }
  const onTreeMapChange = (val: any) => {
    setTreeMapList(val)
  }
  useEffect(() => {
    getRangeDetails()
  }, [])
  return <TableLayout loading={loading} title="可用范围管理">
    <div className="flex-1 overflow-auto">
      <DrillingTree
        cacheKey={cacheKey}
        virtualOrg={false}
        selectedData={form.ids || []}
        itemSize={50}
        treeRequest={drillingTreeRequest}
        isOrgFn={node => {
          return [1].includes(node?.dataType)
        }}
        multiple={false}
        checkStrictly={false}
        refreshClearKeys={false}
        height={400}
        mode={3}
        fields={{
          value: 'id',
          showValue: 'id',
          children: 'children',
          label: 'name',
          virtualOrg: (item) => item.physical === false ? t('虚') : ''
        }}
        onChange={onTreeChange}
        onHalfChange={onHalfChange}
        // disabledFn={(data) => data.select === false} //不可选
        onTreeMapChange={onTreeMapChange}
      ></DrillingTree>

    </div>
    <div className="text-center mt-4">
      <Button className="px-11" onClick={handleSubmitClick}>{t('common.save')}</Button>
    </div>
  </TableLayout>
}
